"""Initial persistent research entities (experiments, task_sequences, model_configurations, research_records).

Revision ID: 0001_initial_research_entities
Revises:
Create Date: 2026-12-27
"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "0001_initial_research_entities"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

_JSON_TYPE = sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql")


def upgrade() -> None:
    op.create_table(
        "experiments",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("method", sa.String(length=120), nullable=True),
        sa.Column("configuration", _JSON_TYPE, nullable=False),
        sa.Column("random_seed", sa.Integer(), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "status IN ('draft', 'queued', 'running', 'completed', 'failed', 'cancelled')",
            name=op.f("ck_experiments_valid_experiment_status"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_experiments")),
    )
    op.create_index(op.f("ix_experiments_method"), "experiments", ["method"], unique=False)
    op.create_index(op.f("ix_experiments_name"), "experiments", ["name"], unique=False)
    op.create_index(op.f("ix_experiments_status"), "experiments", ["status"], unique=False)

    op.create_table(
        "model_configurations",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("architecture", sa.String(length=120), nullable=True),
        sa.Column("framework", sa.String(length=80), nullable=True),
        sa.Column("hyperparameters", _JSON_TYPE, nullable=False),
        sa.Column("model_metadata", _JSON_TYPE, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_model_configurations")),
    )
    op.create_index(
        op.f("ix_model_configurations_architecture"),
        "model_configurations",
        ["architecture"],
        unique=False,
    )
    op.create_index(
        op.f("ix_model_configurations_framework"),
        "model_configurations",
        ["framework"],
        unique=False,
    )
    op.create_index(
        op.f("ix_model_configurations_name"),
        "model_configurations",
        ["name"],
        unique=False,
    )

    op.create_table(
        "task_sequences",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("tasks", _JSON_TYPE, nullable=False),
        sa.Column("configuration", _JSON_TYPE, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_task_sequences")),
    )
    op.create_index(op.f("ix_task_sequences_name"), "task_sequences", ["name"], unique=False)

    op.create_table(
        "research_records",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("title", sa.String(length=250), nullable=False),
        sa.Column("content", sa.Text(), nullable=True),
        sa.Column("record_type", sa.String(length=80), nullable=True),
        sa.Column("tags", _JSON_TYPE, nullable=False),
        sa.Column("metadata", _JSON_TYPE, nullable=False),
        sa.Column("experiment_id", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["experiment_id"],
            ["experiments.id"],
            name=op.f("fk_research_records_experiment_id_experiments"),
            ondelete="SET NULL",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_research_records")),
    )
    op.create_index(
        op.f("ix_research_records_experiment_id"),
        "research_records",
        ["experiment_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_research_records_record_type"),
        "research_records",
        ["record_type"],
        unique=False,
    )
    op.create_index(
        op.f("ix_research_records_title"),
        "research_records",
        ["title"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_research_records_title"), table_name="research_records")
    op.drop_index(op.f("ix_research_records_record_type"), table_name="research_records")
    op.drop_index(op.f("ix_research_records_experiment_id"), table_name="research_records")
    op.drop_table("research_records")

    op.drop_index(op.f("ix_task_sequences_name"), table_name="task_sequences")
    op.drop_table("task_sequences")

    op.drop_index(op.f("ix_model_configurations_name"), table_name="model_configurations")
    op.drop_index(op.f("ix_model_configurations_framework"), table_name="model_configurations")
    op.drop_index(op.f("ix_model_configurations_architecture"), table_name="model_configurations")
    op.drop_table("model_configurations")

    op.drop_index(op.f("ix_experiments_status"), table_name="experiments")
    op.drop_index(op.f("ix_experiments_name"), table_name="experiments")
    op.drop_index(op.f("ix_experiments_method"), table_name="experiments")
    op.drop_table("experiments")
