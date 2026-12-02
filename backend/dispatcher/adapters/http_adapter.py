import httpx
from dispatcher.adapters.base import BaseAgentAdapter
from schemas.agent_request import AgentRequest
from schemas.agent_response import AgentResponse


class HTTPAdapter(BaseAgentAdapter):
    def __init__(self, agent_id: str, endpoint: str):
        super().__init__(agent_id)
        self.endpoint = endpoint

    async def execute(self, request: AgentRequest) -> AgentResponse:
        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    self.endpoint,
                    json=request.model_dump(),
                    timeout=60.0,
                )
                response.raise_for_status()
                data = response.json()
            return AgentResponse(
                task_id=request.task_id,
                agent_id=self.agent_id,
                status="completed",
                result=data,
                metadata={"framework": "http"},
            )
        except Exception as e:
            return AgentResponse(
                task_id=request.task_id,
                agent_id=self.agent_id,
                status="failed",
                error=str(e),
                metadata={"framework": "http"},
            )
