import psutil
from fastapi import APIRouter
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.services.ai.orchestrator import orchestrator

router = APIRouter()


@router.get("/api/health")
async def health_check():
    return {"status": "ok", "version": settings.VERSION, "model": orchestrator.providers["groq"].model}


@router.get("/api/ready", responses={503: {"description": "No AI key configured"}})
async def ai_readiness():
    """Check local AI configuration without contacting providers."""
    keys = (settings.GROQ_API_KEY, settings.SAMBANOVA_API_KEY)
    configured = any(key.strip() for key in keys)
    return JSONResponse(
        status_code=200 if configured else 503,
        content={"ai_configured": configured},
    )


@router.get("/api/metrics")
def get_metrics():
    """Enterprise observability endpoint."""
    return {
        "cpu_percent": psutil.cpu_percent(interval=0.1),
        "memory": {
            "total": psutil.virtual_memory().total,
            "available": psutil.virtual_memory().available,
            "percent": psutil.virtual_memory().percent
        },
        "disk": {
            "total": psutil.disk_usage('/').total,
            "percent": psutil.disk_usage('/').percent
        },
        "status": "healthy"
    }
