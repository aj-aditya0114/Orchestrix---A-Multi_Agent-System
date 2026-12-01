from typing import List, Optional
from pydantic import BaseModel


class AgentMetadata(BaseModel):
    agent_id: str
    name: str
    description: str
    framework: str  # langgraph | langchain | crewai | http
    capabilities: List[str] = []
    endpoint: Optional[str] = None
