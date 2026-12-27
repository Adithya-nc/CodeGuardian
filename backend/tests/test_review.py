import json
from unittest.mock import AsyncMock

import httpx
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services.ai.orchestrator import AIProviderManager, orchestrator
from app.services.ai.types import AIPayload, AIResponse
from app.services.checks import check

client = TestClient(app)


def reply(data):
    return AIResponse(
        content=json.dumps(data),
        provider="mock",
        model="mock",
        execution_time_ms=1,
        success=data is not None,
    )


@pytest.mark.parametrize(
    "lang,code",
    [
        ("javascript", "const bad = ;"),
        ("typescript", "const x: = 1;"),
        ("tsx", "const ui = <p>"),
        ("java", "class T {"),
        ("go", "package main\nfunc x( {"),
        ("rust", "fn x() {"),
        ("c", "int main( {"),
        ("cpp", "class X {"),
        ("json", '{"bad": NaN}'),
        ("python", "def broken()\n    pass"),
    ],
)
def test_local_errors(lang, code):
    assert check(code, lang)[0].severity == "High"


def test_full_upload(monkeypatch):
    mock = AsyncMock(return_value=reply(None))
    monkeypatch.setattr(orchestrator, "execute", mock)
    code = "# comment\n" * 1200 + "print(missing)"
    response = client.post("/api/analyze-file", files={"file": ("script.py", code)})
    result = response.json()["quality"]
    assert not result["aiReviewed"]
    assert result["issues"][0]["line"] == 1201
    assert json.loads(mock.call_args.args[0].user_prompt)["source"] == code
    assert mock.await_count == 1


@pytest.mark.parametrize(
    "content,status", [(b"x" * 32769, 413), (b"\xff", 422), (b"\0", 422)]
)
def test_reject_bad_files(content, status):
    assert (
        client.post(
            "/api/analyze-file", files={"file": ("input.py", content)}
        ).status_code
        == status
    )


def test_repair_loop(monkeypatch):
    mock = AsyncMock(
        side_effect=[
            reply({"perfectCode": "x = "}),
            reply({"perfectCode": "x = 1"}),
            reply({"defects": []}),
        ]
    )
    monkeypatch.setattr(orchestrator, "execute", mock)
    result = client.post(
        "/api/generate-perfect-code", json={"code": "x =", "language": "py"}
    ).json()
    assert result["success"] and result["perfectCode"] == "x = 1"
    assert [call.kwargs["feature"] for call in mock.await_args_list] == [
        "generator",
        "generator",
        "analyzer",
    ]


def test_withhold_unverified_code(monkeypatch):
    mock = AsyncMock(
        side_effect=[
            reply({"perfectCode": "pass"}),
            reply({"defects": ["Missing function"]}),
        ]
        * 2
    )
    monkeypatch.setattr(orchestrator, "execute", mock)
    result = client.post(
        "/api/generate-perfect-code", json={"code": "def x(): pass", "language": "py"}
    ).json()
    assert not result["success"] and not result["perfectCode"]


@pytest.mark.asyncio
@pytest.mark.parametrize("status", [401, 429])
async def test_routing_and_cooldown(monkeypatch, status):
    manager = AIProviderManager()
    for provider in manager.providers.values():
        provider.key = "test-only"
    groq = manager.providers["groq"]
    samba = manager.providers["sambanova"]
    ok = httpx.Response(
        200, json={"choices": [{"finish_reason": "stop", "message": {"content": "{}"}}]}
    )
    groq._request = AsyncMock(return_value=ok)
    samba._request = AsyncMock(side_effect=[ok, httpx.Response(status)])
    payload = AIPayload(system_prompt="", user_prompt="", json_mode=True)
    assert (await manager.execute(payload, "analyzer")).provider == "groq"
    assert (await manager.execute(payload, "generator")).provider == "sambanova"
    for _ in range(2):
        assert (await manager.execute(payload, "generator")).provider == "groq"
    assert samba._request.await_count == 2


