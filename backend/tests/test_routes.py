"""Check routing and HTTP contracts without spending provider quota."""

import json
from unittest.mock import AsyncMock

import httpx
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services.ai.orchestrator import orchestrator
from app.services.ai.types import AIResponse

client = TestClient(app)


@pytest.mark.parametrize(
    ("path", "feature"),
    [
        (path, feature)
        for feature, paths in {
            "analyzer": (
                "scan-dependencies review analyze-code-quality analyze-complexity "
                "security-analysis analyze score-quality profile-performance "
                "analyze-github detect-duplicates v2/analyze"
            ),
            "generator": (
                "generate-diagram generate-tests-advanced generate-code-explanations "
                "generate-documentation generate-perfect-code generate-tests generate-walkthrough "
                "refactor-code generate-project fix-bugs generate-docs smart-refactor "
                "generate-cicd apply-issue-fix"
            ),
            "assistant": "code-chat",
        }.items()
        for path in paths.split()
    ],
)
def test_route(monkeypatch, path, feature):
    output = {
        "issues": [],
        "score": 90,
        "vulnerabilities": [],
        "riskScore": 0,
        "lines": ["def test_add():", "    assert 1 + 1 == 2"],
        "framework": "pytest",
        "explanation": "summary",
        "readme": "Usage",
        "documentedCode": "print(1)",
        "perfectCode": "print(1)",
        "defects": [],
        "complexity": "O(1)",
    }
    ai = AsyncMock(
        return_value=AIResponse(
            provider="test",
            model="test",
            content=json.dumps(output),
            success=True,
            execution_time_ms=0,
        )
    )
    monkeypatch.setattr(orchestrator, "execute", ai)
    monkeypatch.setattr(
        httpx.AsyncClient,
        "get",
        AsyncMock(return_value=httpx.Response(200, json={"tree": []})),
    )
    body = {
        "code": "print(1)",
        "language": "python",
        "question": "What is printed?",
        "repoUrl": "https://github.com/sample/project",
        "manifest": "{}",
        "analysis": "notes",
        "description": "Test",
        "stack": "python",
        "error": "typo",
        "issueId": "1",
        "suggestedFix": "Use print",
        "snippet": "print(1)",
        "line": 1,
    }
    res = client.post("/api/" + path, json=body)
    assert res.status_code == 200, res.text
    assert ai.await_args_list[0].kwargs["feature"] == feature
    assert res.json().get("success", True)
