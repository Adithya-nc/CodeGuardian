import time
from app.services.ai.providers.base import BaseProvider
from app.services.ai.types import AIPayload, AIResponse

class TogetherProvider(BaseProvider):
    @property
    def provider_name(self) -> str:
        return "together"

    async def generate(self, payload: AIPayload) -> AIResponse:
        # Placeholder for Together AI implementation using httpx
        return AIResponse(
            content="",
            provider=self.provider_name,
            model=payload.model,
            execution_time_ms=0,
            success=False,
            error="Together AI provider not fully implemented yet."
        )
