from pathlib import Path

from fastapi import FastAPI

from api.routes import agents, chat, executions, tasks
from core.config import settings
from core.logging import setup_logging
from registry.discovery import discover_agents
from registry.register_agents import register_all_agents

setup_logging()

app = FastAPI(title="Unified Multi-Agent System", version="0.1.0")

app.include_router(chat.router, prefix="/api/chat", tags=["chat"])
app.include_router(tasks.router, prefix="/api/tasks", tags=["tasks"])
app.include_router(agents.router, prefix="/api/agents", tags=["agents"])
app.include_router(executions.router, prefix="/api/executions", tags=["executions"])

_AGENTS_DIR = Path(__file__).parent / "agents"


@app.on_event("startup")
async def startup():
    register_all_agents()                 # adapters + metadata for known agents
    discover_agents(_AGENTS_DIR)          # pick up metadata for any additional agents


@app.get("/health")
async def health_check():
    return {"status": "ok"}
