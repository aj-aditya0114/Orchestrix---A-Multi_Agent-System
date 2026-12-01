"""Result aggregation logic."""
from typing import Any, Dict, List


class Aggregator:
    def aggregate(self, results: List[Dict[str, Any]]) -> str:
        """Merge agent outputs into a single coherent response."""
        raise NotImplementedError
