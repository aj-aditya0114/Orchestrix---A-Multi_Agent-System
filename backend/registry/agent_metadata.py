"""Agent metadata model — loaded from each agent's metadata.yaml."""
from pathlib import Path
from typing import List, Optional

import yaml
from pydantic import BaseModel


class AgentMetadata(BaseModel):
    agent_id: str
    name: str
    description: str
    framework: str          # langgraph | langchain | crewai | http
    tags: List[str] = []
    author: str = ""
    available: bool = True  # flipped to False if the agent fails its health check
    endpoint: Optional[str] = None  # used by HTTP agents only


def load_metadata_from_yaml(agent_id: str, yaml_path: Path) -> AgentMetadata:
    """Parse a metadata.yaml file and return an AgentMetadata instance."""
    with open(yaml_path) as f:
        data = yaml.safe_load(f)
    return AgentMetadata(
        agent_id=agent_id,
        name=data.get("title", agent_id),
        description=data.get("description", ""),
        framework=data.get("framework", "unknown"),
        tags=data.get("tags", []),
        author=data.get("author", ""),
    )
