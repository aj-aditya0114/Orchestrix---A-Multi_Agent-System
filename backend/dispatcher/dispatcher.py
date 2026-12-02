"""Task dispatcher — routes tasks to the right agent adapter."""
from typing import Dict, Type
from registry.agent_registry import AgentRegistry
from dispatcher.adapters.base import BaseAgentAdapter
from dispatcher.adapters.langgraph_adapter import LangGraphAdapter
from dispatcher.adapters.langchain_adapter import LangChainAdapter
from dispatcher.adapters.crewai_adapter import CrewAIAdapter
from dispatcher.adapters.http_adapter import HTTPAdapter
from schemas.agent_request import AgentRequest
from schemas.agent_response import AgentResponse

ADAPTER_MAP: Dict[str, Type[BaseAgentAdapter]] = {
    "langgraph": LangGraphAdapter,
    "langchain": LangChainAdapter,
    "crewai": CrewAIAdapter,
    "http": HTTPAdapter,
}


class AgentDispatcher:
    def __init__(self, registry: AgentRegistry):
        self.registry = registry

    async def execute(self, request: AgentRequest) -> AgentResponse:
        adapter = self.registry.get_agent(request.agent_id)
        if adapter is None:
            return AgentResponse(
                task_id=request.task_id,
                agent_id=request.agent_id,
                status="failed",
                error=f"Agent '{request.agent_id}' not found in registry",
            )
        return await adapter.execute(request)
