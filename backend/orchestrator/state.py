from typing import Any, Dict, List, Optional
from pydantic import BaseModel


class AgentState(BaseModel):
    task_id: str
    user_input: str
    plan: Optional[List[Dict[str, Any]]] = None
    results: List[Dict[str, Any]] = []
    final_response: Optional[str] = None
    error: Optional[str] = None
