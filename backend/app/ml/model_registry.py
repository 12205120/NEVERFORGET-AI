"""Explicit allowlisted PyTorch model registry (no arbitrary dynamic imports)."""

from typing import Any, Callable

import torch
from torch import nn

from app.ml.base_model import RegisteredModelSpec


class ModelRegistryError(Exception):
    """Raised when an unknown model ID or invalid model configuration is requested."""


class SimpleMLP(nn.Module):
    """Configurable feed-forward MLP for tabular classification or regression."""

    def __init__(
        self,
        *,
        input_dim: int,
        output_dim: int,
        hidden_dims: list[int] | None = None,
        dropout: float = 0.1,
    ) -> None:
        super().__init__()
        dims = hidden_dims if hidden_dims else [64, 32]
        if any(not isinstance(d, int) or d < 1 or d > 2048 for d in dims):
            raise ModelRegistryError(
                "hidden_dims must contain positive integers between 1 and 2048."
            )
        if not (0.0 <= dropout < 1.0):
            raise ModelRegistryError("dropout must be in [0.0, 1.0).")

        layers: list[nn.Module] = []
        in_features = input_dim
        for h_dim in dims:
            layers.append(nn.Linear(in_features, h_dim))
            layers.append(nn.ReLU())
            if dropout > 0.0:
                layers.append(nn.Dropout(dropout))
            in_features = h_dim
        layers.append(nn.Linear(in_features, output_dim))
        self.network = nn.Sequential(*layers)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.network(x)


class LogisticRegressionClassifier(nn.Module):
    """Linear PyTorch classifier outputting raw logits for binary/multiclass loss."""

    def __init__(self, *, input_dim: int, output_dim: int) -> None:
        super().__init__()
        self.linear = nn.Linear(input_dim, output_dim)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.linear(x)


class SmallCNN(nn.Module):
    """
    Lightweight 2-conv CNN for (C, H, W) image tensors.
    Registered for forward-pass tests and future image dataset workflows.
    """

    def __init__(
        self,
        *,
        in_channels: int = 3,
        output_dim: int = 10,
        base_channels: int = 16,
    ) -> None:
        super().__init__()
        if in_channels < 1 or in_channels > 16:
            raise ModelRegistryError("in_channels must be between 1 and 16.")
        if base_channels < 4 or base_channels > 256:
            raise ModelRegistryError("base_channels must be between 4 and 256.")
        self.features = nn.Sequential(
            nn.Conv2d(in_channels, base_channels, kernel_size=3, padding=1),
            nn.ReLU(),
            nn.MaxPool2d(2),
            nn.Conv2d(base_channels, base_channels * 2, kernel_size=3, padding=1),
            nn.ReLU(),
            nn.AdaptiveAvgPool2d((1, 1)),
        )
        self.classifier = nn.Linear(base_channels * 2, output_dim)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        feat = self.features(x)
        flat = torch.flatten(feat, 1)
        return self.classifier(flat)


def _build_simple_mlp(
    *,
    input_dim: int,
    output_dim: int,
    hyperparameters: dict[str, Any],
) -> nn.Module:
    hidden = hyperparameters.get("hidden_dims", [64, 32])
    if not isinstance(hidden, list) or len(hidden) == 0 or len(hidden) > 6:
        raise ModelRegistryError("hidden_dims must be a non-empty list of 1–6 integers.")
    dropout = float(hyperparameters.get("dropout", 0.1))
    return SimpleMLP(
        input_dim=input_dim,
        output_dim=output_dim,
        hidden_dims=[int(h) for h in hidden],
        dropout=dropout,
    )


def _build_logistic_regression(
    *,
    input_dim: int,
    output_dim: int,
    hyperparameters: dict[str, Any],
) -> nn.Module:
    _ = hyperparameters
    return LogisticRegressionClassifier(input_dim=input_dim, output_dim=output_dim)


def _build_small_cnn(
    *,
    input_dim: int,
    output_dim: int,
    hyperparameters: dict[str, Any],
) -> nn.Module:
    in_channels = int(hyperparameters.get("in_channels", input_dim))
    base_channels = int(hyperparameters.get("base_channels", 16))
    return SmallCNN(
        in_channels=in_channels,
        output_dim=output_dim,
        base_channels=base_channels,
    )


_ModelBuilder = Callable[..., nn.Module]

MODEL_SPECS: dict[str, RegisteredModelSpec] = {
    "simple_mlp": RegisteredModelSpec(
        model_id="simple_mlp",
        name="SimpleMLP",
        description="Feed-forward multi-layer perceptron for tabular/vector classification and regression.",
        supported_tasks=("classification", "binary_classification", "regression"),
        input_format="1D float feature vector (batch, input_dim)",
        output_format="Logits (batch, num_classes), single logit (batch, 1) for binary, or scalar (batch, 1) for regression",
        default_hyperparameters={"hidden_dims": [64, 32], "dropout": 0.1},
    ),
    "logistic_regression": RegisteredModelSpec(
        model_id="logistic_regression",
        name="LogisticRegressionClassifier",
        description="Single linear layer classifier implemented in PyTorch for baseline classification verification.",
        supported_tasks=("classification", "binary_classification"),
        input_format="1D float feature vector (batch, input_dim)",
        output_format="Logits (batch, num_classes) or single logit (batch, 1) for binary classification",
        default_hyperparameters={},
    ),
    "small_cnn": RegisteredModelSpec(
        model_id="small_cnn",
        name="SmallCNN",
        description="Compact 2-layer convolutional network for (C, H, W) image tensors (ready for future image loaders).",
        supported_tasks=("image_classification",),
        input_format="4D float image tensor (batch, channels, height, width)",
        output_format="Logits (batch, num_classes)",
        default_hyperparameters={"in_channels": 3, "base_channels": 16},
    ),
}

_MODEL_BUILDERS: dict[str, _ModelBuilder] = {
    "simple_mlp": _build_simple_mlp,
    "logistic_regression": _build_logistic_regression,
    "small_cnn": _build_small_cnn,
}


def list_registered_models() -> list[RegisteredModelSpec]:
    return list(MODEL_SPECS.values())


def get_model_spec(model_id: str) -> RegisteredModelSpec:
    spec = MODEL_SPECS.get(model_id)
    if spec is None:
        raise ModelRegistryError(
            f"Model '{model_id}' is not registered for PyTorch execution. "
            f"Approved models: {', '.join(sorted(MODEL_SPECS))}."
        )
    return spec


def build_model(
    *,
    model_id: str,
    task_type: str,
    input_dim: int,
    output_dim: int,
    hyperparameters: dict[str, Any] | None = None,
) -> nn.Module:
    spec = get_model_spec(model_id)
    if task_type not in spec.supported_tasks:
        raise ModelRegistryError(
            f"Model '{spec.name}' does not support task_type '{task_type}'. "
            f"Supported tasks: {', '.join(spec.supported_tasks)}."
        )
    if not isinstance(input_dim, int) or input_dim < 1:
        raise ModelRegistryError("input_dim must be a positive integer.")
    if not isinstance(output_dim, int) or output_dim < 1:
        raise ModelRegistryError("output_dim must be a positive integer.")

    merged = dict(spec.default_hyperparameters)
    if hyperparameters:
        merged.update(hyperparameters)
    return _MODEL_BUILDERS[model_id](
        input_dim=input_dim,
        output_dim=output_dim,
        hyperparameters=merged,
    )
