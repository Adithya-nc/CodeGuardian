from fastapi import Request, HTTPException
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from app.core.logging import logger
import time

class AppException(Exception):
    def __init__(self, code: str, message: str, status_code: int = 400, details=None):
        self.code = code
        self.message = message
        self.status_code = status_code
        self.details = details

def get_meta(request: Request):
    start_time = getattr(request.state, "start_time", time.time())
    execution_time_ms = (time.time() - start_time) * 1000
    return {
        "execution_time_ms": round(execution_time_ms, 2),
        "trace_id": getattr(request.state, "trace_id", None)
    }

async def app_exception_handler(request: Request, exc: AppException):
    logger.error(f"AppException: {exc.code} - {exc.message}")
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "error": {"code": exc.code, "message": exc.message, "details": exc.details},
            "meta": get_meta(request)
        },
    )

async def validation_exception_handler(request: Request, exc: RequestValidationError):
    errors = exc.errors()
    logger.warning("Validation error on %s", request.url.path)
    return JSONResponse(
        status_code=422,
        content={
            "success": False,
            "error": {"code": "VALIDATION_ERROR", "message": "Invalid request parameters.", "details": [dict(loc=e["loc"], type=e["type"]) for e in errors]},
            "meta": get_meta(request)
        },
    )

async def http_exception_handler(request: Request, exc: HTTPException):
    logger.warning(f"HTTPException: {exc.status_code} - {exc.detail}")
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "error": {"code": f"HTTP_{exc.status_code}", "message": str(exc.detail), "details": None},
            "meta": get_meta(request)
        },
    )


async def global_exception_handler(request: Request, exc: Exception):
    logger.exception(f"Unhandled server error on {request.url}")
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "error": {"code": "INTERNAL_SERVER_ERROR", "message": "An unexpected error occurred.", "details": None},
            "meta": get_meta(request)
        },
    )
