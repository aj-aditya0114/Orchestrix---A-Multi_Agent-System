"""Agent registry endpoints."""
from typing import List

from fastapi import APIRouter, HTTPException

from registry.agent_metadata import AgentMetadata
from registry.agent_registry import registry

router = APIRouter()


@router.get("/", response_model=List[AgentMetadata])
async def list_agents():
    """Return metadata for all registered agents."""
    return registry.list_metadata()


@router.get("/{agent_id}", response_model=AgentMetadata)
async def get_agent(agent_id: str):
    """Return metadata for a single agent."""
    meta = registry.get_metadata(agent_id)
    if meta is None:
        raise HTTPException(status_code=404, detail=f"Agent '{agent_id}' not found")
    return meta


@router.get("/{agent_id}/availability")
async def check_availability(agent_id: str):
    """Check whether an agent is registered and available."""
    if registry.get_metadata(agent_id) is None and registry.get_agent(agent_id) is None:
        raise HTTPException(status_code=404, detail=f"Agent '{agent_id}' not found")
    return {"agent_id": agent_id, "available": registry.is_available(agent_id)}
