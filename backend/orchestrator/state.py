from typing import Any, Dict, List, Optional
from pydantic import BaseModel


class Task(BaseModel):
    agent_id: str
    task: str
    depends_on: List[str] = []   # agent_ids this task must wait for


class AgentState(BaseModel):
    task_id: str
    user_input: str
    selected_agent: Optional[str] = None
    plan: Optional[List[Dict[str, Any]]] = None   # kept for backward compat
    tasks: List[Task] = []                         # multi-agent task list
    results: List[Dict[str, Any]] = []
    final_response: Optional[str] = None
    error: Optional[str] = None
    general_question: bool = False
