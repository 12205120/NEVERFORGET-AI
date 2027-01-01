"""FastAPI application entrypoint for NEVERFORGET AI API."""

from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager
import time

from fastapi import FastAPI, HTTPException, Request, Response, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.router import api_router
from app.core.config import get_settings
from app.core.logging import configure_logging, get_logger
from app.db.session import get_session_factory
from app.schemas.common import ErrorResponse
from app.services.execution_manager import execution_manager


settings = get_settings()
configure_logging(settings.LOG_LEVEL)
logger = get_logger("neverforget.api")


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    """Emit structured startup and shutdown diagnostics."""
    logger.info(
        "Starting %s v%s (env=%s, prefix=%s, cors_origins=%s)",
        settings.APP_NAME,
        settings.APP_VERSION,
        settings.APP_ENV,
        settings.API_V1_PREFIX,
        settings.cors_origins_list,
    )
    recovered = execution_manager.recover_interrupted_runs(get_session_factory())
    if recovered:
        logger.warning("Marked %d interrupted active run(s) as failed on startup.", recovered)
    yield
    execution_manager.shutdown()
    logger.info("Shutting down %s", settings.APP_NAME)


def create_app() -> FastAPI:
    """Construct and configure the FastAPI application instance."""
    application = FastAPI(
        title=settings.APP_NAME,
        description=settings.APP_DESCRIPTION,
        version=settings.APP_VERSION,
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )

    # Configurable CORS without unrestricted wildcards.
    cors_origins = settings.cors_origins_list
    if cors_origins:
        application.add_middleware(
            CORSMiddleware,
            allow_origins=cors_origins,
            allow_credentials=False,
            allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
            allow_headers=["Content-Type", "Accept"],
        )

    @application.middleware("http")
    async def log_requests(
        request: Request,
        call_next: Callable[[Request], Awaitable[Response]],
    ) -> Response:
        start = time.perf_counter()
        response = await call_next(request)
        duration_ms = (time.perf_counter() - start) * 1000
        # Intentionally logs method, path, status, and duration only (no headers/bodies).
        logger.info(
            "%s %s -> %d (%.2f ms)",
            request.method,
            request.url.path,
            response.status_code,
            duration_ms,
        )
        return response

    @application.exception_handler(HTTPException)
    async def http_exception_handler(
        request: Request,
        exc: HTTPException,
    ) -> JSONResponse:
        payload = ErrorResponse(
            detail=str(exc.detail),
            path=request.url.path,
        )
        return JSONResponse(status_code=exc.status_code, content=payload.model_dump())

    @application.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        request: Request,
        exc: RequestValidationError,
    ) -> JSONResponse:
        logger.warning("Validation error on %s (%d issue(s))", request.url.path, len(exc.errors()))
        payload = ErrorResponse(
            detail="Request validation failed.",
            path=request.url.path,
        )
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            content=payload.model_dump(),
        )

    @application.exception_handler(Exception)
    async def unhandled_exception_handler(
        request: Request,
        exc: Exception,
    ) -> JSONResponse:
        logger.exception("Unhandled error on %s: %s", request.url.path, type(exc).__name__)
        payload = ErrorResponse(
            detail="An unexpected internal server error occurred.",
            path=request.url.path,
        )
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content=payload.model_dump(),
        )

    application.include_router(api_router, prefix=settings.API_V1_PREFIX)
    return application


app = create_app()
