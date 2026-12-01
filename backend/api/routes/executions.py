from fastapi import APIRouter

router = APIRouter()


@router.get("/")
async def list_executions():
    """List all executions."""
    pass


@router.get("/{execution_id}")
async def get_execution(execution_id: str):
    """Get a specific execution by ID."""
    pass
