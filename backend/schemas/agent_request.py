from typing import Any, Dict, Optional
from pydantic import BaseModel


class AgentRequest(BaseModel):
    agent_id: str
    task_id: str
    payload: Dict[str, Any]
    metadata: Optional[Dict[str, Any]] = None
