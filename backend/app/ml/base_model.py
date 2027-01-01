"""Base specifications for explicitly registered PyTorch models (Phase 2.6)."""

from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class RegisteredModelSpec:
    """Metadata describing an approved, safe PyTorch model implementation."""

    model_id: str
    name: str
    description: str
    supported_tasks: tuple[str, ...]
    input_format: str
    output_format: str
    default_hyperparameters: dict[str, Any]

    def to_dict(self) -> dict[str, Any]:
        return {
            "model_id": self.model_id,
            "name": self.name,
            "description": self.description,
            "supported_tasks": list(self.supported_tasks),
            "input_format": self.input_format,
            "output_format": self.output_format,
            "default_hyperparameters": dict(self.default_hyperparameters),
        }
