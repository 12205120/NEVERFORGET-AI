"""Centralized environment-based configuration for NEVERFORGET AI API."""

from functools import lru_cache
import json

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables and optional .env file."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    APP_NAME: str = "NEVERFORGET AI API"
    APP_DESCRIPTION: str = (
        "Backend API for the NEVERFORGET AI continual-learning research platform."
    )
    APP_VERSION: str = "0.1.0"
    APP_ENV: str = "development"
    API_V1_PREFIX: str = "/api/v1"

    HOST: str = "127.0.0.1"
    PORT: int = 8000

    # Matches the Vite frontend dev server (vite.config.ts port 5173).
    # Accepts either a comma-separated string or a JSON array in .env.
    CORS_ORIGINS: str = "http://127.0.0.1:5173,http://localhost:5173"

    # PostgreSQL connection string using psycopg 3 driver.
    # No hardcoded real credentials — override via environment variable or local .env.
    DATABASE_URL: str = (
        "postgresql+psycopg://neverforget_user:REPLACE_WITH_LOCAL_PASSWORD"
        "@127.0.0.1:5432/neverforget_ai"
    )
    DB_POOL_SIZE: int = 5
    DB_MAX_OVERFLOW: int = 10
    DB_POOL_TIMEOUT: int = 30
    DB_ECHO: bool = False

    LOG_LEVEL: str = "INFO"

    # Managed local dataset storage (Phase 2.4)
    DATASET_STORAGE_DIR: str = "./storage/datasets"
    DATASET_MAX_UPLOAD_BYTES: int = 52_428_800  # 50 MiB default
    DATASET_PREVIEW_MAX_ROWS: int = 50

    # Local experiment orchestration & artifact storage (Phase 2.5)
    EXPERIMENT_STORAGE_DIR: str = "./storage/experiments"
    MAX_CONCURRENT_RUNS: int = 2
    MAX_LOG_LINES_PER_REQUEST: int = 500
    ORCHESTRATION_TEST_STEP_DELAY_MS: int = 250

    # PyTorch execution resource limits (Phase 2.6)
    ML_MAX_EPOCHS: int = 200
    ML_MAX_BATCH_SIZE: int = 1024
    ML_MAX_DATASET_SAMPLES: int = 50_000

    @field_validator("API_V1_PREFIX")
    @classmethod
    def normalize_prefix(cls, value: str) -> str:
        cleaned = value.strip().rstrip("/")
        if not cleaned.startswith("/"):
            cleaned = f"/{cleaned}"
        return cleaned

    @field_validator("LOG_LEVEL")
    @classmethod
    def normalize_log_level(cls, value: str) -> str:
        return value.strip().upper()

    @field_validator("DATABASE_URL")
    @classmethod
    def validate_database_url(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("DATABASE_URL cannot be empty.")
        # Normalize standard managed-PostgreSQL URLs (Render, Railway, etc.) to psycopg 3.
        if cleaned.startswith("postgres://"):
            cleaned = f"postgresql+psycopg://{cleaned[len('postgres://'):]}"
        elif cleaned.startswith("postgresql://"):
            cleaned = f"postgresql+psycopg://{cleaned[len('postgresql://'):]}"
        return cleaned

    @property
    def cors_origins_list(self) -> list[str]:
        """Parse configured CORS origins safely while rejecting unrestricted wildcards."""
        raw = self.CORS_ORIGINS.strip()
        if not raw:
            return []

        if raw.startswith("["):
            try:
                parsed = json.loads(raw)
                if isinstance(parsed, list):
                    return [
                        str(origin).strip()
                        for origin in parsed
                        if str(origin).strip() and str(origin).strip() != "*"
                    ]
            except json.JSONDecodeError:
                pass

        return [
            origin.strip()
            for origin in raw.split(",")
            if origin.strip() and origin.strip() != "*"
        ]


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached singleton settings instance."""
    return Settings()
