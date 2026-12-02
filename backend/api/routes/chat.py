"""Chat endpoint — entry point for all user requests."""
import uuid
from typing import List, Optional
from fastapi import APIRouter
from pydantic import BaseModel
from orchestrator.graph import build_graph
from orchestrator.state import AgentState

router = APIRouter()
_graph = None


def _get_graph():
    global _graph
    if _graph is None:
        _graph = build_graph()
    return _graph


class ChatRequest(BaseModel):
    message: str
    task_id: str = ""


class ChatResponse(BaseModel):
    task_id: str
    agents_used: List[str]
    response: str


@router.post("/", response_model=ChatResponse)
async def chat(body: ChatRequest):
    task_id = body.task_id or str(uuid.uuid4())
    initial_state = AgentState(task_id=task_id, user_input=body.message)
    result: dict = await _get_graph().ainvoke(initial_state)

    agents_used = list({r["agent_id"] for r in result.get("results", [])})

    return ChatResponse(
        task_id=task_id,
        agents_used=agents_used,
        response=result.get("final_response", ""),
    )
