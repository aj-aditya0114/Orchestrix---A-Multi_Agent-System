"""Task dispatcher — routes tasks to the right agent adapter."""
from typing import Any, Dict
from registry.agent_registry import registry
from dispatcher.adapters.base import BaseAdapter
from dispatcher.adapters.langgraph_adapter import LangGraphAdapter
from dispatcher.adapters.langchain_adapter import LangChainAdapter
from dispatcher.adapters.crewai_adapter import CrewAIAdapter
from dispatcher.adapters.http_adapter import HTTPAdapter

ADAPTER_MAP: Dict[str, type[BaseAdapter]] = {
    "langgraph": LangGraphAdapter,
    "langchain": LangChainAdapter,
    "crewai": CrewAIAdapter,
    "http": HTTPAdapter,
}


class Dispatcher:
    async def dispatch(self, agent_id: str, payload: Dict[str, Any]) -> Any:
        metadata = registry.get(agent_id)
        if not metadata:
            raise ValueError(f"Agent '{agent_id}' not found in registry.")
        adapter_cls = ADAPTER_MAP.get(metadata.framework)
        if not adapter_cls:
            raise ValueError(f"No adapter for framework '{metadata.framework}'.")
        adapter = adapter_cls(metadata)
        return await adapter.run(payload)
