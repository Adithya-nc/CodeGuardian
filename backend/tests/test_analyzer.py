import pytest
from app.services.validators import detect_language, validate_code, validate_python, validate_javascript

def test_detect_language_python():
    assert detect_language("def hello():\n    print('world')") == "python"
    assert detect_language("import os\n") == "python"

def test_detect_language_javascript():
    assert detect_language("const x = 10;") == "javascript"
    assert detect_language("console.log('hello')") == "javascript"

def test_detect_language_typescript():
    assert detect_language("const x: number = 10;") == "typescript"
    assert detect_language("interface User {}") == "typescript"

def test_detect_language_java():
    assert detect_language("public class Main {}") == "java"

def test_detect_language_go():
    assert detect_language("package main\nfunc main() {}") == "go"

def test_detect_language_rust():
    assert detect_language("fn main() {}") == "rust"

def test_detect_language_php():
    assert detect_language("<?php echo 'hello'; ?>") == "php"

def test_detect_language_html():
    assert detect_language("<div>hello</div>") == "html"

def test_detect_language_json():
    assert detect_language('{"key": "value"}') == "json"

def test_detect_language_empty():
    assert detect_language("") == "plaintext"
    assert detect_language("   ") == "plaintext"

def test_validate_python_valid():
    errors = validate_python("def foo():\n    pass")
    assert len(errors) == 0

def test_validate_python_syntax_error():
    errors = validate_python("def foo()\n    pass")
    assert len(errors) > 0
    assert "SyntaxError" in errors[0]

def test_validate_python_indentation_error():
    errors = validate_python("def foo():\npass")
    assert len(errors) > 0

def test_validate_python_unmatched_brackets():
    errors = validate_python("def foo():\n    a = (1, 2")
    assert len(errors) > 0

def test_validate_javascript_valid():
    errors = validate_javascript("const x = 1;", is_ts=False)
    assert len(errors) == 0

def test_validate_javascript_unmatched_brackets():
    errors = validate_javascript("const x = {a: 1;", is_ts=False)
    assert len(errors) > 0

def test_validate_code_empty():
    result = validate_code("", "auto")
    assert result["valid"] is False
    assert "empty" in result["errors"][0].lower()

@pytest.mark.parametrize("code, lang", [
    ("print('hello')", "python"),
    ("console.log('hello');", "javascript"),
    ("let x: int = 5;", "typescript"),
    ("{\"a\": 1}", "json"),
])
def test_validate_code_valid_cases(code, lang):
    result = validate_code(code, lang)
    assert result["valid"] is True

@pytest.mark.parametrize("code, lang", [
    ("print('hello'", "python"),
    ("const x = {;", "javascript"),
    ("{a: 1,}", "json"), # Invalid JSON
])
def test_validate_code_invalid_cases(code, lang):
    result = validate_code(code, lang)
    assert result["valid"] is False
