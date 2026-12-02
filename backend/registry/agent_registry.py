"""Central registry for all available agents."""
from typing import Dict, Optional
from registry.agent_metadata import AgentMetadata


class AgentRegistry:
    def __init__(self):
        self.agents = {}

    def register(self, agent_id, adapter):
        if agent_id in self.agents:
            raise ValueError(f"Agent already registered: {agent_id}")
        self.agents[agent_id] = adapter


    def get_agent(self, agent_id):
        return self.agents.get(agent_id)

    def list_agents(self):
        return list(self.agents.keys())

    def unregister(self, agent_id):
        self.agents.pop(agent_id, None)

registry = AgentRegistry()
