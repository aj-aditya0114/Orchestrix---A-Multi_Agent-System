"""Conditional routing logic for the orchestration graph."""
from orchestrator.state import AgentState


def route_after_planner(state: AgentState) -> str:
    if state.error:
        return "aggregator"
    # Use parallel dispatcher whenever we have a task list (single or multi)
    if state.tasks:
        return "parallel_dispatcher"
    return "aggregator"
