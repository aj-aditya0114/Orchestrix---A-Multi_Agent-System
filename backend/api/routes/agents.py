from fastapi import APIRouter

router = APIRouter()


@router.get("/")
async def list_agents():
    """List registered agents."""
    pass


@router.post("/")
async def register_agent():
    """Register a new agent."""
    pass
