from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect, UploadFile, File, Form
from app.schemas.schemas import *
from app.services.ai.orchestrator import orchestrator
from app.services.ai.types import AIPayload
from app.services.ai.prompts.templates import PromptBuilder
import asyncio
import json
import httpx
from app.services.validators import validate_code
from app.core.logging import logger

router = APIRouter()

import psutil

@router.get("/api/health")
async def health_check():
    return {"status": "ok", "version": "2.0.0", "model": "llama-3.3-70b-versatile"}

@router.get("/api/metrics")
async def get_metrics():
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
