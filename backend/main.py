import logging
from pathlib import Path

from fastapi import FastAPI

from api.routes import agents, chat, executions, tasks
from core.config import settings
from core.logging import setup_logging
from core.redis_client import init_redis, close_redis
from database.session import engine
from database.models import Base
from registry.discovery import discover_agents
from registry.register_agents import register_all_agents

setup_logging()
logger = logging.getLogger(__name__)

app = FastAPI(title="Unified Multi-Agent System", version="0.1.0")

app.include_router(chat.router, prefix="/api/chat", tags=["chat"])
app.include_router(tasks.router, prefix="/api/tasks", tags=["tasks"])
app.include_router(agents.router, prefix="/api/agents", tags=["agents"])
app.include_router(executions.router, prefix="/api/executions", tags=["executions"])

_AGENTS_DIR = Path(__file__).parent / "agents"


@app.on_event("startup")
async def startup():
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        await chat.init_checkpointer()
        await init_redis()
    except Exception:
        logger.exception("Startup failed — aborting")
        raise

    register_all_agents()
    discover_agents(_AGENTS_DIR)


@app.on_event("shutdown")
async def shutdown():
    await close_redis()


@app.get("/health")
async def health_check():
    return {"status": "ok"}
