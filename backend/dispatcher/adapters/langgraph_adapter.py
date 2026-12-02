from typing import Any, Callable
from dispatcher.adapters.base import BaseAgentAdapter
from schemas.agent_request import AgentRequest
from schemas.agent_response import AgentResponse


class LangGraphAdapter(BaseAgentAdapter):
    def __init__(
        self,
        agent_id: str,
        graph: Any,
        input_mapper: Callable | None = None,
        result_mapper: Callable | None = None,
    ):
        super().__init__(agent_id)
        self.graph = graph
        self.input_mapper = input_mapper or (lambda request: request.input)
        self.result_mapper = result_mapper or (lambda result: result)

    async def execute(self, request: AgentRequest) -> AgentResponse:
        try:
            graph_input = self.input_mapper(request)
            result = await self.graph.ainvoke(
                graph_input,
                config={"configurable": {"thread_id": request.session_id}},
            )
            final_result = self.result_mapper(result)
            return AgentResponse(
                task_id=request.task_id,
                agent_id=self.agent_id,
                status="completed",
                result=final_result,
                metadata={"framework": "langgraph"},
            )
        except Exception as e:
            return AgentResponse(
                task_id=request.task_id,
                agent_id=self.agent_id,
                status="failed",
                error=str(e),
                metadata={"framework": "langgraph"},
            )
