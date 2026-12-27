import json
from unittest.mock import AsyncMock

from fastapi.testclient import TestClient

from app.main import app
from app.services.ai.orchestrator import orchestrator
from app.services.ai.types import AIResponse
from app.services.python_review import python_risks

client = TestClient(app)

SOURCE = """import math
import os

class Records:
    def __init__(self, rows=[]):
        self.rows = rows

    def average(self, scores):
        return sum(scores) / len(scores)

    def lookup(self, key):
        for k in range(len(self.rows) + 1):
            if self.rows[k] == key:
                return k

    def remove(self):
        for row in self.rows:
            if not row:
                self.rows.remove(row)

    def best(self):
        return max(self.rows, key=sum)

    def percentage(self, scores):
        total = sum(scores)
        return total / 500 * 100

records = Records()
records.rows.append([20, 80, 60])
records.rows.append(["90", 80, 60])
print(status)
"""


def simulate(monkeypatch, report=None):
    response = AIResponse(
        success=report is not None,
        provider="mock",
        model="mock",
        execution_time_ms=0,
        content=json.dumps(report),
        error=None if report else "Model unavailable.",
    )
    mock = AsyncMock(return_value=response)
    monkeypatch.setattr(orchestrator, "execute", mock)
    return mock


def test_upload_with_no_ai(monkeypatch):
    simulate(monkeypatch)
    result = client.post(
        "/api/analyze-file", files={"file": ("records.py", SOURCE)}
    ).json()["quality"]
    assert not result["aiReviewed"] and result["score"] is None
    assert result["aiWarning"] == "Model unavailable."
    assert sorted(i["line"] for i in result["issues"]) == [
        1,
        2,
        5,
        9,
        12,
        19,
        22,
        26,
        30,
        31,
    ]


def test_no_duplicate_runtime_findings(monkeypatch):
    mock = simulate(
        monkeypatch,
        {
            "score": 45,
            "issues": [
                {
                    "line": 31,
                    "title": "Undefined variable",
                    "detail": "Assign status before printing.",
                    "severity": "High",
                },
                {
                    "line": 9,
                    "title": "Division by zero",
                    "detail": "Provide a default.",
                    "severity": "High",
                },
            ],
        },
    )
    result = client.post("/api/review", json={"code": SOURCE, "language": "py"}).json()
    assert result["aiReviewed"] and result["aiWarning"] is None
    assert len(result["issues"]) == 10
    assert "division by zero" in mock.call_args.args[0].user_prompt


def test_ignore_guarded_or_unrelated_operations():
    assert not python_risks("""
def mean(xs):
    if not xs:
        return None
    return sum(xs) / len(xs)

def largest(items):
    return max(items, default=None)

def guarded(items):
    if items:
        return min(items)

def lookup(rows, other):
    for k in range(len(rows) + 1):
        if k < len(rows) and rows[k]:
            return rows[k]
    for k in range(len(rows) + 1):
        print(other[k])
    for k in range(len(rows) + 1):
        print(rows[k - 1])

def fraction(xs, ys):
    return sum(xs) / len(ys)

print(["1", 2])
""")
    assert not python_risks("if")


def test_unique_evidence_aligns_finding_before_merge(monkeypatch):
    simulate(
        monkeypatch,
        {
            "score": 50,
            "issues": [
                {
                    "line": 2,
                    "title": "Undefined variable",
                    "detail": "Assign status.",
                    "severity": "High",
                    "evidence": "print(status)",
                }
            ],
        },
    )
    result = client.post("/api/review", json={"code": SOURCE, "language": "py"}).json()
    assert len(result["issues"]) == 10
    duplicate = next(i for i in result["issues"] if i["line"] == 31)
    assert "Assign status." in duplicate["detail"]
    assert "evidence" not in duplicate


def test_merge_mixed_types_without_hiding_out_of_range_values(monkeypatch):
    source = 'values = []\nvalues.append([50, 100])\nvalues.append(["95", 110])'
    simulate(
        monkeypatch,
        {
            "score": 70,
            "issues": [
                {
                    "line": 3,
                    "severity": "High",
                    "title": "Mixed type marks",
                    "detail": "Adding a number and a string raises TypeError.",
                },
                {
                    "line": 3,
                    "severity": "Low",
                    "title": "Mixed-type list",
                    "detail": "Adding a number and a string raises TypeError.",
                },
                {
                    "line": 3,
                    "severity": "Medium",
                    "title": "Numeric value out of range",
                    "detail": "110 exceeds the maximum.",
                },
            ],
        },
    )
    report = client.post("/api/review", json={"language": "py", "code": source}).json()
    assert [(i["title"], i["severity"]) for i in report["issues"]] == [
        ("Numeric string mixed with numbers", "High"),
        ("Numeric value out of range", "Medium"),
    ]
    assert report["issues"][0]["detail"].count("raises TypeError") == 1
    assert "Other calls supply numbers" in report["issues"][0]["detail"]
