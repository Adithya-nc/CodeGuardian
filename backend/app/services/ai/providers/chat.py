"""Shared OpenAI-compatible transport. Never log keys, prompts or upstream bodies."""

import asyncio
import json
import math
import time

import httpx

from app.core.config import DEFAULT_MODELS, settings
from app.core.logging import logger
from app.services.ai.types import AIPayload, AIResponse


class ChatProvider:
    def __init__(self, name: str, url: str, key: str, model: str):
        self.name = name
        self.url = url
        self.key = key.strip()
        self.model = model.strip() or DEFAULT_MODELS[name]
        self.slots = asyncio.Semaphore(settings.AI_CONCURRENCY)
        self.resume_at = 0.0
        self.cooldown_reason = ""
        self.retryable = True
        self.rate_limited = False

    def _pause(self, seconds: int, reason: str, *, retryable=True):
        self.retryable = retryable
        self.rate_limited = False
        self.resume_at = time.monotonic() + seconds
        self.cooldown_reason = reason

    @staticmethod
    def _missing_model(response: httpx.Response) -> bool:
        if response.status_code == 404:
            return True
        if response.status_code != 400:
            return False
        try:
            code = response.json()["error"]["code"]
        except (ValueError, KeyError, TypeError):
            return False
        return code in ("model_not_found", "model_decommissioned")

    async def _request_with_recovery(self, payload: AIPayload):
        # Keep recovery inside the same concurrency slot and timeout budget.
        model = self.model
        response = await self._request(payload)
        default = DEFAULT_MODELS[self.name]
        if (
            settings.AI_ENABLE_FALLBACK
            and model != default
            and self._missing_model(response)
        ):
            logger.warning(
                "%s model unavailable, trying the provider default", self.name
            )
            model = default
            response = await self._request(payload, model=default)
            if response.is_success:
                self.model = default
        return response, model

    def _http_failure(self, response: httpx.Response) -> str:
        status = response.status_code
        label = self.name.upper()
        if status in (401, 403):
            self._pause(
                300,
                f"Access denied. Check {label}_API_KEY and model access, then restart the backend.",
                retryable=False,
            )
        elif self._missing_model(response):
            self._pause(
                300,
                f"Model unavailable. Check access to {DEFAULT_MODELS[self.name]} and the {label}_MODEL setting.",
                retryable=False,
            )
        elif status == 429:
            delay = response.headers.get("retry-after", "").strip()
            seconds = (
                max(1, int(delay)) if delay.isdecimal() and len(delay) <= 8 else 60
            )
            self._pause(seconds, "Rate limit reached.")
            self.rate_limited = True
        elif status >= 500:
            self._pause(15, "Service unavailable.")
        elif status == 413:
            return "Request too large. Try a smaller file."
        else:
            return f"Request rejected (HTTP {status}). Check {label}_MODEL or try a smaller file."
        return self.cooldown_reason

    async def generate(
        self, payload: AIPayload, failures: list[str] | None = None
    ) -> AIResponse | None:
        # Only pass safe, application-defined messages back to this request.
        def fail(message: str) -> None:
            if failures is not None:
                remaining = math.ceil(self.resume_at - time.monotonic())
                if 0 < remaining and message == self.cooldown_reason and self.retryable:
                    message += f" Retry in {remaining}s."
                label = "Groq" if self.name == "groq" else "SambaNova"
                failures.append(f"{label} — {message}")

        if not self.key:
            return fail(
                f"Set {self.name.upper()}_API_KEY in backend/.env and restart the backend."
            )
        if time.monotonic() < self.resume_at:
            return fail(self.cooldown_reason)
        if self.slots.locked():
            return fail("All requests are busy. Retry shortly.")
        async with self.slots:
            start = time.monotonic()
            try:
                response, model = await asyncio.wait_for(
                    self._request_with_recovery(payload),
                    timeout=settings.AI_REQUEST_TIMEOUT,
                )
                if not response.is_success:
                    logger.warning(
                        "%s returned HTTP %d", self.name, response.status_code
                    )
                    return fail(self._http_failure(response))
                choice = response.json()["choices"][0]
                content = choice["message"]["content"]
                if choice.get("finish_reason") != "stop" or not content.strip():
                    return fail("Incomplete response. Retry with a smaller file.")
                if payload.response_schema:
                    payload.response_schema.model_validate_json(content)
                elif payload.json_mode and not isinstance(json.loads(content), dict):
                    return fail("Expected a JSON object. Retry generation.")
                return AIResponse(
                    content=content,
                    provider=self.name,
                    model=model,
                    execution_time_ms=int((time.monotonic() - start) * 1000),
                    success=True,
                )
            except (TimeoutError, httpx.HTTPError) as exc:
                self._pause(15, "Connection failed or timed out.")
                logger.warning("%s unavailable (%s)", self.name, type(exc).__name__)
                return fail(self.cooldown_reason)
            except (ValueError, KeyError, IndexError, TypeError, AttributeError):
                logger.warning("%s returned an invalid response", self.name)
                return fail("Invalid response format. Retry generation.")

    async def _request(self, payload: AIPayload, *, model: str | None = None):
        body = {
            "model": model or self.model,
            "messages": payload.messages
            or [
                {"role": "system", "content": payload.system_prompt},
                {"role": "user", "content": payload.user_prompt},
            ],
            "temperature": payload.temperature,
        }
        # Limit internal reasoning tokens for multi-stage structured reviews.
        if (
            self.name == "groq"
            and body["model"] in ("openai/gpt-oss-120b", "openai/gpt-oss-20b")
            and payload.response_schema
        ):
            body["reasoning_effort"] = "low"
        if payload.max_tokens:
            body["max_tokens"] = payload.max_tokens
        if payload.json_mode:
            body["response_format"] = {"type": "json_object"}
        async with httpx.AsyncClient(timeout=settings.AI_REQUEST_TIMEOUT) as client:
            return await client.post(
                self.url, json=body, headers={"Authorization": f"Bearer {self.key}"}
            )
