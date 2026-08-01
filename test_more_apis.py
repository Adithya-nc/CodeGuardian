import urllib.request
import json

endpoints = [
    ("http://localhost:8000/api/scan-dependencies", {"manifest": "{}", "ecosystem": "npm"}),
    ("http://localhost:8000/api/generate-docs", {"code": "def foo(): pass", "docType": "all"}),
    ("http://localhost:8000/api/generate-tests-advanced", {"code": "def foo(): pass"}),
    ("http://localhost:8000/api/profile-performance", {"code": "def foo(): pass"}),
    ("http://localhost:8000/api/detect-duplicates", {"code": "def foo(): pass"}),
    ("http://localhost:8000/api/generate-cicd", {"stack": "nodejs", "platform": "github-actions"})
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
