"""Pydantic schemas for ExperimentRun orchestration, progress, logs, and artifacts."""

from datetime import datetime
from typing import Any
import uuid

from pydantic import BaseModel, ConfigDict, Field

from app.models.experiment_run import RunStatus


class PyTorchTrainingConfigRequest(BaseModel):
    """Strictly validated configuration for the built-in pytorch_trainer executor."""

    model_id: str = Field(..., min_length=1, max_length=64)
    task_type: str = Field(..., min_length=1, max_length=40)
    target_column: str = Field(..., min_length=1, max_length=120)
    text_column: str = Field(default="text", min_length=1, max_length=120)
    dataset_id: uuid.UUID | None = Field(
        default=None,
        description="Optional override dataset UUID from the managed registry.",
    )
    val_split: float = Field(default=0.2, ge=0.05, le=0.5)
    missing_strategy: str = Field(default="drop", max_length=16)
    optimizer: str = Field(default="adam", max_length=16)
    loss: str | None = Field(default=None, max_length=32)
    learning_rate: float = Field(default=0.001, gt=0.0, le=10.0)
    batch_size: int = Field(default=32, ge=1)
    epochs: int = Field(default=5, ge=1)
    weight_decay: float = Field(default=0.0, ge=0.0, le=1.0)
    device: str = Field(default="auto", max_length=16)
    deterministic: bool = Field(default=False)
    model_hyperparameters: dict[str, Any] = Field(default_factory=dict)


class SequentialRunConfigRequest(BaseModel):
    """Strictly validated configuration for executor_type='sequential_cl' (Phases 3.3–3.5)."""

    algorithm_id: str = Field(default="naive_finetuning", min_length=1, max_length=64)
    sequence_id: uuid.UUID
    model_id: str = Field(default="simple_mlp", min_length=1, max_length=64)
    optimizer: str = Field(default="adam", max_length=16)
    learning_rate: float = Field(default=0.01, gt=0.0, le=10.0)
    batch_size: int = Field(default=16, ge=1)
    epochs_per_task: int = Field(default=5, ge=1)
    weight_decay: float = Field(default=0.0, ge=0.0, le=1.0)
    device: str = Field(default="auto", max_length=16)
    deterministic: bool = Field(default=True)
    model_hyperparameters: dict[str, Any] = Field(default_factory=dict)
    # Experience Replay configuration (Phase 3.4)
    memory_capacity: int | None = Field(default=None, ge=1)
    selection_strategy: str | None = Field(default="reservoir_sampling", max_length=40)
    replay_batch_size: int | None = Field(default=None, ge=1)
    replay_ratio: float | None = Field(default=1.0, gt=0.0, le=5.0)
    # Elastic Weight Consolidation configuration (Phase 3.5)
    ewc_strategy: str | None = Field(default="separate", max_length=24)
    ewc_lambda: float | None = Field(default=100.0, ge=0.0, le=1_000_000.0)
    fisher_samples: int | None = Field(default=None, ge=1)
    online_decay: float | None = Field(default=0.9, gt=0.0, le=1.0)
    # Learning without Forgetting configuration (Phase 3.6)
    temperature: float | None = Field(default=2.0, gt=0.0, le=100.0)
    distill_weight: float | None = Field(default=1.0, ge=0.0, le=1000.0)
    # RAAMA adaptive memory & ablation configuration (Phase 3.8)
    policy_type: str | None = Field(default="risk_aware", max_length=24)
    risk_smoothing_beta: float | None = Field(default=0.5, ge=0.0, lt=1.0)
    risk_sensitivity: float | None = Field(default=1.0, ge=0.0, le=10.0)
    min_quota_per_task: int | None = Field(default=1, ge=0)
    max_quota_per_task: int | None = Field(default=None, ge=1)
    enable_risk_estimation: bool | None = Field(default=True)
    enable_task_age: bool | None = Field(default=False)
    task_age_weight: float | None = Field(default=0.15, ge=0.0, le=10.0)
    update_frequency: int | None = Field(default=1, ge=1)
    enable_dynamic_rebalancing: bool | None = Field(default=True)


class RunCreateRequest(BaseModel):
    """Strictly controlled run submission payload (no arbitrary commands/paths)."""

    execution_mode: str = Field(default="local", max_length=32)
    executor_type: str = Field(default="test_lifecycle", max_length=64)
    random_seed: int | None = Field(default=None, ge=0)
    simulate_failure: bool = Field(
        default=False,
        description="Test-only flag for verifying failure lifecycle recording in test_lifecycle executor.",
    )
    training_config: PyTorchTrainingConfigRequest | None = Field(
        default=None,
        description="Required when executor_type='pytorch_trainer'.",
    )
    sequential_config: SequentialRunConfigRequest | None = Field(
        default=None,
        description="Required when executor_type='sequential_cl'.",
    )


class ExperimentRunRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    experiment_id: uuid.UUID
    run_number: int
    status: RunStatus
    execution_mode: str
    executor_type: str
    started_at: datetime | None
    finished_at: datetime | None
    progress: float
    current_stage: str | None
    stage_description: str | None
    progress_updated_at: datetime | None
    error_message: str | None
    configuration_snapshot: dict[str, Any]
    environment_snapshot: dict[str, Any]
    random_seed: int | None
    result_summary: dict[str, Any]
    created_at: datetime
    updated_at: datetime


class RunProgressResponse(BaseModel):
    run_id: uuid.UUID
    status: RunStatus
    progress: float
    current_stage: str | None
    stage_description: str | None
    progress_updated_at: datetime | None
    error_message: str | None


class RunLogEntryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    run_id: uuid.UUID
    timestamp: datetime
    level: str
    source: str
    message: str


class RunArtifactRead(BaseModel):
    """Artifact metadata excluding internal absolute/relative server paths."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    run_id: uuid.UUID
    name: str
    artifact_type: str
    size_bytes: int
    checksum_sha256: str
    created_at: datetime


class RunReproducibilityResponse(BaseModel):
    run_id: uuid.UUID
    experiment_id: uuid.UUID
    run_number: int
    reproducibility_snapshot: dict[str, Any]
