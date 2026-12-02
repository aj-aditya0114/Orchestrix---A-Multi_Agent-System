from database.session import get_db
from dispatcher.dispatcher import AgentDispatcher
from fastapi import Depends
from registry.agent_registry import registry
from sqlalchemy.orm import Session


def get_database(db: Session = Depends(get_db)):
    return db


def get_dispatcher() -> AgentDispatcher:
    return AgentDispatcher(registry)
