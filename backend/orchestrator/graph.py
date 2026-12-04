"""LangGraph orchestration graph definition."""
from langgraph.graph import StateGraph, END
from orchestrator.state import AgentState
from orchestrator.nodes import planner_node, parallel_dispatcher_node, aggregator_node, general_llm_node
from orchestrator.routing import route_after_planner


def build_graph(checkpointer=None) -> StateGraph:
    graph = StateGraph(AgentState)

    graph.add_node("planner", planner_node)
    graph.add_node("parallel_dispatcher", parallel_dispatcher_node)
    graph.add_node("general_llm", general_llm_node)
    graph.add_node("aggregator", aggregator_node)

    graph.set_entry_point("planner")
    graph.add_conditional_edges("planner", route_after_planner)
    graph.add_edge("general_llm", END)
    graph.add_edge("parallel_dispatcher", "aggregator")
    graph.add_edge("aggregator", END)

    if checkpointer is not None:
        return graph.compile(checkpointer=checkpointer)
    return graph.compile()
