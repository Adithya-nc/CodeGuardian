from app.core.config import settings
from app.services.ai.providers.chat import ChatProvider
from app.services.ai.types import AIPayload, AIResponse


class AIProviderManager:
    """One call per provider at most, with independent per-process load limits."""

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
        for name in routes if settings.AI_ENABLE_FALLBACK else routes[:1]:
            response = await self.providers[name].generate(payload, failures)
            if response and response.success:
                return response
        return AIResponse(
            content="",
            provider="orchestrator",
            model="",
            execution_time_ms=0,
            success=False,
            error=" ".join(failures) or "AI providers are busy. Retry shortly.",
        )


orchestrator = AIProviderManager()
