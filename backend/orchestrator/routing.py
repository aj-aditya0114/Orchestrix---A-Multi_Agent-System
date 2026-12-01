"""Conditional routing logic for the orchestration graph."""
from orchestrator.state import AgentState


def route_next(state: AgentState) -> str:
    if state.error:
        return "aggregator"
    if state.plan:
        return "dispatcher"
    return "aggregator"
