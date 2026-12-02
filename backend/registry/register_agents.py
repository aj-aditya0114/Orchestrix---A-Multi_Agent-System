"""Wire up all concrete agents with their adapters and metadata."""
import asyncio
from pathlib import Path

from registry.agent_metadata import AgentMetadata
from registry.agent_registry import registry
from dispatcher.adapters.langgraph_adapter import LangGraphAdapter
from dispatcher.adapters.langchain_adapter import LangChainAdapter
from dispatcher.adapters.crewai_adapter import CrewAIAdapter

# ── Agents ────────────────────────────────────────────────────────────────────
from agents.web_research_agent.web_agent import build_graph as build_research_graph
from langchain_core.runnables import RunnableLambda
from agents.code_reviewer.review_agent import review_code
from agents.email_drafter.drefter_agent import build_email_crew
from agents.blog_writer.blog_agent import write_blog


def register_all_agents() -> None:
    """Call once at startup to populate the registry with adapters + metadata."""

    # 1. Web Research Agent  (LangGraph)
    registry.register(
        "web_research_agent",
        LangGraphAdapter(
            agent_id="web_research_agent",
            graph=build_research_graph(),
            input_mapper=lambda req: {
                "query": req.input.get("query", req.task),
                "messages": [],
                "search_results": [],
                "report": "",
            },
            result_mapper=lambda state: state.get("report", ""),
        ),
        metadata=AgentMetadata(
            agent_id="web_research_agent",
            name="Web Research Agent",
            description="Searches the web and synthesizes a structured research report",
            framework="langgraph",
            tags=["research", "web-search", "langgraph"],
            author="ashishpatel26",
        ),
    )

    # 2. Code Reviewer Agent  (LangChain)
    registry.register(
        "code_reviewer",
        LangChainAdapter(
            agent_id="code_reviewer",
            agent=RunnableLambda(
                lambda inp: review_code(
                    code=inp.get("code", ""),
                    language=inp.get("language", "python"),
                )
            ),
            input_mapper=lambda req: req.input,
        ),
        metadata=AgentMetadata(
            agent_id="code_reviewer",
            name="Code Reviewer",
            description="Reviews code for bugs, security issues, and style violations",
            framework="langchain",
            tags=["code-review", "security", "quality"],
            author="ashishpatel26",
        ),
    )

    # 3. Blog Writer Agent  (LangChain)
    registry.register(
        "blog_writer",
        LangChainAdapter(
            agent_id="blog_writer",
            agent=RunnableLambda(
                lambda inp: write_blog(topic=inp.get("query", inp.get("topic", "general")))
            ),
            input_mapper=lambda req: req.input,
        ),
        metadata=AgentMetadata(
            agent_id="blog_writer",
            name="Blog Writer",
            description="Writes well-structured blog posts on any topic",
            framework="langchain",
            tags=["blog", "writing", "content"],
            author="ashishpatel26",
        ),
    )

    # 4. Email Drafter Agent  (CrewAI)
    class _EmailCrew:
        async def kickoff_async(self, inputs: dict) -> str:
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
            crew=_EmailCrew(),
            input_mapper=lambda req: req.input,
            result_mapper=lambda result: result,
        ),
        metadata=AgentMetadata(
            agent_id="email_drafter",
            name="Email Drafter",
            description="Two-agent CrewAI system that drafts professional emails from context",
            framework="crewai",
            tags=["email", "communication", "productivity"],
            author="ashishpatel26",
        ),
    )
