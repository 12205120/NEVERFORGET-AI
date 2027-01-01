"""Synchronous SQLAlchemy 2.0 engine, session factory, and FastAPI dependency."""

from collections.abc import Generator
from functools import lru_cache
from typing import Any

from sqlalchemy import Engine, create_engine
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings, get_settings
from app.core.logging import get_logger


logger = get_logger("neverforget.db")


def build_engine(settings: Settings) -> Engine:
    """Create a configured SQLAlchemy Engine suitable for PostgreSQL (or SQLite in tests)."""
    url = settings.DATABASE_URL
    engine_kwargs: dict[str, Any] = {
        "echo": settings.DB_ECHO,
        "pool_pre_ping": True,
        "future": True,
    }

    if url.startswith("sqlite"):
        engine_kwargs["connect_args"] = {"check_same_thread": False}
    else:
        engine_kwargs["pool_size"] = settings.DB_POOL_SIZE
        engine_kwargs["max_overflow"] = settings.DB_MAX_OVERFLOW
        engine_kwargs["pool_timeout"] = settings.DB_POOL_TIMEOUT

    return create_engine(url, **engine_kwargs)


@lru_cache(maxsize=1)
def get_engine() -> Engine:
    """Return cached application SQLAlchemy engine."""
    return build_engine(get_settings())


@lru_cache(maxsize=1)
def get_session_factory() -> sessionmaker[Session]:
    """Return cached synchronous SessionLocal factory."""
    return sessionmaker(
        bind=get_engine(),
        autoflush=False,
        autocommit=False,
        expire_on_commit=False,
        class_=Session,
    )


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency providing a scoped SQLAlchemy session with safe cleanup."""
    session_factory = get_session_factory()
    db = session_factory()
    try:
        yield db
    except SQLAlchemyError:
        db.rollback()
        logger.exception("Database session error; transaction rolled back.")
        raise
    finally:
        db.close()
