"""Graph node implementations."""
import asyncio
import json
from typing import Any
from orchestrator.state import AgentState, Task
from registry.agent_registry import registry
from dispatcher.dispatcher import AgentDispatcher
from schemas.agent_request import AgentRequest
from core.config import settings


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _available_agents_text() -> str:
    return "\n".join(
        f"- {m.agent_id}: {m.description} (tags: {', '.join(m.tags)})"
        for m in registry.list_metadata()
        if registry.is_available(m.agent_id)
    )


# ---------------------------------------------------------------------------
# Planner — returns a list of tasks (may be just one)
# ---------------------------------------------------------------------------

async def planner_node(state: AgentState) -> dict:
    """Ask the LLM to decompose the user request into one or more agent tasks."""
    from langchain_groq import ChatGroq

    agent_list = _available_agents_text()
    prompt = (
        "You are a task planner for a multi-agent system.\n"
        "Given a user request, decide which agents to run and whether any must run after another.\n\n"
        f"Available agents:\n{agent_list}\n\n"
        f"User request: \"{state.user_input}\"\n\n"
        "Return a JSON array of tasks. Each task has:\n"
        "  - agent_id: string (from the list above)\n"
        "  - task: string (what this agent should do)\n"
        "  - depends_on: array of agent_ids that must finish first (empty = run in parallel)\n\n"
        "Rules:\n"
        "- Only use agents from the list above.\n"
        "- If only one agent is needed, return a single-element array.\n"
        "- Independent tasks have empty depends_on and run in parallel.\n"
        "- Return ONLY valid JSON, no explanation.\n\n"
        "Example for 'write a blog about AI':\n"
        '[{"agent_id":"blog_writer","task":"Write a blog post about AI","depends_on":[]},\n'
        ' {"agent_id":"image_gen","task":"Generate a header image for an AI blog","depends_on":[]}]'
    )

    tasks = []
    try:
        llm = ChatGroq(api_key=settings.GROQ_API_KEY, model=settings.GROQ_MODEL)
        response = await llm.ainvoke(prompt)
        raw = response.content.strip()
        # Strip markdown code fences if present
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
        data = json.loads(raw.strip())
        known_ids = {m.agent_id for m in registry.list_metadata()}
        for item in data:
            if item.get("agent_id") in known_ids:
                tasks.append(Task(
                    agent_id=item["agent_id"],
                    task=item.get("task", state.user_input),
                    depends_on=[d for d in item.get("depends_on", []) if d in known_ids],
                ))
    except Exception as e:
        pass  # fall through to keyword fallback below

    if not tasks:
        # Keyword fallback: pick the single best matching agent
        best = _score_agents(state.user_input)
        if best:
            tasks = [Task(agent_id=best, task=state.user_input)]
        else:
            # No agent matched — flag for direct LLM answer
            return {"general_question": True}

    # For backward compat keep selected_agent as the first agent
    return {
        "tasks": tasks,
        "selected_agent": tasks[0].agent_id,
        "plan": [{"agent_id": t.agent_id, "task": t.task} for t in tasks],
    }


def _score_agents(user_input: str) -> str | None:
    text = user_input.lower()
    best_id, best_score = None, 0
    for meta in registry.list_metadata():
        if not registry.is_available(meta.agent_id):
            continue
        keywords = meta.tags + meta.description.lower().split()
        score = sum(1 for kw in keywords if kw in text)
        if score > best_score:
            best_score, best_id = score, meta.agent_id
    return best_id


# ---------------------------------------------------------------------------
# Parallel dispatcher — respects depends_on ordering
# ---------------------------------------------------------------------------

async def _run_task(task: Task, context: dict, task_id: str) -> dict:
    """Execute a single agent task and return a result dict."""
    dispatcher = AgentDispatcher(registry)
    request = AgentRequest(
        task_id=task_id,
        user_id="system",
        session_id=task_id,
        agent_id=task.agent_id,
        task=task.task,
        input={"query": task.task, **context},
    )
    response = await dispatcher.execute(request)
    return {
        "agent_id": task.agent_id,
        "status": response.status,
        "result": response.result,
        "error": response.error,
    }


async def parallel_dispatcher_node(state: AgentState) -> dict:
    """
    Execute tasks respecting dependencies.
    Tasks with no depends_on (or whose dependencies are already done) run concurrently.
    """
    completed: dict[str, Any] = {}   # agent_id -> result
    pending = list(state.tasks)
    all_results = []

    while pending:
        # Find tasks whose dependencies are all satisfied
        ready = [t for t in pending if all(d in completed for d in t.depends_on)]
        if not ready:
            return {"error": "Dependency cycle or unresolvable dependencies detected."}

        # Run ready tasks concurrently
        results = await asyncio.gather(
            *[_run_task(t, completed, state.task_id) for t in ready],
            return_exceptions=False,
        )

        for task, result in zip(ready, results):
            completed[task.agent_id] = result.get("result")
            all_results.append(result)
            pending.remove(task)

    return {"results": all_results}


# ---------------------------------------------------------------------------
# Single-agent dispatcher (kept for backward compat / single-task path)
# ---------------------------------------------------------------------------

async def dispatcher_node(state: AgentState) -> dict:
    dispatcher = AgentDispatcher(registry)
    request = AgentRequest(
        task_id=state.task_id,
        user_id="system",
        session_id=state.task_id,
        agent_id=state.selected_agent,
        task=state.user_input,
        input={"query": state.user_input},
    )
    response = await dispatcher.execute(request)
    if response.status == "failed":
        return {"error": response.error or "Agent execution failed."}
    return {"results": [{"agent_id": response.agent_id, "result": response.result}]}


# ---------------------------------------------------------------------------
# Aggregator
# ---------------------------------------------------------------------------

# ---------------------------------------------------------------------------
# General LLM node — answers questions not handled by any agent
# ---------------------------------------------------------------------------

async def general_llm_node(state: AgentState) -> dict:
    """Directly answer questions that don't match any registered agent."""
    from langchain_groq import ChatGroq

    llm = ChatGroq(api_key=settings.GROQ_API_KEY, model=settings.GROQ_MODEL)
    response = await llm.ainvoke(state.user_input)
    return {"final_response": response.content.strip()}


# ---------------------------------------------------------------------------
# Aggregator
# ---------------------------------------------------------------------------

async def aggregator_node(state: AgentState) -> dict:
    if state.error:
        return {"final_response": f"Error: {state.error}"}
    if not state.results:
        return {"final_response": "No results returned."}

    parts = []
    for r in state.results:
        agent = r.get("agent_id", "unknown")
        if r.get("status") == "failed":
            parts.append(f"[{agent}] failed: {r.get('error', 'unknown error')}")
        else:
            parts.append(f"[{agent}]\n{r.get('result', '')}")

    return {"final_response": "\n\n---\n\n".join(parts)}
