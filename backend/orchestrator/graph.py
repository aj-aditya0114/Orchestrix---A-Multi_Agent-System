"""LangGraph orchestration graph definition."""
from langgraph.graph import StateGraph
from orchestrator.state import AgentState
from orchestrator.nodes import planner_node, dispatcher_node, aggregator_node
from orchestrator.routing import route_next


def build_graph() -> StateGraph:
    graph = StateGraph(AgentState)

    graph.add_node("planner", planner_node)
    graph.add_node("dispatcher", dispatcher_node)
    graph.add_node("aggregator", aggregator_node)

    graph.set_entry_point("planner")
    graph.add_conditional_edges("planner", route_next)
    graph.add_edge("dispatcher", "aggregator")

    return graph.compile()
