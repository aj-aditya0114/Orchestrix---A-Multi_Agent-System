# Orchestrix — Unified Multi-Agent System · Backend

Orchestrix is a framework-agnostic multi-agent backend that accepts a user request, routes it through a LangGraph-controlled workflow, dispatches work to one or more specialised agents (built on LangGraph, LangChain, or CrewAI), and returns a single consolidated response. Every execution is persisted in PostgreSQL, hot-path state is kept in Redis, and the full trace is captured in LangSmith.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Request Lifecycle](#request-lifecycle)
3. [Component Reference](#component-reference)
   - [FastAPI — API Layer](#1-fastapi--api-layer)
   - [LangGraph Supervisor — Orchestration Graph](#2-langgraph-supervisor--orchestration-graph)
   - [Intent Classifier — Planner Node](#3-intent-classifier--planner-node)
   - [Agent Registry](#4-agent-registry)
   - [Agent Dispatcher](#5-agent-dispatcher)
   - [Agent Adapters](#6-agent-adapters)
   - [Result Aggregator](#7-result-aggregator)
   - [PostgreSQL — Persistent Storage](#8-postgresql--persistent-storage)
   - [Redis — Cache & Queue](#9-redis--cache--queue)
   - [LangSmith — Observability](#10-langsmith--observability)
4. [Available Agents](#available-agents)
5. [Project Structure](#project-structure)
6. [Getting Started](#getting-started)
7. [API Endpoints](#api-endpoints)
8. [Data Contracts](#data-contracts)

---

## Architecture Overview

```
 Client Request
       │
       ▼
 ┌─────────────┐
 │   FastAPI   │  ← REST entry point, auth, request validation
 └──────┬──────┘
        │  AgentRequest
        ▼
 ┌──────────────────────────────────────┐
 │       LangGraph Supervisor           │
 │                                      │
 │  ┌──────────┐    ┌──────────────┐    │
 │  │ Planner  │───▶│  Dispatcher  │    │
 │  │  (Intent │    │    Node      │    │
 │  │Classifier│    └──────┬───────┘    │
 │  └──────────┘           │            │
 │                         ▼            │
 │                  ┌────────────┐      │
 │                  │ Aggregator │      │
 │                  │    Node    │      │
 │                  └────────────┘      │
 └──────────────────────────────────────┘
        │  Dispatch calls
        ▼
 ┌──────────────────────────────────────┐
 │          Agent Dispatcher            │
 │                                      │
 │  ┌────────────┐  Agent Registry      │
 │  │  Registry  │  lookup              │
 │  └─────┬──────┘                      │
 │        │  resolves adapter           │
 │        ▼                             │
 │  ┌───────────────────────────────┐   │
 │  │        Adapter Layer          │   │
 │  │  LangGraph │LangChain│CrewAI  │   │
 │  └───────────────────────────────┘   │
 └──────────────────────────────────────┘
        │
        ▼
 ┌─────────────────────────────────────┐
 │   PostgreSQL   │   Redis   │LangSmith│
 └─────────────────────────────────────┘
```

---

## Request Lifecycle

1. A client sends an HTTP request to FastAPI (`POST /api/chat`).
2. FastAPI validates the payload and passes an `AgentRequest` into the LangGraph supervisor graph.
3. The **Planner node** (Intent Classifier) analyses the user input and produces a task plan — an ordered list of sub-tasks, each pointing to an agent.
4. The **Dispatcher node** iterates the plan, calling `AgentDispatcher.execute()` for each sub-task.
5. The dispatcher looks up the agent in the **Agent Registry**, retrieves the correct adapter, and invokes the agent asynchronously.
6. Each adapter normalises the request into the format expected by its framework (LangGraph, LangChain, or CrewAI) and returns a uniform `AgentResponse`.
7. The **Aggregator node** merges all responses into a single coherent result.
8. Throughout the run, tasks and executions are persisted in **PostgreSQL**; intermediate state is held in **Redis**; the full trace is sent to **LangSmith**.

---

## Component Reference

### 1. FastAPI — API Layer

**Location:** `main.py`, `api/routes/`

FastAPI is the HTTP entry point for the entire system. It owns four route groups:

| Route prefix | Responsibility |
|---|---|
| `POST /api/chat` | Accept a user message and stream or return the final response |
| `GET/POST /api/agents` | List registered agents, register a new agent at runtime |
| `GET /api/tasks` | Query task status and history |
| `GET /api/executions` | Query per-agent execution records |

FastAPI handles request deserialization (via Pydantic schemas), dependency injection (`api/dependencies.py`), CORS, structured logging, and health-check (`GET /health`). It is the only component that is directly exposed to the network; everything downstream is internal.

---

### 2. LangGraph Supervisor — Orchestration Graph

**Location:** `orchestrator/graph.py`, `orchestrator/nodes.py`, `orchestrator/routing.py`, `orchestrator/state.py`

The LangGraph Supervisor is a compiled `StateGraph` that controls the complete execution workflow. It is built from three nodes and one conditional edge:

```
planner ──(conditional)──▶ dispatcher ──▶ aggregator
                   └──────────────────────────▶ aggregator  (on error or empty plan)
```

**State** (`AgentState`):

| Field | Type | Purpose |
|---|---|---|
| `task_id` | `str` | Unique identifier for this workflow run |
| `user_input` | `str` | Raw user request |
| `plan` | `List[Dict]` | Sub-tasks produced by the planner |
| `results` | `List[Dict]` | Responses collected from each agent |
| `final_response` | `str` | Aggregated output returned to the caller |
| `error` | `str` | Set when any node encounters a fatal error |

**Routing logic** (`routing.py`):  
- If `state.error` is set → skip dispatcher, go straight to aggregator.  
- If `state.plan` is populated → proceed to dispatcher.  
- Otherwise → fall through to aggregator (empty-plan guard).

The graph is compiled once at startup and reused across all requests, making it stateless at the class level while keeping per-request state inside `AgentState`.

---

### 3. Intent Classifier — Planner Node

**Location:** `orchestrator/planner.py`, `orchestrator/nodes.py` (`planner_node`)

The Intent Classifier sits inside the **Planner node**. Its job is to read the raw `user_input` and produce a structured execution plan — a list of sub-tasks, where each sub-task specifies:

- which agent should handle it (`agent_id`)
- what input to pass to that agent
- any ordering or dependency constraints

Concretely, `Planner.create_plan(user_input)` decomposes a compound request (e.g., "research topic X, then draft an email summarising it") into discrete, executable steps. The resulting plan is written back into `AgentState.plan` and consumed by the dispatcher node downstream.

This separation of intent understanding from execution is what allows the system to handle multi-step, multi-agent workflows from a single user message.

---

### 4. Agent Registry

**Location:** `registry/agent_registry.py`, `registry/agent_metadata.py`, `registry/discovery.py`

The Agent Registry is a central in-memory store that maps every `agent_id` to its live adapter instance. It is the single source of truth for which agents are available at runtime.

**`AgentMetadata`** captures the static description of an agent:

| Field | Purpose |
|---|---|
| `agent_id` | Unique identifier (e.g., `web_researcher`) |
| `name` | Human-readable display name |
| `description` | What the agent does |
| `framework` | `langgraph` \| `langchain` \| `crewai` \| `http` |
| `capabilities` | List of skill tags used for routing decisions |
| `endpoint` | Remote URL (for `http` framework agents) |

**`AgentRegistry`** provides four operations:

- `register(agent_id, adapter)` — adds an agent; raises if already registered.
- `get_agent(agent_id)` — returns the adapter or `None`.
- `list_agents()` — returns all registered IDs.
- `unregister(agent_id)` — removes an agent (useful for hot-reload).

**`discover_agents()`** (`discovery.py`) auto-scans configured paths or config files and calls `registry.register()` for each discovered agent, so agents do not need to be wired manually in application code.

---

### 5. Agent Dispatcher

**Location:** `dispatcher/dispatcher.py`

`AgentDispatcher` is the execution engine that sits between the LangGraph supervisor and the individual agent adapters. It receives an `AgentRequest`, resolves the correct adapter from the registry, and runs it asynchronously.

```python
async def execute(self, request: AgentRequest) -> AgentResponse:
    adapter = self.registry.get_agent(request.agent_id)
    if adapter is None:
        return AgentResponse(status="failed", error="Agent not found in registry")
    return await adapter.execute(request)
```

The dispatcher is intentionally thin. It owns no business logic — it only resolves, calls, and returns. All framework-specific behaviour lives in the adapters. This keeps the dispatcher stable as new frameworks are added.

**`ADAPTER_MAP`** provides a framework-name → adapter-class lookup for cases where adapters need to be constructed dynamically:

```python
ADAPTER_MAP = {
    "langgraph": LangGraphAdapter,
    "langchain": LangChainAdapter,
    "crewai":    CrewAIAdapter,
    "http":      HTTPAdapter,
}
```

---

### 6. Agent Adapters

**Location:** `dispatcher/adapters/`

Adapters are the translation layer between the dispatcher's uniform `AgentRequest` / `AgentResponse` contract and the specific calling convention of each AI framework. Every adapter extends `BaseAgentAdapter` and implements one method: `run(request) → AgentResponse`.

#### `BaseAgentAdapter` (abstract)

```python
class BaseAgentAdapter(ABC):
    agent_id: str

    @abstractmethod
    async def run(self, request: AgentRequest) -> AgentResponse: ...
```

All adapters share the same constructor pattern: they accept an `input_mapper` and a `result_mapper` callable so the host application can customise how requests are translated in and results translated out, without subclassing.

---

#### `LangGraphAdapter`

**Framework:** LangGraph (`StateGraph`)

Calls `graph.ainvoke(input, config={"configurable": {"thread_id": session_id}})`. The `thread_id` enables LangGraph's built-in conversation memory — the same session always resumes the same thread.

Default input mapper: passes `request.input` directly into the graph.  
Default result mapper: returns the graph result as-is.

---

#### `LangChainAdapter`

**Framework:** LangChain (chains, agents, runnables)

Calls `agent.ainvoke(input)` on any LangChain `Runnable`. Works with LCEL chains, `AgentExecutor`, and any object implementing the LangChain runnable protocol.

Default input mapper: passes `request.input`.  
Default result mapper: returns the result directly (chains return strings or dicts depending on configuration).

---

#### `CrewAIAdapter`

**Framework:** CrewAI (`Crew`)

Calls `crew.kickoff_async(inputs=input)`. Extracts the final output via `result.raw` if available, falling back to `str(result)`.

Default input mapper: passes `request.input`.  
Suitable for multi-agent crews where several CrewAI agents collaborate sequentially or hierarchically before returning a combined output.

---

#### `HTTPAdapter`

**Framework:** Any external HTTP service

Calls a remote endpoint over HTTP, allowing non-Python agents or externally hosted microservices to participate in the same workflow. The agent's `metadata.endpoint` field holds the target URL.

---

All adapters return a consistent `AgentResponse`:

```python
AgentResponse(
    task_id  = request.task_id,
    agent_id = self.agent_id,
    status   = "completed" | "failed",
    result   = ...,          # framework-specific output
    metadata = {"framework": "langgraph" | "langchain" | "crewai" | "http"}
)
```

Exceptions are caught inside each adapter and surfaced as `status="failed"` with the error message in `AgentResponse.error`, so a single failed agent never crashes the supervisor graph.

---

### 7. Result Aggregator

**Location:** `orchestrator/aggregator.py`, `orchestrator/nodes.py` (`aggregator_node`)

The Result Aggregator is the final node in the LangGraph supervisor. It receives `AgentState.results` — the list of `AgentResponse` objects collected by the dispatcher node — and merges them into a single string stored in `AgentState.final_response`.

`Aggregator.aggregate(results)` is the core method. Its responsibilities are:

- **Validation** — check each result's `status`; surface or suppress failed sub-tasks.
- **Deduplication** — remove redundant content when multiple agents return overlapping information.
- **Synthesis** — compose a coherent natural-language response from multiple agent outputs.
- **Error summarisation** — if one or more agents failed, incorporate that into the response rather than silently dropping the information.

The aggregator is the last quality gate before the response is returned through FastAPI to the client.

---

### 8. PostgreSQL — Persistent Storage

**Location:** `database/models.py`, `database/session.py`

PostgreSQL is the system's durable store. SQLAlchemy (with Alembic for migrations) manages the schema.

**Tables:**

| Table | Columns | Purpose |
|---|---|---|
| `tasks` | `id`, `title`, `description`, `status`, `created_at`, `updated_at` | Tracks every user-initiated task and its lifecycle (`pending → running → completed/failed`) |
| `executions` | `id`, `task_id`, `agent_id`, `status`, `result`, `created_at`, `updated_at` | Records each individual agent invocation tied to a task, including the raw result |

The `task_id` foreign key on `executions` ties agent-level results back to the top-level user request, enabling full audit history and replay.

---

### 9. Redis — Cache & Queue

Redis serves three roles in the system:

| Role | Detail |
|---|---|
| **Session / conversation state** | Stores intermediate `AgentState` between LangGraph nodes for active sessions, avoiding repeated database reads during a single workflow run |
| **Task queue** | Queues sub-tasks for asynchronous or parallel agent execution, decoupling the dispatcher from agent latency |
| **Response cache** | Caches agent results for identical inputs within a TTL, reducing redundant LLM calls for repeated queries |

Redis is the only component with temporary data — everything it holds either expires or is eventually flushed to PostgreSQL.

---

### 10. LangSmith — Observability & Tracing

LangSmith provides full trace visibility into every LLM call, tool invocation, and graph node execution that happens inside a workflow run.

| Capability | What it captures |
|---|---|
| **LangGraph traces** | Each node transition, state snapshot before and after, routing decisions |
| **LLM call logging** | Prompt, completion, token counts, latency per model call |
| **Agent run history** | Input/output for every adapter invocation linked to a trace |
| **Error tracking** | Stack traces and state at the point of failure |
| **Debugging** | Replay any past run, inspect intermediate state, compare runs side by side |

Tracing is enabled by setting `LANGCHAIN_TRACING_V2=true` and `LANGCHAIN_API_KEY` in the environment. No code changes are needed — LangSmith integrates via the LangChain callbacks mechanism that all three adapter frameworks inherit.

---

## Available Agents

| Agent | Framework | Capabilities |
|---|---|---|
| **Web Research Agent** | LangGraph + Tavily | Searches the web for a query, synthesises a structured report with key findings and sources |
| **Code Reviewer** | LangChain + GPT-4o | Reviews code for bugs, security issues, performance problems, and style violations |
| **Email Drafter** | CrewAI (2-agent crew) | An analyst + writer crew that drafts professional emails from a context description and desired tone |
| **Document Analyzer** | *(in progress)* | Extracts and summarises content from uploaded documents |
| **Blog Writer** | *(in progress)* | Generates long-form blog posts from a topic or outline |

---

## Project Structure

```
backend/
├── main.py                        # FastAPI app setup and router registration
├── requirements.txt
├── .env                           # Environment variables (not committed)
│
├── api/
│   ├── dependencies.py            # Shared FastAPI dependencies (auth, DB session)
│   └── routes/
│       ├── chat.py                # POST /api/chat
│       ├── agents.py              # GET/POST /api/agents
│       ├── tasks.py               # GET /api/tasks
│       └── executions.py         # GET /api/executions
│
├── orchestrator/
│   ├── graph.py                   # LangGraph StateGraph definition and compilation
│   ├── nodes.py                   # planner_node, dispatcher_node, aggregator_node
│   ├── planner.py                 # Planner class — intent classification & task planning
│   ├── routing.py                 # Conditional edge logic (route_next)
│   ├── state.py                   # AgentState Pydantic model
│   └── aggregator.py             # Aggregator class — result merging
│
├── dispatcher/
│   ├── dispatcher.py              # AgentDispatcher — registry lookup + adapter invocation
│   └── adapters/
│       ├── base.py                # BaseAgentAdapter ABC
│       ├── langgraph_adapter.py   # LangGraph StateGraph adapter
│       ├── langchain_adapter.py   # LangChain Runnable adapter
│       ├── crewai_adapter.py      # CrewAI Crew adapter
│       └── http_adapter.py        # External HTTP service adapter
│
├── registry/
│   ├── agent_registry.py          # AgentRegistry (in-memory store)
│   ├── agent_metadata.py          # AgentMetadata Pydantic model
│   └── discovery.py               # Auto-discovery of agents from config/filesystem
│
├── agents/
│   ├── web_research_agent/        # LangGraph + Tavily search agent
│   ├── code_reviewer/             # LangChain GPT-4o code review agent
│   ├── email_drafter/             # CrewAI two-agent email drafting crew
│   ├── document_analyzer/         # (in progress)
│   └── blog_writer/               # (in progress)
│
├── database/
│   ├── models.py                  # SQLAlchemy ORM models (Task, Execution)
│   ├── session.py                 # Async DB session factory
│   └── repositories/              # Data access layer per model
│
├── core/
│   ├── config.py                  # Settings (pydantic-settings, reads .env)
│   ├── logging.py                 # Structured logging setup
│   └── security.py                # Auth utilities
│
└── schemas/
    ├── agent_request.py           # AgentRequest Pydantic model
    └── agent_response.py          # AgentResponse Pydantic model
```

---

## Getting Started

### Prerequisites

- Python 3.11+
- PostgreSQL
- Redis
- An OpenAI API key
- A Tavily API key (for the Web Research Agent)

### Install

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate        # Windows
pip install -r requirements.txt
```

### Configure

Copy `.env` and fill in your values:

```env
DATABASE_URL=postgresql+asyncpg://user:password@localhost/orchestrix
SECRET_KEY=your-secret-key
LOG_LEVEL=INFO
OPENAI_API_KEY=sk-...
TAVILY_API_KEY=tvly-...
LANGCHAIN_TRACING_V2=true
LANGCHAIN_API_KEY=ls__...
REDIS_URL=redis://localhost:6379
```

### Run database migrations

```bash
alembic upgrade head
```

### Start the server

```bash
uvicorn main:app --reload
```

API will be available at `http://localhost:8000`.  
Interactive docs: `http://localhost:8000/docs`

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Health check |
| `POST` | `/api/chat` | Submit a user message; returns the aggregated agent response |
| `GET` | `/api/agents` | List all registered agents |
| `POST` | `/api/agents` | Register a new agent at runtime |
| `GET` | `/api/tasks` | List tasks with status |
| `GET` | `/api/executions` | List per-agent execution records |

---

## Data Contracts

### `AgentRequest`

```python
class AgentRequest(BaseModel):
    task_id:    str
    user_id:    str
    session_id: str
    agent_id:   str
    task:       str
    input:      dict[str, Any]        # Agent-specific input payload
    context:    dict[str, Any]        # Shared context from prior agents
    metadata:   Optional[dict]        # Arbitrary pass-through metadata
```

### `AgentResponse`

```python
class AgentResponse(BaseModel):
    task_id:  str
    agent_id: str
    status:   Literal["completed", "failed"]
    result:   Optional[Any]           # Agent output (string, dict, etc.)
    metadata: dict[str, Any]          # Includes "framework" key
```

---

## Technology Stack

| Layer | Technology |
|---|---|
| API | FastAPI, Uvicorn, Pydantic v2 |
| Orchestration | LangGraph |
| Agent frameworks | LangChain, CrewAI, LangGraph |
| LLM | OpenAI GPT-4o / GPT-4o-mini |
| Web search | Tavily |
| Database | PostgreSQL, SQLAlchemy, Alembic |
| Cache / Queue | Redis |
| Observability | LangSmith |
| Config | pydantic-settings, python-dotenv |
