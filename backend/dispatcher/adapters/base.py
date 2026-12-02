"""Base adapter interface all framework adapters must implement."""
from abc import ABC, abstractmethod
from schemas.agent_request import AgentRequest
from schemas.agent_response import AgentResponse


class BaseAgentAdapter(ABC):
    def __init__(self, agent_id: str):
        self.agent_id = agent_id

    @abstractmethod
    async def execute(self, request: AgentRequest) -> AgentResponse:
        """Execute the agent and return its result."""
        pass
