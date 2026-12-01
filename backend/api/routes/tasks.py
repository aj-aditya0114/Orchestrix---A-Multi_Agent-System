from fastapi import APIRouter

router = APIRouter()


@router.get("/")
async def list_tasks():
    """List all tasks."""
    pass


@router.post("/")
async def create_task():
    """Create a new task."""
    pass
