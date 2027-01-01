"""Add sequential_tasks, task_sequence_members, and task_sequences Phase 3.2 columns.

Revision ID: 0005_sequential_tasks
Revises: 0004_research_evaluations
Create Date: 2026-12-29
"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "0005_sequential_tasks"
down_revision: str | None = "0004_research_evaluations"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    json_type = sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql")

    # Extend existing task_sequences table cleanly with backward-compatible defaults
    op.add_column(
        "task_sequences",
        sa.Column("sequence_version", sa.Integer(), nullable=False, server_default="1"),
    )
    op.add_column(
        "task_sequences",
        sa.Column("scenario", sa.String(length=40), nullable=True),
    )
    op.add_column(
        "task_sequences",
        sa.Column("random_seed", sa.Integer(), nullable=True),
    )
    op.add_column(
        "task_sequences",
        sa.Column(
            "validation_status",
            sa.String(length=24),
            nullable=False,
            server_default="unvalidated",
        ),
    )
    op.add_column(
        "task_sequences",
        sa.Column(
            "validation_report",
            json_type,
            nullable=False,
            server_default=sa.text("'{}'::jsonb"),
        ),
    )
    op.create_index(op.f("ix_task_sequences_scenario"), "task_sequences", ["scenario"], unique=False)
    op.create_index(
        op.f("ix_task_sequences_validation_status"),
        "task_sequences",
        ["validation_status"],
        unique=False,
    )

    op.create_table(
        "sequential_tasks",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("task_key", sa.String(length=120), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("dataset_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("dataset_version_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("task_type", sa.String(length=32), nullable=False),
        sa.Column("feature_columns", json_type, nullable=False),
        sa.Column("target_column", sa.String(length=160), nullable=False),
        sa.Column("class_mapping", json_type, nullable=True),
        sa.Column("preprocessing_config", json_type, nullable=False),
        sa.Column("split_config", json_type, nullable=False),
        sa.Column("random_seed", sa.Integer(), nullable=True),
        sa.Column("metadata", json_type, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "task_type IN ('classification', 'regression')",
            name=op.f("ck_sequential_tasks_valid_sequential_task_type"),
        ),
        sa.ForeignKeyConstraint(
            ["dataset_id"],
            ["datasets.id"],
            name=op.f("fk_sequential_tasks_dataset_id_datasets"),
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["dataset_version_id"],
            ["dataset_versions.id"],
            name=op.f("fk_sequential_tasks_dataset_version_id_dataset_versions"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_sequential_tasks")),
        sa.UniqueConstraint("task_key", name="uq_sequential_tasks_task_key"),
    )
    op.create_index(op.f("ix_sequential_tasks_task_key"), "sequential_tasks", ["task_key"], unique=False)
    op.create_index(op.f("ix_sequential_tasks_name"), "sequential_tasks", ["name"], unique=False)
    op.create_index(op.f("ix_sequential_tasks_dataset_id"), "sequential_tasks", ["dataset_id"], unique=False)
    op.create_index(
        op.f("ix_sequential_tasks_dataset_version_id"),
        "sequential_tasks",
        ["dataset_version_id"],
        unique=False,
    )
    op.create_index(op.f("ix_sequential_tasks_task_type"), "sequential_tasks", ["task_type"], unique=False)

    op.create_table(
        "task_sequence_members",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("sequence_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("task_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.CheckConstraint("position >= 0", name=op.f("ck_task_sequence_members_non_negative_position")),
        sa.ForeignKeyConstraint(
            ["sequence_id"],
            ["task_sequences.id"],
            name=op.f("fk_task_sequence_members_sequence_id_task_sequences"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["task_id"],
            ["sequential_tasks.id"],
            name=op.f("fk_task_sequence_members_task_id_sequential_tasks"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_task_sequence_members")),
        sa.UniqueConstraint("sequence_id", "position", name="uq_task_sequence_members_sequence_position"),
        sa.UniqueConstraint("sequence_id", "task_id", name="uq_task_sequence_members_sequence_task"),
    )
    op.create_index(
        op.f("ix_task_sequence_members_sequence_id"),
        "task_sequence_members",
        ["sequence_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_task_sequence_members_task_id"),
        "task_sequence_members",
        ["task_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_task_sequence_members_task_id"), table_name="task_sequence_members")
    op.drop_index(op.f("ix_task_sequence_members_sequence_id"), table_name="task_sequence_members")
    op.drop_table("task_sequence_members")

    op.drop_index(op.f("ix_sequential_tasks_task_type"), table_name="sequential_tasks")
    op.drop_index(op.f("ix_sequential_tasks_dataset_version_id"), table_name="sequential_tasks")
    op.drop_index(op.f("ix_sequential_tasks_dataset_id"), table_name="sequential_tasks")
    op.drop_index(op.f("ix_sequential_tasks_name"), table_name="sequential_tasks")
    op.drop_index(op.f("ix_sequential_tasks_task_key"), table_name="sequential_tasks")
    op.drop_table("sequential_tasks")

    op.drop_index(op.f("ix_task_sequences_validation_status"), table_name="task_sequences")
    op.drop_index(op.f("ix_task_sequences_scenario"), table_name="task_sequences")
    op.drop_column("task_sequences", "validation_report")
    op.drop_column("task_sequences", "validation_status")
    op.drop_column("task_sequences", "random_seed")
    op.drop_column("task_sequences", "scenario")
    op.drop_column("task_sequences", "sequence_version")
