from typing import Any, Dict, Optional
from pydantic import BaseModel, Field


class AgentRequest(BaseModel):
    task_id: str
    user_id: str
    session_id: str
    agent_id: str
    task: str
    input: Dict[str, Any] = Field(default_factory=dict)
    context: Dict[str, Any] = Field(default_factory=dict)
    metadata: Optional[Dict[str, Any]] = None
