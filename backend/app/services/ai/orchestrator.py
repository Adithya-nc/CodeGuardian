import asyncio
import time

from app.core.config import settings
from app.services.ai.providers.chat import ChatProvider
from app.services.ai.types import AIPayload, AIResponse


class AIProviderManager:
    """Route requests with bounded model recovery and repair retries."""

    def __init__(self):
        self.providers = {
            "groq": ChatProvider(
                "groq",
                "https://api.groq.com/openai/v1/chat/completions",
                settings.GROQ_API_KEY,
                settings.GROQ_MODEL,
            ),
            "sambanova": ChatProvider(
                "sambanova",
                "https://api.sambanova.ai/v1/chat/completions",
                settings.SAMBANOVA_API_KEY,
                settings.SAMBANOVA_MODEL,
            ),
        }

    async def execute(
        self, payload: AIPayload, feature: str = "analyzer"
    ) -> AIResponse:
        routes = ("groq", "sambanova")
        if feature in {"generator", "assistant"}:
            routes = routes[::-1]
        failures = []
        if not settings.AI_ENABLE_FALLBACK:
            routes = routes[:1]
        for name in routes:
            response = await self.providers[name].generate(payload, failures)
            if response and response.success:
                return response
        # Retry just the interrupted repair stage, once, after trying all
        # allowed providers. Never occupy a concurrency slot while waiting.
        if payload.wait_for_quota:
            limited = [
                provider
                for name in routes
                if (provider := self.providers[name]).rate_limited
                and provider.resume_at > time.monotonic()
            ]
            if limited:
                provider = min(limited, key=lambda p: p.resume_at)
                delay = max(0, provider.resume_at - time.monotonic())
                if delay <= 35:
                    await asyncio.sleep(delay + 1)
                    retry_errors = []
                    response = await provider.generate(payload, retry_errors)
                    if response and response.success:
                        return response
                    failures = retry_errors
        return AIResponse(
            content="",
            provider="orchestrator",
            model="",
            execution_time_ms=0,
            success=False,
            error=" ".join(failures) or "AI providers are busy. Retry shortly.",
        )


orchestrator = AIProviderManager()
