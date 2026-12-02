"""Central registry for all available agents."""
from typing import Dict, List, Optional

from registry.agent_metadata import AgentMetadata


class AgentRegistry:
    def __init__(self):
        self._adapters: Dict[str, object] = {}
        self._metadata: Dict[str, AgentMetadata] = {}

    def register(self, agent_id: str, adapter, metadata: Optional[AgentMetadata] = None) -> None:
        if agent_id in self._adapters:
            raise ValueError(f"Agent already registered: {agent_id}")
        self._adapters[agent_id] = adapter
        if metadata:
            self._metadata[agent_id] = metadata

    def get_agent(self, agent_id: str):
        return self._adapters.get(agent_id)

    def get_metadata(self, agent_id: str) -> Optional[AgentMetadata]:
        return self._metadata.get(agent_id)

    def list_agents(self) -> List[str]:
        return list(self._adapters.keys())

    def list_metadata(self) -> List[AgentMetadata]:
        return list(self._metadata.values())

    def is_available(self, agent_id: str) -> bool:
        """Return True only when the agent is registered and marked available."""
        meta = self._metadata.get(agent_id)
        return meta.available if meta else agent_id in self._adapters

    def set_availability(self, agent_id: str, available: bool) -> None:
        if agent_id in self._metadata:
            self._metadata[agent_id].available = available

    def unregister(self, agent_id: str) -> None:
        self._adapters.pop(agent_id, None)
        self._metadata.pop(agent_id, None)


registry = AgentRegistry()