@pytest.mark.asyncio
async def test_truncation_rejected():
    model = AIProviderManager().providers["groq"]
    model.key = "test-only"
    model._request = AsyncMock(
        return_value=httpx.Response(
            200,
            json={
                "choices": [{"finish_reason": "length", "message": {"content": "{}"}}]
            },
        )
    )
    assert await model.generate(AIPayload(system_prompt="", user_prompt="")) is None


def test_merge_duplicate_syntax_diagnostic(monkeypatch):
    mock = AsyncMock(
        return_value=reply(
            {
                "score": 70,
                "issues": [
                    {
                        "line": 1,
                        "severity": "High",
                        "title": "Missing colon",
                        "detail": "Add a colon.",
                    },
                    {
                        "line": 1,
                        "severity": "Medium",
                        "title": "Wrong default",
                        "detail": "Use zero.",
                    },
                ],
            }
        )
    )
    monkeypatch.setattr(orchestrator, "execute", mock)
    result = client.post(
        "/api/review", json={"code": "def x(a=1)\n    return a", "language": "py"}
    ).json()
    assert len(result["issues"]) == 2
    assert "Add a colon." in result["issues"][0]["detail"]


@pytest.mark.asyncio
async def test_capacity_limit(monkeypatch):
    manager = AIProviderManager()
    provider = manager.providers["groq"]
    provider.key = "test-only"
    provider._request = AsyncMock()
    while not provider.slots.locked():
        await provider.slots.acquire()
    assert await provider.generate(AIPayload(system_prompt="", user_prompt="")) is None
    provider._request.assert_not_awaited()


def test_test_file_preserves_indentation(monkeypatch):
    mock = AsyncMock(
        return_value=reply(
            {"lines": ["def test_one():", "    assert 1 == 1"], "framework": "pytest"}
        )
    )
    monkeypatch.setattr(orchestrator, "execute", mock)
    res = client.post(
        "/api/generate-tests", json={"code": "print(1)", "language": "py"}
    )
    assert res.json()["tests"] == "def test_one():\n    assert 1 == 1"


def test_documentation_preserves_source(monkeypatch):
    mock = AsyncMock(
        return_value=reply(
            {"documentedCode": "changed", "readme": "Usage", "explanation": "summary"}
        )
    )
    monkeypatch.setattr(orchestrator, "execute", mock)
    res = client.post(
        "/api/generate-documentation", json={"code": "print(1)", "language": "py"}
    )
    assert res.json()["documentedCode"] == "print(1)"


@pytest.mark.parametrize("data", [None, {}, {"vulnerabilities": []}, {"riskScore": 0}])
def test_failed_security_check_never_reports_zero_risk(monkeypatch, data):
    monkeypatch.setattr(orchestrator, "execute", AsyncMock(return_value=reply(data)))
    response = client.post("/api/security-analysis", json={"code": "print(1)"})
    assert response.status_code == 503
    assert "riskScore" not in response.json()


def test_python_findings_survive_provider_failure(monkeypatch):
    monkeypatch.setattr(orchestrator, "execute", AsyncMock(return_value=reply(None)))
    code = "import math\nimport os\ndef show(students=[]):\n    print(status)"
    result = client.post("/api/review", json={"code": code, "language": "py"}).json()
    assert not result["aiReviewed"] and result["score"] is None
    assert {item["line"] for item in result["issues"]} == {1, 2, 3, 4}


@pytest.mark.parametrize("valid", [True, False])
def test_report_dimensions_are_optional(monkeypatch, valid):
    dimensions = dict.fromkeys(
        ["reliability", "maintainability", "readability", "performance", "testability"], 88
    )
    if not valid:
        dimensions["performance"] = 123
    ai = reply({"issues": [], "score": 89, "dimensions": dimensions})
    monkeypatch.setattr(orchestrator, "execute", AsyncMock(return_value=ai))
    report = client.post("/api/review", json={"code": "print(1)", "language": "py"}).json()
    assert report["aiReviewed"]
    assert report["dimensions"] == (dimensions if valid else None)
