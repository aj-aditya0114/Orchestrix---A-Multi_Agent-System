"""Conversation and agent memory management."""
from typing import Any, Dict, List


class MemoryService:
    def store(self, key: str, value: Any) -> None:
        raise NotImplementedError

    def retrieve(self, key: str) -> Any:
        raise NotImplementedError

    def clear(self, key: str) -> None:
        raise NotImplementedError
