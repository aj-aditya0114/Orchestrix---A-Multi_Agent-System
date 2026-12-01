"""Task planning logic."""
from typing import Any, Dict, List


class Planner:
    def create_plan(self, user_input: str) -> List[Dict[str, Any]]:
        """Decompose a user request into ordered sub-tasks."""
        raise NotImplementedError
