"""Model Configuration repository encapsulating SQLAlchemy persistence queries."""

from typing import Any
import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.model_configuration import ModelConfiguration


class ModelConfigurationRepository:
    """Repository for CRUD operations on ModelConfiguration records."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def create(self, payload: dict[str, Any]) -> ModelConfiguration:
        config = ModelConfiguration(**payload)
        self.db.add(config)
        self.db.commit()
        self.db.refresh(config)
        return config

    def get_by_id(self, configuration_id: uuid.UUID) -> ModelConfiguration | None:
        stmt = select(ModelConfiguration).where(
            ModelConfiguration.id == configuration_id
        )
        return self.db.execute(stmt).scalar_one_or_none()

    def list_paginated(
        self,
        *,
        limit: int = 20,
        offset: int = 0,
        architecture: str | None = None,
        framework: str | None = None,
    ) -> tuple[list[ModelConfiguration], int]:
        stmt = select(ModelConfiguration)
        count_stmt = select(func.count()).select_from(ModelConfiguration)

        if architecture:
            stmt = stmt.where(ModelConfiguration.architecture == architecture)
            count_stmt = count_stmt.where(
                ModelConfiguration.architecture == architecture
            )
        if framework:
            stmt = stmt.where(ModelConfiguration.framework == framework)
            count_stmt = count_stmt.where(ModelConfiguration.framework == framework)

        stmt = (
            stmt.order_by(ModelConfiguration.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        items = list(self.db.execute(stmt).scalars().all())
        total = int(self.db.execute(count_stmt).scalar_one())
        return items, total

    def update(
        self,
        config: ModelConfiguration,
        updates: dict[str, Any],
    ) -> ModelConfiguration:
        for field, value in updates.items():
            setattr(config, field, value)
        self.db.add(config)
        self.db.commit()
        self.db.refresh(config)
        return config

    def delete(self, config: ModelConfiguration) -> None:
        self.db.delete(config)
        self.db.commit()
