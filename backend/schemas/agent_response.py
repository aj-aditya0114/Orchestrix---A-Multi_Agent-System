from typing import Any, Dict, Optional
from pydantic import BaseModel


class AgentResponse(BaseModel):
    agent_id: str
    task_id: str
    status: str  # success | error
    result: Optional[Any] = None
    error: Optional[str] = None
