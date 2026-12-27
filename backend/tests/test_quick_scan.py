"""Local workspace actions must work without any provider calls."""

import json
from unittest.mock import AsyncMock

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services.ai.orchestrator import orchestrator
from app.services.ai.types import AIResponse

client = TestClient(app)


@pytest.fixture(autouse=True)
def no_provider(monkeypatch):
    blocked = AsyncMock(side_effect=AssertionError("Unexpected AI call"))
    monkeypatch.setattr(orchestrator, "execute", blocked)
    yield
    blocked.assert_not_called()


def post(action, code, language="py", **options):
    response = client.post(
        f"/api/{action}", json={"code": code, "language": language, **options}
    )
    assert response.status_code == 200, response.text
    return response.json()


@pytest.mark.parametrize(
    "language,source,has_findings",
    [
        ("json", '{"valid":true}', False),
        ("js", "const x = ;", True),
        ("py", "print(1)", False),
        ("python", "def mean(xs):\n    return sum(xs)/len(xs)", True),
    ],
)
def test_scan(language, source, has_findings):
    report = post("quick-scan", source, language)
    assert bool(report["issues"]) == has_findings
    assert report["localOnly"] and not report["aiReviewed"]
    assert report["score"] is None and report["dimensions"] is None
    assert not report["cleanupAvailable"]


@pytest.mark.parametrize("action", ["quick-scan", "local-cleanup"])
@pytest.mark.parametrize("source,status", [(" ", 422), ("\0", 422), ("é" * 16385, 413)])
def test_limits(action, source, status):
    assert (
        client.post(
            f"/api/{action}", json={"code": source, "language": "py"}
        ).status_code
        == status
    )


def test_cleanup_preserves_remaining_issues_and_updates_lines():
    source = "```python\nimport os\nprint(missing)\n```"
    report = post("quick-scan", source, "auto")
    assert report["cleanupAvailable"]
    assert [i["line"] for i in report["issues"]] == [2, 1]
    preview = post("local-cleanup", source, "auto")
    assert preview["language"] == "python"
    assert preview["stage"] == "cleanup" and preview["success"]
    assert preview["perfectCode"].strip() == "print(missing)"
    after = post("quick-scan", preview["perfectCode"])["issues"]
    assert len(after) == 1 and after[0]["line"] == 1
    assert preview["localChecks"] == {"before": 2, "after": after}


def test_preview_syntax():
    source = "def f()\n    return 1\n"
    assert post("quick-scan", source)["cleanupAvailable"]
    preview = post("local-cleanup", source)
    assert preview["perfectCode"] == "def f():\n    return 1\n"
    assert preview["localChecks"] == {"before": 1, "after": []}


@pytest.mark.parametrize(
    "language,source",
    [
        ("py", "print(1)"),
        ("py", "import os"),
        ("py", "import os  # noqa: F401\nprint(1)"),
        ("py", "print("),
        ("js", "const x = ;"),
    ],
)
def test_unavailable_edits(language, source):
    assert not post("quick-scan", source, language)["cleanupAvailable"]
    preview = post("local-cleanup", source, language)
    assert not preview["success"] and not preview["perfectCode"]
    assert preview["localChecks"] is None


def test_never_apply_excluded_fixes():
    result = post("local-cleanup", "import os\nprint(1)", excluded_fixes=["F401"])
    assert not result["success"]


def test_reject_new_findings(monkeypatch):
    monkeypatch.setattr(
        "app.services.review.remove_unused_imports", lambda _: "print(missing)"
    )
    assert not post("local-cleanup", "import os\nimport math\nprint(1)")["success"]


def test_ai_result_counts_include_advisories_without_extra_provider_calls(monkeypatch):
    candidate = "def mean(xs):\n    return sum(xs)/len(xs)"
    ai = AsyncMock(
        return_value=AIResponse(
            provider="test",
            model="test",
            success=True,
            execution_time_ms=0,
            content=json.dumps({"perfectCode": candidate, "defects": []}),
        )
    )
    monkeypatch.setattr(orchestrator, "execute", ai)
    result = post("generate-perfect-code", "import os\n" + candidate)
    assert result["stage"] == "reviewed"
    assert result["localChecks"]["before"] == 2
    assert result["localChecks"]["after"] == post("quick-scan", candidate)["issues"]
    assert len(result["localChecks"]["after"]) == 1
    assert ai.await_count == 2
