from app.research.algorithms.ewc import ALLOWED_EWC_STRATEGIES, EWCAlgorithm, EWCError
from app.research.algorithms.experience_replay import ExperienceReplayAlgorithm
from app.research.algorithms.interface import (
    REGISTERED_ALGORITHMS,
    AlgorithmMetadata,
    ContinualLearningAlgorithm,
)
from app.research.algorithms.lwf import (
    ALLOWED_LWF_SCENARIOS,
    LearningWithoutForgettingAlgorithm,
    LwFError,
    compute_distillation_loss,
)
from app.research.algorithms.naive_finetuning import NaiveFineTuningAlgorithm
from app.research.algorithms.raama import RiskAwareAdaptiveMemoryAlgorithm

__all__ = [
    "ALLOWED_EWC_STRATEGIES",
    "ALLOWED_LWF_SCENARIOS",
    "AlgorithmMetadata",
    "ContinualLearningAlgorithm",
    "EWCAlgorithm",
    "EWCError",
    "ExperienceReplayAlgorithm",
    "LearningWithoutForgettingAlgorithm",
    "LwFError",
    "NaiveFineTuningAlgorithm",
    "REGISTERED_ALGORITHMS",
    "RiskAwareAdaptiveMemoryAlgorithm",
    "compute_distillation_loss",
]
