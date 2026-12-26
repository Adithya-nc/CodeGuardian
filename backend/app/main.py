from contextlib import asynccontextmanager
from app.core.cache import cache
from fastapi import FastAPI
from app.core.config import settings
from app.core.security import setup_cors
from app.core.exceptions import app_exception_handler, validation_exception_handler, global_exception_handler, http_exception_handler, AppException
from fastapi.exceptions import RequestValidationError
from fastapi import HTTPException
from app.api.routes.endpoints import router as api_router
from app.api.routes.analyzer import router as analyzer_router
from app.api.routes.generator import router as generator_router
from app.api.routes.chat import router as chat_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    await cache.connect()
    try:
        yield
    finally:
        await cache.close()


def create_app() -> FastAPI:
    """Application factory for CodeGuardian backend."""
    
    app = FastAPI(
        lifespan=lifespan,
        title=settings.PROJECT_NAME,
        version=settings.VERSION,
        description="""
# Enterprise-grade AI Developer Platform Backend
Welcome to the CodeGuardian API documentation. 
Provides endpoints for Code Analysis, Intelligent Code Generation, Security Scanning, and Code Chat.
""",
        terms_of_service="http://example.com/terms/",
        contact={
            "name": "CodeGuardian Support",
            "url": "http://example.com/contact",
            "email": "support@example.com",
        },
        license_info={
            "name": "Apache 2.0",
            "url": "https://www.apache.org/licenses/LICENSE-2.0.html",
        },
    )

    # Setup CORS
    setup_cors(app)

    # Setup Middleware
    from app.core.middleware import EnterpriseMiddleware
    app.add_middleware(EnterpriseMiddleware)

    # Setup global exception handlers
    app.add_exception_handler(AppException, app_exception_handler)
    app.add_exception_handler(RequestValidationError, validation_exception_handler)
    app.add_exception_handler(HTTPException, http_exception_handler)
    app.add_exception_handler(Exception, global_exception_handler)

    # Include API routers
    from app.api.routes.tools import router as tools_router
    from app.api.routes.jobs import router as jobs_router
    
    app.include_router(api_router, tags=["Health & Observability"])
    app.include_router(tools_router, tags=["Tools & Utilities"])
    app.include_router(analyzer_router, tags=["Code Analysis"])
    app.include_router(generator_router, tags=["Code Generation"])
    app.include_router(chat_router, tags=["AI Chat"])
    app.include_router(jobs_router, prefix="/api/v1/jobs", tags=["Background Jobs"])

    return app

app = create_app()
