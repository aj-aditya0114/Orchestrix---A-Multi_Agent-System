import httpx
from typing import Any, Dict
from dispatcher.adapters.base import BaseAdapter


class HTTPAdapter(BaseAdapter):
    async def run(self, payload: Dict[str, Any]) -> Any:
        async with httpx.AsyncClient() as client:
            response = await client.post(self.metadata.endpoint, json=payload)
            response.raise_for_status()
            return response.json()
