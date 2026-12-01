"""Business logic for task management."""
from typing import List, Optional


class TaskService:
    async def create_task(self, title: str, description: str) -> dict:
        raise NotImplementedError

    async def get_task(self, task_id: str) -> Optional[dict]:
        raise NotImplementedError

    async def list_tasks(self) -> List[dict]:
        raise NotImplementedError
