"""Parse untrusted text without importing, evaluating or running it."""

import json
import subprocess
from importlib import import_module
from typing import Literal

from pydantic import BaseModel, Field
from ruff import find_ruff_bin
from tree_sitter import Language, Parser

from app.services.validators import detect_language

EXTENSIONS = {
    "py": "python",
    "js": "javascript",
    "jsx": "javascript",
    "ts": "typescript",
    "tsx": "tsx",
    "java": "java",
    "go": "go",
    "rs": "rust",
    "c": "c",
    "cpp": "cpp",
    "json": "json",
}
LIMIT = 32768


class Finding(BaseModel):
    title: str = Field(min_length=1)
    detail: str = Field(min_length=1)
    severity: Literal["High", "Medium", "Low"]
    line: int = Field(ge=1)


def language_of(code, language):
    lang = (language or "auto").lower()
    if lang == "auto":
        lang = detect_language(code)
    return EXTENSIONS.get(lang, lang)


def check(code: str, lang: str) -> list[Finding]:
    if lang == "python":
        run = subprocess.run(
            [
                find_ruff_bin(),
                "check",
                "--isolated",
                "--no-cache",
                "--ignore-noqa",
                "--preview",
                "--config",
                "lint.explicit-preview-rules=true",
                "--select",
                "E9,F,B006,B012,B023,B909",
                "--output-format",
                "json",
                "-",
            ],
            input=code.encode(),
            check=False,
            capture_output=True,
            timeout=5,
        )
        if run.returncode not in (0, 1):
            raise RuntimeError("Python parser failed")
        issues = []
        for row in json.loads(run.stdout):
            rule = row.get("code") or row.get("name") or "invalid-syntax"
            severity = "Low" if rule in ("F401", "F841") else "Medium"
            if rule in (
                "invalid-syntax",
                "F821",
                "F823",
                "F706",
                "F701",
                "F702",
                "F707",
            ):
                severity = "High"
            issues.append(
                Finding(
                    line=row["location"]["row"],
                    title=row["message"],
                    severity=severity,
                    detail=f"Ruff {rule} · Column {row['location']['column']}"
                    + (
                        " · Modifying the collection during iteration can skip items. Iterate over a copy or build a filtered collection."
                        if rule == "B909"
                        else ""
                    ),
                )
            )
        return issues
    if lang == "json":

        def invalid_number(value):
            raise json.JSONDecodeError("Invalid JSON number", code, code.index(value))

        try:
            json.loads(code, parse_constant=invalid_number)
        except RecursionError:
            return [
                Finding(
                    line=1,
                    title="JSON too deeply nested",
                    severity="High",
                    detail="Reduce nesting.",
                )
            ]
        except json.JSONDecodeError as e:
            return [
                Finding(
                    line=e.lineno,
                    title=e.msg,
                    severity="High",
                    detail=f"JSON · Column {e.colno}",
                )
            ]
        return []

    module = import_module("tree_sitter_" + ("typescript" if lang == "tsx" else lang))
    grammar = getattr(
        module, "language_" + lang if lang in ("typescript", "tsx") else "language"
    )
    tree = Parser(Language(grammar())).parse(code.encode())
    pending = [tree.root_node]
    issues = []
    while pending:
        node = pending.pop()
        if node.is_missing or node.is_error:
            title = f"Missing {node.type}" if node.is_missing else "Unexpected syntax"
            issues.append(
                Finding(
                    line=node.start_point.row + 1,
                    severity="High",
                    title=title,
                    detail=f"Check the expression near column {node.start_point.column + 1}.",
                )
            )
        elif node.has_error:
            pending.extend(reversed(node.children))
    return issues
