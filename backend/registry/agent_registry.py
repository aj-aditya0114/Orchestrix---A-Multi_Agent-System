"""Central registry for all available agents."""
from typing import Dict, Optional
from registry.agent_metadata import AgentMetadata


class AgentRegistry:
    _agents: Dict[str, AgentMetadata] = {}

    def register(self, metadata: AgentMetadata) -> None:
        self._agents[metadata.agent_id] = metadata

    def get(self, agent_id: str) -> Optional[AgentMetadata]:
        return self._agents.get(agent_id)

    def list_all(self) -> list[AgentMetadata]:
        return list(self._agents.values())


registry = AgentRegistry()
