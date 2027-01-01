"""Add research_evaluations table referencing experiment_runs (Phase 3.1).

Revision ID: 0004_research_evaluations
Revises: 0003_experiment_runs
Create Date: 2026-12-29
"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "0004_research_evaluations"
down_revision: str | None = "0003_experiment_runs"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    json_type = sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql")

    op.create_table(
        "research_evaluations",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("run_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("protocol_id", sa.String(length=64), nullable=False),
        sa.Column("protocol_version", sa.String(length=32), nullable=False),
        sa.Column("algorithm_id", sa.String(length=64), nullable=False),
        sa.Column("scenario", sa.String(length=40), nullable=False),
        sa.Column("memory_strategy_id", sa.String(length=64), nullable=True),
        sa.Column("evaluation_matrix", json_type, nullable=False),
        sa.Column("stage_metrics", json_type, nullable=False),
        sa.Column("learning_curve", json_type, nullable=False),
        sa.Column("protocol_snapshot", json_type, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["run_id"],
            ["experiment_runs.id"],
            name=op.f("fk_research_evaluations_run_id_experiment_runs"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_research_evaluations")),
        sa.UniqueConstraint("run_id", name="uq_research_evaluations_run_id"),
    )
    op.create_index(
        op.f("ix_research_evaluations_run_id"),
        "research_evaluations",
        ["run_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_research_evaluations_protocol_id"),
        "research_evaluations",
        ["protocol_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_research_evaluations_algorithm_id"),
        "research_evaluations",
        ["algorithm_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_research_evaluations_algorithm_id"), table_name="research_evaluations")
    op.drop_index(op.f("ix_research_evaluations_protocol_id"), table_name="research_evaluations")
    op.drop_index(op.f("ix_research_evaluations_run_id"), table_name="research_evaluations")
    op.drop_table("research_evaluations")
