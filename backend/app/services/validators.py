import ast
import json
import subprocess
import tempfile
import os
import re

def detect_language(code: str) -> str:
    """Auto-detects the programming language based on heuristics."""
    if not code or not code.strip():
        return "plaintext"

    # Python heuristics
    if re.search(r"^\s*(?:async )?def\s+\w+\s*\(|^\s*(?:print\(|from \w+ import )", code, re.M):
        return "python"
    if re.search(r'\bdef \w+\(.*\):', code) or re.search(r'^\s*import \w+', code, re.MULTILINE) and not re.search(r';', code) or re.search(r'^\s*if __name__ == [\'"]__main__[\'"]:', code, re.MULTILINE):
        return "python"
    
    # JS/TS heuristics
    if re.search(r'\binterface \w+', code) or re.search(r'\btype \w+\s*=', code):
        return "typescript"
        
    if re.search(r'\bconst \w+', code) or re.search(r'\blet \w+', code) or re.search(r'=>', code) or re.search(r'console\.log', code):
        if re.search(r':\s*[A-Z][a-zA-Z0-9_]*', code) or re.search(r':\s*(number|string|boolean|any)', code):
            return "typescript"
        return "javascript"
    
    # HTML/XML
    if re.search(r'<\/?[a-z][\s\S]*>', code, re.IGNORECASE):
        return "html"
    
    # JSON
    if code.strip().startswith('{') and code.strip().endswith('}'):
        try:
            json.loads(code)
            return "json"
        except:
            pass

    # Fallbacks
    if re.search(r'\bpublic class \w+', code):
        return "java"
    if re.search(r'\bfunc \w+\(.*\)', code) and 'package ' in code:
        return "go"
    if re.search(r'\bfn \w+\(.*\)', code):
        return "rust"
    if re.search(r'<\?php', code):
        return "php"

    return "javascript" # Default fallback


def validate_python(code: str) -> list:
    """Validates Python syntax using ast.parse and compile."""
    errors = []
    try:
        # First check with compile which catches some Indentation errors better
        compile(code, "<string>", "exec")
        # Then parse into AST to ensure full structural integrity
        ast.parse(code)
    except SyntaxError as e:
        errors.append(f"SyntaxError at line {e.lineno}, col {e.offset}: {e.msg}")
    except IndentationError as e:
        errors.append(f"IndentationError at line {e.lineno}: {e.msg}")
    except Exception as e:
        errors.append(f"Parse error: {str(e)}")
        
    # Check for unmatched brackets manually as a fallback just in case
    brackets = {'(': ')', '[': ']', '{': '}'}
    stack = []
    # Avoid parsing strings and comments for brackets to be safe, but a simple check is ok if AST fails
    # Since AST handles syntax correctly, manual check is a backup for partial blocks
    
    return errors


def validate_javascript(code: str, is_ts: bool = False) -> list:
    """Validates JS/TS using heuristics and node (if applicable)."""
    errors = []
    
    # Heuristic 1: Bracket matching (simplified)
    brackets = {'(': ')', '[': ']', '{': '}'}
    stack = []
    in_string = False
    string_char = ''
    for char in code:
        if char in ["'", '"', '`']:
            if not in_string:
                in_string = True
                string_char = char
            elif string_char == char:
                in_string = False
            continue
            
        if not in_string:
            if char in brackets:
                stack.append(char)
            elif char in brackets.values():
                if not stack:
                    errors.append(f"Unmatched closing bracket '{char}'")
                else:
                    top = stack.pop()
                    if brackets[top] != char:
                        errors.append(f"Mismatched bracket, expected '{brackets[top]}' but got '{char}'")
    if stack:
        errors.append(f"Unclosed brackets remaining: {', '.join(stack)}")
        
    # If not TS, try node -c
    if not is_ts:
        with tempfile.NamedTemporaryFile(suffix=".js", delete=False, mode="w", encoding="utf-8") as f:
            f.write(code)
            temp_path = f.name
        try:
            result = subprocess.run(["node", "-c", temp_path], capture_output=True, text=True, timeout=5)
            if result.returncode != 0:
                err_output = result.stderr.strip()
                first_line = err_output.split('\n')[0]
                if "SyntaxError" in first_line:
                    errors.append(f"SyntaxError: {first_line}")
        except Exception:
            pass
        finally:
            if os.path.exists(temp_path):
                os.remove(temp_path)
                
    return errors


def validate_json_code(code: str) -> list:
    errors = []
    try:
        json.loads(code)
    except json.JSONDecodeError as e:
        errors.append(f"JSONDecodeError at line {e.lineno}, col {e.colno}: {e.msg}")
    return errors


def validate_code(code: str, language: str) -> dict:
    """
    Validates code against the appropriate language parser.
    Returns: {"valid": bool, "errors": list[str]}
    """
    if not code or not code.strip():
        return {"valid": False, "errors": ["Code is empty"], "language": "auto"}

    lang = language.lower() if language and language != "auto" else detect_language(code)
    errors = []
    
    if lang in ["python", "py"]:
        errors = validate_python(code)
    elif lang in ["javascript", "js", "jsx"]:
        errors = validate_javascript(code, is_ts=False)
    elif lang in ["typescript", "ts", "tsx"]:
        errors = validate_javascript(code, is_ts=True)
    elif lang == "json":
        errors = validate_json_code(code)
        
    return {
        "valid": len(errors) == 0,
        "errors": list(set(errors)), # dedup
        "language": lang
    }
