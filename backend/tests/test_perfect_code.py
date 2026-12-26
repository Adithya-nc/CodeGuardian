import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.services.ai.types import AIResponse

client = TestClient(app)

def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"

def test_generate_perfect_code_empty(monkeypatch):
    from app.services.ai.orchestrator import orchestrator
    async def mock_execute(*args, **kwargs):
        return AIResponse(content='{"perfectCode": ""}', provider="mock", model="mock", execution_time_ms=0, success=True)
    monkeypatch.setattr(orchestrator, "execute", mock_execute)

    response = client.post("/api/generate-perfect-code", json={"code": "", "language": "auto"})
    data = response.json()
    assert data["success"] is False

def test_generate_perfect_code_invalid_json_fallback(monkeypatch):
    from app.services.ai.orchestrator import orchestrator
    async def mock_execute(*args, **kwargs):
        return AIResponse(content='I am not JSON', provider="mock", model="mock", execution_time_ms=0, success=True)
    monkeypatch.setattr(orchestrator, "execute", mock_execute)
    
    response = client.post("/api/generate-perfect-code", json={"code": "def foo(): pass", "language": "auto"})
    data = response.json()
    assert data["success"] is False

def test_generate_perfect_code_identical_code(monkeypatch):
    from app.services.ai.orchestrator import orchestrator
    async def mock_execute(*args, **kwargs):
        if kwargs.get("feature") == "analyzer":
            return AIResponse(content='{"defects":[]}', provider="mock", model="mock", execution_time_ms=0, success=True)
        return AIResponse(content='{"perfectCode": "def foo(): pass", "language": "python"}', provider="mock", model="mock", execution_time_ms=0, success=True)
    monkeypatch.setattr(orchestrator, "execute", mock_execute)
    
    response = client.post("/api/generate-perfect-code", json={"code": "def foo(): pass", "language": "auto"})
    data = response.json()
    assert data["perfectCode"] == "def foo(): pass"

def test_generate_perfect_code_missing_fields(monkeypatch):
    from app.services.ai.orchestrator import orchestrator
    async def mock_execute(*args, **kwargs):
        if kwargs.get("feature") == "analyzer":
            return AIResponse(content='{"defects":[]}', provider="mock", model="mock", execution_time_ms=0, success=True)
        return AIResponse(content='{"success": true, "perfectCode": "def foo(): pass"}', provider="mock", model="mock", execution_time_ms=0, success=True)
    monkeypatch.setattr(orchestrator, "execute", mock_execute)
    
    response = client.post("/api/generate-perfect-code", json={"code": "def foo(): pass", "language": "auto"})
    data = response.json()
    assert data["perfectCode"] == "def foo(): pass"

def test_generate_perfect_code_timeout_error(monkeypatch):
    from app.services.ai.orchestrator import orchestrator
    async def mock_execute(*args, **kwargs):
        return AIResponse(content="", provider="mock", model="mock", execution_time_ms=0, success=False, error="API connection timed out")
    monkeypatch.setattr(orchestrator, "execute", mock_execute)
    
    response = client.post("/api/generate-perfect-code", json={"code": "def foo(): pass", "language": "auto"})
    data = response.json()
    assert data["success"] is False
