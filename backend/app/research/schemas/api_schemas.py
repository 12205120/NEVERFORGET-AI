"""Pydantic v2 API schemas for the Phase 3.1 Continual Learning Research Engine."""

from typing import Any

from pydantic import BaseModel, Field


class BenchmarkProtocolResponse(BaseModel):
    protocol_id: str
    name: str
    version: str
    scenario: str
    description: str
    task_ordering_policy: str
    requires_disjoint_classes: bool
    requires_task_id_at_inference: bool
    train_eval_separation_rule: str
    evaluate_after_each_task: bool
    evaluate_all_prior_tasks: bool
    supports_forward_transfer: bool
    model_init_policy: str
    checkpoint_after_each_task: bool
    required_metrics: list[str]
    reproducibility_fields: list[str]


class AlgorithmMetadataResponse(BaseModel):
    algorithm_id: str
    name: str
    family: str
    description: str
    supported_scenarios: list[str]
    supports_memory_strategy: bool
    default_hyperparameters: dict[str, Any]
    status: str
    implemented: bool


class MetricDefinitionResponse(BaseModel):
    metric_id: str
    name: str
    symbol: str
    formula: str
    interpretation: str
    unit: str
    requires_prior_tasks: bool
    requires_baseline_vector: bool
    limitations: str


class ResearchCapabilityItem(BaseModel):
    key: str
    label: str
    status: str


class ResearchCapabilitiesResponse(BaseModel):
    engine_version: str
    phase: str
    summary: str
    components: list[ResearchCapabilityItem]
    metrics: list[MetricDefinitionResponse]
    memory_strategies: list[dict[str, Any]]


class ResearchConfigValidationRequest(BaseModel):
    protocol_id: str = Field(..., min_length=1, max_length=64)
    algorithm_id: str = Field(..., min_length=1, max_length=64)
    model_id: str = Field(..., min_length=1, max_length=64)
    memory_strategy_id: str | None = Field(default="none", max_length=64)
    memory_budget_samples: int | None = Field(default=None)
    random_seed: int = Field(default=42)
    epochs_per_task: int = Field(default=5)
    batch_size: int = Field(default=32)
    learning_rate: float = Field(default=0.001)


class ResearchConfigValidationResponse(BaseModel):
    valid: bool
    executable_now: bool
    errors: list[str]
    warnings: list[str]
    normalized_config: dict[str, Any] | None = None
