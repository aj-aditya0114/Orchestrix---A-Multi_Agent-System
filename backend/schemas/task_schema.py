from typing import Any, Dict, List, Optional
from pydantic import BaseModel
from datetime import datetime


class TaskCreate(BaseModel):
    title: str
    description: str
    payload: Dict[str, Any] = {}


class TaskRead(BaseModel):
    id: str
    title: str
    description: str
    status: str
    created_at: datetime
    updated_at: Optional[datetime] = None
