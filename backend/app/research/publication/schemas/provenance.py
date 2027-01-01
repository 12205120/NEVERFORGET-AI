"""Typed provenance metadata & pending-figure schemas (Phase 4.4)."""

from dataclasses import asdict, dataclass, field
from typing import Any


@dataclass(frozen=True)
class FigureProvenance:
    """Complete audit metadata written alongside every generated figure/table."""

    figure_id: str
    title: str
    status: str  # "generated" | "conceptual" | "pending"
    data_provenance: str  # "MEASURED_VALIDATION_DATA" | "CONCEPTUAL_DIAGRAM" | "TEST_FIXTURE"
    source_experiment_ids: list[str]
    dataset_and_version: str
    algorithms: list[str]
    seeds: list[int]
    evaluation_metric: str
    aggregation_method: str
    statistical_methodology: str
    generation_timestamp: str
    software_versions: dict[str, str]
    output_files: dict[str, str]
    notes: list[str] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True)
class PendingFigureSpec:
    """Explicit record for figures withheld due to missing underlying evidence."""

    figure_id: str
    title: str
    reason: str
    required_experiment: str
    output_metadata_path: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True)
class GeneratedAssetResult:
    figure_id: str
    status: str
    files: dict[str, str]
    provenance_path: str
    csv_path: str | None = None
