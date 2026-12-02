from typing import Any, Dict, Literal, Optional
from pydantic import BaseModel, Field


class AgentResponse(BaseModel):
    task_id: str
    agent_id: str
    status: Literal["completed", "failed"]
    result: Optional[Any] = None
    error: Optional[str] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)
