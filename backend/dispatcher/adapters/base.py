"""Base adapter interface all framework adapters must implement."""
from abc import ABC, abstractmethod
from typing import Any, Dict
from registry.agent_metadata import AgentMetadata


class BaseAdapter(ABC):
    def __init__(self, metadata: AgentMetadata) -> None:
        self.metadata = metadata

    @abstractmethod
    async def run(self, payload: Dict[str, Any]) -> Any:
        """Execute the agent and return its result."""
