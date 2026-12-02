"""Execution endpoints — submit work to an agent and retrieve results."""
import uuid

from fastapi import APIRouter, Depends, HTTPException

from api.dependencies import get_dispatcher
from dispatcher.dispatcher import AgentDispatcher
from schemas.agent_request import AgentRequest
from schemas.agent_response import AgentResponse

router = APIRouter()


@router.post("/", response_model=AgentResponse)
async def run_agent(
    request: AgentRequest,
    dispatcher: AgentDispatcher = Depends(get_dispatcher),
):
    """Submit a task to the specified agent and return its result."""
    if not request.task_id:
        request = request.model_copy(update={"task_id": str(uuid.uuid4())})
    return await dispatcher.execute(request)


@router.get("/{agent_id}/health")
async def agent_health(
    agent_id: str,
    dispatcher: AgentDispatcher = Depends(get_dispatcher),
):
    """Return whether the agent is registered and available."""
    from registry.agent_registry import registry
    if registry.get_agent(agent_id) is None:
        raise HTTPException(status_code=404, detail=f"Agent '{agent_id}' not found")
    return {"agent_id": agent_id, "available": registry.is_available(agent_id)}
