import urllib.request
import json

endpoints = [
    ("http://localhost:8000/api/fix-bugs", {"code": "def foo()", "error": "SyntaxError", "language": "python"}),
    ("http://localhost:8000/api/generate-diagram", {"code": "def foo(): pass", "diagramType": "flowchart"}),
    ("http://localhost:8000/api/smart-refactor", {"code": "def foo(): pass", "goal": "clean code", "analysis": ""})
]

for url, payload in endpoints:
    print(f"\n--- Testing {url} ---")
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req) as response:
            print("OK:", response.read().decode("utf-8")[:100] + "...")
    except urllib.error.HTTPError as e:
        print(f"HTTPError: {e.code}")
        print(e.read().decode("utf-8"))
    except Exception as e:
        print(f"Error: {e}")
