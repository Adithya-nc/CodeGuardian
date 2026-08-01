import time
from app.services.ai.providers.base import BaseProvider
from app.services.ai.types import AIPayload, AIResponse

class OpenRouterProvider(BaseProvider):
    @property
    def provider_name(self) -> str:
        return "openrouter"

    async def generate(self, payload: AIPayload) -> AIResponse:
        # Placeholder for OpenRouter implementation using httpx
        return AIResponse(
            content="",
            provider=self.provider_name,
            model=payload.model,
            execution_time_ms=0,
            success=False,
            error="OpenRouter provider not fully implemented yet."
        )
