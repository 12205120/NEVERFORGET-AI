"""Unit tests for configuration normalization."""

import pytest

from app.core.config import Settings


@pytest.mark.parametrize(
    ("raw_url", "expected"),
    [
        (
            "postgres://user:pass@host:5432/dbname",
            "postgresql+psycopg://user:pass@host:5432/dbname",
        ),
        (
            "postgresql://user:pass@host:5432/dbname",
            "postgresql+psycopg://user:pass@host:5432/dbname",
        ),
        (
            "postgresql+psycopg://user:pass@host:5432/dbname",
            "postgresql+psycopg://user:pass@host:5432/dbname",
        ),
        ("sqlite:///:memory:", "sqlite:///:memory:"),
        ("sqlite:///./test.db", "sqlite:///./test.db"),
    ],
)
def test_database_url_normalization(raw_url: str, expected: str) -> None:
    settings = Settings(DATABASE_URL=raw_url, _env_file=None)
    assert settings.DATABASE_URL == expected


def test_database_url_rejects_empty() -> None:
    with pytest.raises(ValueError, match="DATABASE_URL cannot be empty"):
        Settings(DATABASE_URL="   ", _env_file=None)


def test_cors_origins_rejects_wildcard() -> None:
    settings = Settings(
        CORS_ORIGINS="https://neverforget-ai.vercel.app, *, http://localhost:5173",
        _env_file=None,
    )
    assert settings.cors_origins_list == [
        "https://neverforget-ai.vercel.app",
        "http://localhost:5173",
    ]
