import time
import asyncio
from typing import Any, Dict
from openai import AsyncOpenAI
from app.services.ai.providers.base import BaseProvider
from app.services.ai.types import AIPayload, AIResponse
from app.core.config import settings

class SambaNovaProvider(BaseProvider):
    def __init__(self):
        self.api_key = settings.SAMBANOVA_API_KEY
        if self.api_key:
            self.client = AsyncOpenAI(
                base_url="https://api.sambanova.ai/v1",
                api_key=self.api_key,
            )
        else:
            self.client = None

    @property
    def provider_name(self) -> str:
        return "sambanova"

    async def generate(self, payload: AIPayload) -> AIResponse:
        if not self.client:
            return AIResponse(
                content="", 
                provider=self.provider_name, 
                model=payload.model, 
                execution_time_ms=0, 
                success=False, 
                error="SAMBANOVA_API_KEY not configured"
            )

        msgs = payload.messages or [
            {"role": "system", "content": payload.system_prompt},
            {"role": "user", "content": payload.user_prompt}
        ]
        
        kwargs: Dict[str, Any] = {
            "messages": msgs,
            "model": settings.SAMBANOVA_MODEL,
            "temperature": payload.temperature
        }
        
        if payload.max_tokens:
            kwargs["max_tokens"] = payload.max_tokens

        if payload.json_mode:
            kwargs["response_format"] = {"type": "json_object"}
            
        start_time = time.time()
        try:
            completion = await self.client.chat.completions.create(**kwargs)
            content = completion.choices[0].message.content or ""
            execution_time = int((time.time() - start_time) * 1000)
            
            return AIResponse(
                content=content,
                provider=self.provider_name,
                model=settings.SAMBANOVA_MODEL,
                execution_time_ms=execution_time,
                success=True
            )
        except Exception as e:
            execution_time = int((time.time() - start_time) * 1000)
            return AIResponse(
                content="",
                provider=self.provider_name,
                model=settings.SAMBANOVA_MODEL,
                execution_time_ms=execution_time,
                success=False,
                error=str(e)
            )
