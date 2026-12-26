"""Shared OpenAI-compatible transport. Never log keys, prompts or upstream bodies."""

import asyncio
import json
import time

import httpx

from app.core.config import settings
from app.core.logging import logger
from app.services.ai.types import AIPayload, AIResponse


class ChatProvider:
    def __init__(self, name: str, url: str, key: str, model: str):
        self.name = name
        self.url = url
        self.key = key.strip()
        self.model = model
        self.slots = asyncio.Semaphore(settings.AI_CONCURRENCY)
        self.resume_at = 0.0

    async def generate(self, payload: AIPayload) -> AIResponse | None:
        # Fail over immediately when all slots are occupied. No unbounded queue.
        if not self.key or self.slots.locked() or time.monotonic() < self.resume_at:
            return None
        async with self.slots:
            start = time.monotonic()
            try:
                response = await asyncio.wait_for(
                    self._request(payload), timeout=settings.AI_REQUEST_TIMEOUT
                )
                if not response.is_success:
                    status = response.status_code
                    if status in (401, 403, 404):
                        self.resume_at = time.monotonic() + 300
                    elif status == 429:
                        delay = response.headers.get("retry-after", "60")
                        self.resume_at = time.monotonic() + 60
                        if delay.isdecimal():
                            self.resume_at = time.monotonic() + max(1, int(delay))
                    elif status >= 500:
                        self.resume_at = time.monotonic() + 15
                    logger.warning("%s returned HTTP %d", self.name, status)
                    return None
                choice = response.json()["choices"][0]
                content = choice["message"]["content"]
                if choice.get("finish_reason") != "stop" or not content.strip():
                    return None
                if payload.json_mode and not isinstance(json.loads(content), dict):
                    return None
                return AIResponse(
                    content=content,
                    provider=self.name,
                    model=self.model,
                    execution_time_ms=int((time.monotonic() - start) * 1000),
                    success=True,
                )
            except (TimeoutError, httpx.HTTPError) as exc:
                self.resume_at = time.monotonic() + 15
                logger.warning("%s unavailable (%s)", self.name, type(exc).__name__)
            except (ValueError, KeyError, IndexError, TypeError, AttributeError):
                logger.warning("%s returned an invalid response", self.name)
            return None

    async def _request(self, payload: AIPayload):
        body = {
            "model": self.model,
            "messages": payload.messages
            or [
                {"role": "system", "content": payload.system_prompt},
                {"role": "user", "content": payload.user_prompt},
            ],
            "temperature": payload.temperature,
        }
        if payload.max_tokens:
            body["max_tokens"] = payload.max_tokens
        if payload.json_mode:
            body["response_format"] = {"type": "json_object"}
        async with httpx.AsyncClient(timeout=settings.AI_REQUEST_TIMEOUT) as client:
            return await client.post(
                self.url, json=body, headers={"Authorization": f"Bearer {self.key}"}
            )
