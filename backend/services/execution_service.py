"""Business logic for agent execution tracking."""
from typing import List, Optional


class ExecutionService:
    async def start_execution(self, task_id: str, agent_id: str) -> dict:
        raise NotImplementedError

    async def get_execution(self, execution_id: str) -> Optional[dict]:
        raise NotImplementedError

    async def list_executions(self) -> List[dict]:
        raise NotImplementedError
