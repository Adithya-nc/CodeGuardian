import json
from unittest.mock import AsyncMock, Mock

import httpx
import pytest
from fastapi.testclient import TestClient

from app.core.config import settings
from app.main import app
from app.services.ai.orchestrator import AIProviderManager, orchestrator
from app.services.python_repair import repair_syntax

client = TestClient(app)
BROKEN = """def calculate_total(numbers)
    total = 0

    for number in numbers:
    total += number

    return total

values = [10, 20, 30, 40

if len(values) > 0
    print(calculate_total(values))
else:
    print("Empty list")
"""
FIXED = (
    BROKEN.replace("numbers)\n", "numbers):\n")
    .replace("    total +=", "        total +=")
    .replace("40\n", "40]\n")
    .replace("> 0\n", "> 0:\n")
)


def generate(code, **options):
    return client.post(
        "/api/generate-perfect-code", json=dict(code=code, language="py", **options)
    ).json()


def completion(data):
    return httpx.Response(
        200,
        json={
            "choices": [
                {"finish_reason": "stop", "message": {"content": json.dumps(data)}}
            ]
        },
    )


@pytest.fixture
def providers(monkeypatch):
    monkeypatch.setattr(settings, "AI_ENABLE_FALLBACK", True)
    fresh = AIProviderManager().providers
    monkeypatch.setattr(orchestrator, "providers", fresh)
    for provider in fresh.values():
        provider.key = "test-only"
        provider._request = AsyncMock(side_effect=AssertionError("unexpected request"))
    return fresh["sambanova"], fresh["groq"]


def test_invalid_key_and_rate_limit(providers, monkeypatch):
    clock = Mock()
    clock.monotonic.return_value = 1000
    monkeypatch.setattr("app.services.ai.providers.chat.time", clock)
    samba, groq = providers
    samba._request = AsyncMock(return_value=httpx.Response(401, text="private body"))
    groq._request = AsyncMock(
        return_value=httpx.Response(429, headers={"retry-after": "89"})
    )
    for _ in range(2):
        result = generate("x =")
        assert not result["success"] and not result["perfectCode"]
        assert result["stage"] == "failed"
        assert "SAMBANOVA_API_KEY" in result["explanation"]
        assert "Rate limit" in result["explanation"]
        assert "Retry in 89s" in result["explanation"]
        assert "private body" not in str(result) and "test-only" not in str(result)
    samba._request.assert_awaited_once()
    groq._request.assert_awaited_once()


def test_offline_syntax_only(providers):
    for provider in providers:
        provider.key = ""
    result = generate(BROKEN)
    assert result["success"] and result["stage"] == "syntax_only"
    assert result["perfectCode"] == FIXED
    assert "backend/.env" in result["reason"]
    assert not generate(BROKEN, excluded_fixes=["indentation"])["success"]
    assert not generate(FIXED)["success"]


def test_invalid_schema_uses_other_provider(providers):
    samba, groq = providers
    samba._request = AsyncMock(return_value=completion({"wrong": "field"}))
    groq._request = AsyncMock(
        side_effect=[completion({"perfectCode": FIXED}), completion({"defects": []})]
    )
    result = generate(BROKEN)
    assert result["stage"] == "reviewed" and result["perfectCode"] == FIXED
    assert groq._request.await_count == 2


def test_verification_outage_discards_generated_source(providers):
    samba, groq = providers
    samba._request = AsyncMock(
        side_effect=[completion({"perfectCode": "pass"}), httpx.Response(503)]
    )
    groq.key = ""
    result = generate(BROKEN)
    assert result["stage"] == "syntax_only" and result["perfectCode"] == FIXED


@pytest.mark.parametrize(
    "code",
    [
        "def f()\n    return missing",
        "x =",
        "x = [1,\n    2",
        "for i in range(2):\nprint(i)\nprint(i)",
        "x = 1",
    ],
)
def test_unsupported_or_remaining_defects_are_withheld(code):
    assert repair_syntax(code) is None


def test_preserve_comments_and_line_endings():
    original = "if '#'  # comment\r\n    print('✓')\r\n"
    assert repair_syntax(original) == original.replace("'  #", "':  #")


@pytest.mark.parametrize("status", [400, 404])
def test_generation_recovers_from_retired_groq_model(providers, status):
    samba, groq = providers
    samba._request = AsyncMock(return_value=httpx.Response(401))
    groq.model = "retired"
    groq._request = AsyncMock(
        side_effect=[
            httpx.Response(status, json={"error": {"code": "model_decommissioned"}}),
            completion({"perfectCode": FIXED}),
            completion({"defects": []}),
        ]
    )
    result = generate(BROKEN)
    assert result["stage"] == "reviewed"
    assert groq.model == "openai/gpt-oss-120b"
    assert groq._request.await_args_list[1].kwargs["model"] == groq.model
    assert groq._request.await_count == 3
    assert client.get("/api/health").json()["model"] == groq.model
    samba._request.assert_awaited_once()


@pytest.mark.parametrize("status", [400, 401, 403, 429, 503])
def test_no_model_retry_for_other_failures(providers, status):
    samba, groq = providers
    samba.key = ""
    groq.model = "custom"
    groq._request = AsyncMock(
        return_value=httpx.Response(status, json={"error": {"code": "other"}})
    )
    result = generate("x =")
    assert result["stage"] == "failed"
    assert groq.model == "custom"
    groq._request.assert_awaited_once()
    if status in (401, 403):
        assert "Retry in" not in result["reason"]


def test_no_model_change_without_fallback(providers, monkeypatch):
    monkeypatch.setattr(settings, "AI_ENABLE_FALLBACK", False)
    samba, groq = providers
    samba.model = "custom"
    samba._request = AsyncMock(return_value=httpx.Response(404))
    result = generate("x =")
    assert result["stage"] == "failed"
    samba._request.assert_awaited_once()
    groq._request.assert_not_awaited()


@pytest.mark.parametrize("delay, expected", [(1, "reviewed"), (90, "failed")])
def test_verify_after_quota_reset_without_regenerating(providers, delay, expected):
    samba, groq = providers
    samba._request = AsyncMock(return_value=httpx.Response(401))
    groq._request = AsyncMock(
        side_effect=[
            completion({"perfectCode": "x = 1"}),
            httpx.Response(429, headers={"retry-after": str(delay)}),
            completion({"defects": []}),
        ]
    )
    result = generate("x =")
    assert result["stage"] == expected
    assert groq._request.await_count == (3 if delay == 1 else 2)
    if delay == 1:
        assert groq._request.await_args_list[1] == groq._request.await_args_list[2]
        assert result["perfectCode"] == "x = 1"
    else:
        assert not result["perfectCode"]
    samba._request.assert_awaited_once()


def test_generation_waits_once_for_short_cooldown(providers):
    samba, groq = providers
    samba.key = ""
    groq._request = AsyncMock(
        side_effect=[
            httpx.Response(429, headers={"retry-after": "1"}),
            completion({"perfectCode": "x = 1"}),
            completion({"defects": []}),
        ]
    )
    result = generate("x =")
    assert result["stage"] == "reviewed"
    assert groq._request.await_count == 3
    assert groq._request.await_args_list[0] == groq._request.await_args_list[1]
