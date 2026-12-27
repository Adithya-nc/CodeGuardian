"""Conservative syntax-only fallback. Never execute submitted code."""

import ast
import re
import subprocess

from ruff import find_ruff_bin

from app.services.checks import LIMIT, check


def _edit(lines: list[str], error: SyntaxError) -> bool:
    if not error.lineno or not 1 <= error.lineno <= len(lines):
        return False
    index = error.lineno - 1
    line = lines[index]
    if error.msg == "expected ':'" and error.offset:
        # CPython reports the newline or the start of a trailing comment.
        prefix = line[: error.offset - 1].rstrip()
        tail = line[len(prefix) :]
        if not prefix or (tail.strip() and not tail.lstrip().startswith("#")):
            return False
        lines[index] = prefix + ":" + tail
        return True

    if error.msg.startswith("expected an indented block after") and index:
        header = lines[index - 1]
        indent = line[: len(line) - len(line.lstrip())]
        if (
            not header.rstrip().endswith(":")
            or header[: len(header) - len(header.lstrip())] != indent
            or indent.strip(" ")
            or not line.strip()
            or line.rstrip().endswith(":")
        ):
            return False
        # Do not guess the scope of several consecutive statements.
        following = lines[index + 1] if index + 1 < len(lines) else ""
        if (
            following.strip()
            and following.startswith(indent)
            and not following.lstrip().startswith(("else:", "elif "))
        ):
            return False
        lines[index] = "    " + line
        return True

    if error.msg == "'[' was never closed":
        # Only a simple numeric list assignment. Avoid closing comprehensions,
        # multiline literals, indexing or strings at the wrong location.
        match = re.fullmatch(
            r"( *\w+\s*=\s*\[\s*-?\d+(?:\s*,\s*-?\d+)*)(\s*(?:#.*)?)", line
        )
        if match and (index + 1 == len(lines) or not lines[index + 1].strip()):
            lines[index] = match[1] + "]" + match[2]
            return True
    return False


def repair_syntax(source: str) -> str | None:
    lines = source.split("\n")
    candidate = source
    for attempt in range(9):
        try:
            ast.parse(candidate)
        except SyntaxError as error:
            if attempt == 8 or not _edit(lines, error):
                return None
            candidate = "\n".join(lines)
            if len(candidate.encode()) > LIMIT:
                return None
        except (ValueError, RecursionError, OverflowError):
            return None
        else:
            if candidate != source and not check(candidate, "python"):
                return candidate
            return None
    return None


def remove_unused_imports(candidate: str) -> str:
    """Apply only Ruff's safe F401 fixes to a proposed revision in memory."""
    result = subprocess.run(
        [
            find_ruff_bin(),
            "check",
            "--isolated",
            "--no-cache",
            "--fix-only",
            "--no-unsafe-fixes",
            "--select",
            "F401",
            "-",
        ],
        input=candidate.encode(),
        capture_output=True,
        check=False,
        timeout=5,
    )
    if result.returncode != 0:
        return candidate
    cleaned = result.stdout.decode()
    # An import-only program could otherwise become an empty file or just comments.
    if not any(
        line.strip() and not line.lstrip().startswith("#")
        for line in cleaned.splitlines()
    ):
        return candidate
    return cleaned
