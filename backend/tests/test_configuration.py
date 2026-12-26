import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.core.config import Settings, settings
from app.main import app


@pytest.mark.parametrize("secret", ["CHANGE_THIS_SECRET_KEY", "  "])
def test_production_requires_secret(secret):
    with pytest.raises(ValidationError, match="SECRET_KEY"):
        Settings(_env_file=None, ENVIRONMENT="Production", SECRET_KEY=secret)


def test_ai_readiness(monkeypatch):
    for key in ("GROQ_API_KEY", "SAMBANOVA_API_KEY"):
        monkeypatch.setattr(settings, key, " ")
    with TestClient(app) as client:
        assert client.get("/api/health").status_code == 200
        assert client.get("/api/ready").status_code == 503
        monkeypatch.setattr(settings, "SAMBANOVA_API_KEY", "test-only-value")
        response = client.get("/api/ready")
        assert response.status_code == 200
        assert response.json() == {"ai_configured": True}


def test_rate_limit_lifecycle(monkeypatch):
    from unittest.mock import AsyncMock
    from app.core.cache import cache

    redis = AsyncMock()
    redis.incr.return_value = 101
    monkeypatch.setattr("redis.asyncio.from_url", lambda *args, **kwargs: redis)
    with TestClient(app) as client:
        assert client.get("/api/health").status_code == 429
    redis.ping.assert_awaited_once()
    redis.aclose.assert_awaited_once()
    assert cache.redis is None
