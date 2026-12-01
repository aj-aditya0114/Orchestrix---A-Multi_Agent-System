"""Graph node implementations."""
from orchestrator.state import AgentState


async def planner_node(state: AgentState) -> AgentState:
    """Break the user request into sub-tasks."""
    return state


async def dispatcher_node(state: AgentState) -> AgentState:
    """Dispatch sub-tasks to appropriate agents."""
    return state


async def aggregator_node(state: AgentState) -> AgentState:
    """Aggregate agent results into a final response."""
    return state
