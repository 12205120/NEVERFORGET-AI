"""Add datasets and dataset_versions registry tables.

Revision ID: 0002_dataset_registry
Revises: 0001_initial_research_entities
Create Date: 2026-12-27
"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "0002_dataset_registry"
down_revision: str | None = "0001_initial_research_entities"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

_JSON_TYPE = sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql")


def upgrade() -> None:
    op.create_table(
        "datasets",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("dataset_type", sa.String(length=32), nullable=False),
        sa.Column("current_version", sa.Integer(), nullable=False),
        sa.Column("target_column", sa.String(length=160), nullable=True),
        sa.Column("metadata", _JSON_TYPE, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "dataset_type IN ('classification', 'regression', 'text', 'image', 'other')",
            name=op.f("ck_datasets_valid_dataset_type"),
        ),
        sa.CheckConstraint(
            "current_version >= 1",
            name=op.f("ck_datasets_positive_current_version"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_datasets")),
    )
    op.create_index(op.f("ix_datasets_dataset_type"), "datasets", ["dataset_type"], unique=False)
    op.create_index(op.f("ix_datasets_name"), "datasets", ["name"], unique=False)

    op.create_table(
        "dataset_versions",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("dataset_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("version_number", sa.Integer(), nullable=False),
        sa.Column("file_format", sa.String(length=24), nullable=False),
        sa.Column("storage_path", sa.String(length=500), nullable=False),
        sa.Column("original_filename", sa.String(length=255), nullable=False),
        sa.Column("file_size_bytes", sa.BigInteger(), nullable=False),
        sa.Column("checksum_sha256", sa.String(length=64), nullable=False),
        sa.Column("sample_count", sa.Integer(), nullable=True),
        sa.Column("feature_count", sa.Integer(), nullable=True),
        sa.Column("target_column", sa.String(length=160), nullable=True),
        sa.Column("columns", _JSON_TYPE, nullable=False),
        sa.Column("labels", _JSON_TYPE, nullable=False),
        sa.Column("validation_status", sa.String(length=24), nullable=False),
        sa.Column("validation_details", _JSON_TYPE, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "file_format IN ('csv', 'json', 'jsonl', 'txt', 'parquet')",
            name=op.f("ck_dataset_versions_valid_file_format"),
        ),
        sa.CheckConstraint(
            "validation_status IN ('pending', 'valid', 'invalid')",
            name=op.f("ck_dataset_versions_valid_validation_status"),
        ),
        sa.CheckConstraint(
            "version_number >= 1",
            name=op.f("ck_dataset_versions_positive_version_number"),
        ),
        sa.CheckConstraint(
            "file_size_bytes > 0",
            name=op.f("ck_dataset_versions_positive_file_size"),
        ),
        sa.ForeignKeyConstraint(
            ["dataset_id"],
            ["datasets.id"],
            name=op.f("fk_dataset_versions_dataset_id_datasets"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_dataset_versions")),
        sa.UniqueConstraint(
            "dataset_id",
            "version_number",
            name="uq_dataset_versions_dataset_id_version_number",
        ),
    )
    op.create_index(
        op.f("ix_dataset_versions_checksum_sha256"),
        "dataset_versions",
        ["checksum_sha256"],
        unique=False,
    )
    op.create_index(
        op.f("ix_dataset_versions_dataset_id"),
        "dataset_versions",
        ["dataset_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_dataset_versions_file_format"),
        "dataset_versions",
        ["file_format"],
        unique=False,
    )
    op.create_index(
        op.f("ix_dataset_versions_validation_status"),
        "dataset_versions",
        ["validation_status"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_dataset_versions_validation_status"), table_name="dataset_versions")
    op.drop_index(op.f("ix_dataset_versions_file_format"), table_name="dataset_versions")
    op.drop_index(op.f("ix_dataset_versions_dataset_id"), table_name="dataset_versions")
    op.drop_index(op.f("ix_dataset_versions_checksum_sha256"), table_name="dataset_versions")
    op.drop_table("dataset_versions")

    op.drop_index(op.f("ix_datasets_name"), table_name="datasets")
    op.drop_index(op.f("ix_datasets_dataset_type"), table_name="datasets")
    op.drop_table("datasets")
