"""
Wire up the three concrete agents to the shared registry.

Each agent is wrapped in the appropriate adapter so that AgentDispatcher
can call every agent through the same execute(request) interface.
"""
from registry.agent_registry import registry
from dispatcher.adapters.langgraph_adapter import LangGraphAdapter
from dispatcher.adapters.langchain_adapter import LangChainAdapter
from dispatcher.adapters.crewai_adapter import CrewAIAdapter

# ── LangGraph agent: Web Research ────────────────────────────────────────────
from agents.web_research_agent.web_agent import build_graph as build_research_graph

# ── LangChain agent: Code Reviewer ───────────────────────────────────────────
from langchain_core.runnables import RunnableLambda
from agents.code_reviewer.review_agent import review_code

# ── CrewAI agent: Email Drafter ───────────────────────────────────────────────
from agents.email_drafter.drefter_agent import build_email_crew
from crewai import Agent, Crew, Process, Task
from langchain_openai import ChatOpenAI


def register_all_agents() -> None:
    """Call once at application startup to populate the registry."""

    # 1. Web Research Agent  (LangGraph)
    research_graph = build_research_graph()

    registry.register(
        "web_researcher",
        LangGraphAdapter(
            agent_id="web_researcher",
            graph=research_graph,
            # Map AgentRequest → graph input dict
            input_mapper=lambda req: {
                "query": req.input.get("query", req.task),
                "messages": [],
                "search_results": [],
                "report": "",
            },
            # Pull the finished report out of the graph state
            result_mapper=lambda state: state.get("report", ""),
        ),
    )

    # 2. Code Reviewer Agent  (LangChain)
    # Wrap the synchronous review_code function as a LangChain Runnable
    # so the adapter can call .ainvoke() on it.
    code_review_runnable = RunnableLambda(
        lambda inp: review_code(
            code=inp.get("code", ""),
            language=inp.get("language", "python"),
        )
    )

    registry.register(
        "code_reviewer",
        LangChainAdapter(
            agent_id="code_reviewer",
            agent=code_review_runnable,
            input_mapper=lambda req: req.input,
        ),
    )

    # 3. Email Drafter Agent  (CrewAI)
    # CrewAI Crew objects are constructed per-call inside build_email_crew,
    # so we wrap that factory in a minimal Crew holder that exposes
    # kickoff_async via a thin async shim.
    class EmailDrafterCrew:
        async def kickoff_async(self, inputs: dict) -> str:
            import asyncio
            return await asyncio.get_event_loop().run_in_executor(
                None,
                lambda: build_email_crew(
                    context=inputs.get("context", ""),
                    tone=inputs.get("tone", "professional"),
                    recipient=inputs.get("recipient", "the recipient"),
                ),
            )

    registry.register(
        "email_drafter",
        CrewAIAdapter(
            agent_id="email_drafter",
            crew=EmailDrafterCrew(),
            input_mapper=lambda req: req.input,
            result_mapper=lambda result: result,
        ),
    )
