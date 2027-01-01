from app.research.evaluation.benchmarks import (
    BENCHMARK_REGISTRY,
    BenchmarkDefinition,
    generate_benchmark_data,
    get_benchmark,
    list_benchmarks,
)
from app.research.evaluation.comparison_validator import validate_fair_comparison
from app.research.evaluation.orchestrator import (
    EvaluationMatrix,
    SequentialEvaluationResult,
    run_protocol_contract,
)
from app.research.evaluation.report_generator import build_research_report, report_to_csv
from app.research.evaluation.statistical_analysis import (
    aggregate_seed_values,
    apply_holm_bonferroni,
    paired_comparison,
)
from app.research.evaluation.validation_suite import (
    RESEARCH_QUESTIONS,
    ExperimentMatrixSpec,
    analyze_failures,
    build_validation_report,
    generate_task_orderings,
    preview_experiment_matrix,
    validate_risk_estimator_causally,
    validation_report_to_csv,
)

__all__ = [
    "BENCHMARK_REGISTRY",
    "BenchmarkDefinition",
    "EvaluationMatrix",
    "ExperimentMatrixSpec",
    "RESEARCH_QUESTIONS",
    "SequentialEvaluationResult",
    "aggregate_seed_values",
    "analyze_failures",
    "apply_holm_bonferroni",
    "build_research_report",
    "build_validation_report",
    "generate_benchmark_data",
    "generate_task_orderings",
    "get_benchmark",
    "list_benchmarks",
    "paired_comparison",
    "preview_experiment_matrix",
    "report_to_csv",
    "run_protocol_contract",
    "validate_fair_comparison",
    "validate_risk_estimator_causally",
    "validation_report_to_csv",
]
