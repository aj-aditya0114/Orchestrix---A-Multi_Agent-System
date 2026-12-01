from typing import Any, Dict
from dispatcher.adapters.base import BaseAdapter


class LangChainAdapter(BaseAdapter):
    async def run(self, payload: Dict[str, Any]) -> Any:
        raise NotImplementedError
