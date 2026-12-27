import json
from unittest.mock import AsyncMock

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services.ai.orchestrator import orchestrator
from app.services.ai.types import AIResponse
from app.services.checks import unwrap_snippet

client = TestClient(app)
FENCE = "```"
SOURCE = "import os\n\ndef show():\n    print(status)\n"


def responses(monkeypatch, *items):
    mock = AsyncMock(
        side_effect=[
            AIResponse(
                provider="mock",
                model="mock",
                execution_time_ms=0,
                content=json.dumps(item),
                success=item is not None,
            )
            for item in items
        ]
    )
    monkeypatch.setattr(orchestrator, "execute", mock)
    return mock


@pytest.mark.parametrize("closing", ["", "\n```", "\n```\n\n"])
def test_review_and_upload_use_code_line_numbers(monkeypatch, closing):
    mock = responses(monkeypatch, None, None)
    code = f"{FENCE}python\n{SOURCE}{closing}"
    review = client.post("/api/review", json={"code": code, "language": "py"}).json()
    upload = client.post(
        "/api/analyze-file", files={"file": ("sample.py", code)}
    ).json()
    assert upload["linesOfCode"] == len(SOURCE.splitlines())
    assert upload["quality"] == review
    assert [(i["line"], i["severity"]) for i in review["issues"]] == [
        (4, "High"),
        (1, "Low"),
    ]
    for call in mock.await_args_list:
        assert json.loads(call.args[0].user_prompt)["source"] == SOURCE


@pytest.mark.parametrize(
    "code",
    [
        'text = "```python"',
        '"""Example\n```python\nprint(1)\n```\n"""',
        "```javascript\nlet x = 1\n```",
        "```python\na = 1\n```\nMore text",
        "```python\na = 1\n```\n```python\nb = 2\n```",
        "```\nx = 1",
    ],
)
def test_preserve_unrelated_text_or_multiple_blocks(code):
    assert unwrap_snippet(code, "py") == (code, "py")


def test_preserve_crlf_and_indentation():
    assert unwrap_snippet(
        "\r\n```Py\r\nif True:\r\n    print(1)\r\n```\r\n", "auto"
    ) == ("if True:\r\n    print(1)", "python")


def test_revision_checked_after_cleanup(monkeypatch):
    cleaned = "import math\nprint(math.pi)"
    proposed = f"```python\nimport os\n{cleaned}\n```"
    mock = responses(monkeypatch, {"perfectCode": proposed}, {"defects": []})
    original = "import os\nimport math\nprint(math.pi)"
    result = client.post(
        "/api/generate-perfect-code", json={"code": "```python\n" + original}
    ).json()
    assert result["success"] and result["stage"] == "reviewed"
    assert result["perfectCode"] == cleaned
    assert mock.await_count == 2
    generation, verification = [
        json.loads(c.args[0].user_prompt) for c in mock.await_args_list
    ]
    assert generation["source"] == verification["original"] == original
    assert verification["proposed"] == cleaned
    assert "Ruff removed" in result["explanation"]


@pytest.mark.parametrize(
    "bad",
    [
        "import os\nprint(missing)",
        "import os\n# nothing else",
        "```python\nprint(1)",
        "import os  # noqa: F401\nprint(1)",
    ],
)
def test_never_bypass_remaining_defects(monkeypatch, bad):
    responses(monkeypatch, *[{"perfectCode": bad}] * 2)
    result = client.post(
        "/api/generate-perfect-code", json={"code": SOURCE, "language": "py"}
    ).json()
    assert not result["success"] and not result["perfectCode"]


def test_cleaned_candidate_still_needs_verification(monkeypatch):
    responses(monkeypatch, {"perfectCode": "import os\nprint(1)"}, None)
    result = client.post(
        "/api/generate-perfect-code", json={"code": SOURCE, "language": "py"}
    ).json()
    assert not result["success"] and not result["perfectCode"]
