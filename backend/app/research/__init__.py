"""NEVERFORGET AI — Continual Learning Research Engine (Phase 3.1 Architecture)."""

from app.research.registry import (
    get_research_capabilities,
    list_algorithms,
    list_memory_strategies,
    list_metrics,
    list_protocols,
    validate_research_configuration,
)

__all__ = [
    "get_research_capabilities",
    "list_algorithms",
    "list_memory_strategies",
    "list_metrics",
    "list_protocols",
    "validate_research_configuration",
]
