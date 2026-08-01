import time
import asyncio
from typing import Any, Dict
from groq import Groq
from app.services.ai.providers.base import BaseProvider
from app.services.ai.types import AIPayload, AIResponse
from app.core.config import settings

class GroqProvider(BaseProvider):
    def __init__(self):
        self.client = Groq(api_key=settings.GROQ_API_KEY) if settings.GROQ_API_KEY else None

    @property
    def provider_name(self) -> str:
        return "groq"

    async def generate(self, payload: AIPayload) -> AIResponse:
        if not self.client:
            return AIResponse(
                content="", 
                provider=self.provider_name, 
                model=payload.model, 
                execution_time_ms=0, 
                success=False, 
                error="GROQ_API_KEY not configured"
            )

        msgs = payload.messages or [
            {"role": "system", "content": payload.system_prompt},
            {"role": "user", "content": payload.user_prompt}
        ]
        
        kwargs: Dict[str, Any] = {
            "messages": msgs,
            "model": payload.model,
            "temperature": payload.temperature
        }
        
        if payload.max_tokens:
            kwargs["max_tokens"] = payload.max_tokens

        if payload.json_mode:
            kwargs["response_format"] = {"type": "json_object"}
            
        start_time = time.time()
        try:
            # Run the synchronous Groq client in a threadpool to avoid blocking
            completion = await asyncio.to_thread(self.client.chat.completions.create, **kwargs)
            content = completion.choices[0].message.content or ""
            execution_time = int((time.time() - start_time) * 1000)
            
            return AIResponse(
                content=content,
                provider=self.provider_name,
                model=payload.model,
                execution_time_ms=execution_time,
                success=True
            )
        except Exception as e:
            execution_time = int((time.time() - start_time) * 1000)
            return AIResponse(
                content="",
                provider=self.provider_name,
                model=payload.model,
                execution_time_ms=execution_time,
                success=False,
                error=str(e)
            )
