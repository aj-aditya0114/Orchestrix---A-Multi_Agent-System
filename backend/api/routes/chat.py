"""Chat endpoint — entry point for all user requests."""
import uuid
import json
import logging
from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter
from pydantic import BaseModel
from langgraph_checkpoint_postgres.aio import AsyncPostgresSaver

from orchestrator.graph import build_graph
from orchestrator.state import AgentState
from database.session import AsyncSessionLocal
from database.models import ChatSession
from core.config import settings
from core.redis_client import get_redis

logger = logging.getLogger(__name__)
router = APIRouter()

_checkpointer: AsyncPostgresSaver | None = None


async def init_checkpointer() -> None:
    global _checkpointer
    _checkpointer = await AsyncPostgresSaver.from_conn_string(settings.DATABASE_URL)
    await _checkpointer.setup()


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
    graph = build_graph(checkpointer=_checkpointer)
    initial_state = AgentState(task_id=task_id, user_input=body.message)
    config = {"configurable": {"thread_id": task_id}}

    result: dict = await graph.ainvoke(initial_state, config=config)
    agents_used = list({r["agent_id"] for r in result.get("results", [])})
    final_response = result.get("final_response", "")

    # Persist to PostgreSQL
    try:
        async with AsyncSessionLocal() as session:
            session.add(ChatSession(
                task_id=task_id,
                user_input=body.message,
                final_response=final_response,
                agents_used=",".join(agents_used),
            ))
            await session.commit()
    except Exception:
        logger.exception("Failed to persist ChatSession for task_id=%s", task_id)

    # Persist to Redis
    try:
        redis = get_redis()
        payload = json.dumps({
            "task_id": task_id,
            "user_input": body.message,
            "final_response": final_response,
            "agents_used": agents_used,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        })
        await redis.set(f"session:{task_id}", payload, ex=86400)
    except Exception:
        logger.exception("Failed to write Redis session for task_id=%s", task_id)

    return ChatResponse(task_id=task_id, agents_used=agents_used, response=final_response)
