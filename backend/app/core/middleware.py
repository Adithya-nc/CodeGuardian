import time
import uuid
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from fastapi.responses import JSONResponse
from app.core.logging import logger
from app.core.cache import cache

class EnterpriseMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        # Inject trace_id and start_time for telemetry and standardized error responses
        trace_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        request.state.trace_id = trace_id
        request.state.start_time = time.time()
        
        
        # Add basic logging of the incoming request
        logger.info(f"[{trace_id}] {request.method} {request.url.path} started")

        # Basic Rate Limiting (100 req / minute per IP)
        if cache.redis and request.url.path.startswith("/api/"):
            client_ip = request.client.host if request.client else "unknown"
            rate_key = f"rate_limit:{client_ip}"
            try:
                requests = await cache.redis.incr(rate_key)
                if requests == 1:
                    await cache.redis.expire(rate_key, 60)
                if requests > 100:
                    logger.warning(f"[{trace_id}] Rate limit exceeded for IP {client_ip}")
                    return JSONResponse(status_code=429, content={"detail": "Too many requests"})
            except Exception:
                pass # Fail open if redis is down
        
        try:
            response = await call_next(request)
            
            # Compute execution time
            process_time = (time.time() - request.state.start_time) * 1000
            
            # Inject enterprise headers
            response.headers["X-Request-ID"] = trace_id
            response.headers["X-Process-Time-Ms"] = str(round(process_time, 2))
            
            # Security Headers
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
            response.headers["X-Content-Type-Options"] = "nosniff"
            response.headers["X-Frame-Options"] = "DENY"
            response.headers["X-XSS-Protection"] = "1; mode=block"

            # Don't apply strict CSP to FastAPI docs
            if request.url.path not in ("/docs", "/redoc", "/openapi.json"):
                response.headers["Content-Security-Policy"] = (
                    "default-src 'self'; frame-ancestors 'none';"
                )
                logger.info(f"[{trace_id}] {request.method} {request.url.path} completed in {process_time:.2f}ms with status {response.status_code}")
            return response
            
        except Exception as e:
            process_time = (time.time() - request.state.start_time) * 1000
            logger.error(f"[{trace_id}] {request.method} {request.url.path} FAILED in {process_time:.2f}ms. Error: {str(e)}")
            raise e
