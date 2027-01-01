# Research Documentation Hub

This directory organizes all scientific specifications, literature reviews, validation reports, audits, and manuscript drafts produced for **NEVERFORGET AI**.

> **Current Research Verdict (Phase 4.5):** **`Not ready` for academic submission.** All measured results come from exploratory synthetic tabular benchmarks ($\mathbb{R}^4$, CPU-only `torch 2.16.0+cpu`). **RAAMA** has **not** demonstrated statistically significant superiority over Uniform Experience Replay at $B = 30$.

## Key Entry Points
- **[RAAMA Overview](raama_overview.md)** — concise summary of the hypothesis, mechanism, exact Phase 3.9 results, and open defects (`C1`–`C4`).
- **[Literature Review](literature/adaptive_memory_allocation_review.md)** — replay & adaptive memory allocation positioning.
- **[Manuscript Draft](publication/manuscript.md)** — working technical manuscript + [Abstract](publication/abstract.md) + [LaTeX package](publication/latex/README.md).
- **[Figure Generation Guide](publication/figure_generation_guide.md)** — regenerate `fig1`, `fig2`, `fig4`–`fig8` and `table1`–`table6` from a Phase 3.9 JSON report.

## Algorithms
- [Naive Fine-tuning](algorithms/naive_finetuning.md)
- [Experience Replay](algorithms/experience_replay.md)
- [Elastic Weight Consolidation (EWC)](algorithms/ewc.md)
- [Learning without Forgetting (LwF)](algorithms/learning_without_forgetting.md)
- [Risk-Aware Adaptive Memory Allocation (RAAMA)](algorithms/risk_aware_adaptive_memory.md)

## Protocols & Metrics
- [Continual Learning Architecture](continual_learning_architecture.md)
- [Benchmark Protocol](benchmark_protocol.md)
- [Task Sequence Protocol](task_sequence_protocol.md)
- [Sequential Tasks](sequential_tasks.md)
- [Dataset Adapters](dataset_adapters.md)
- [Continual Learning Metrics](continual_learning_metrics.md) & [Metrics Definitions](metrics_definitions.md)
- [Evaluation Framework](evaluation_framework.md)
- [Fair Comparison Protocol](fair_comparison_protocol.md)
- [Statistical Analysis](statistical_analysis.md)

## Validation Reports (Phase 3.9)
- [Research Questions](validation/research_questions.md)
- [Experimental Design](validation/experimental_design.md)
- [Ablation Studies](validation/ablation_studies.md)
- [Robustness Analysis](validation/robustness_analysis.md)
- [Failure Analysis](validation/failure_analysis.md)
- [Final Validation Report](validation/final_validation_report.md)

## Audits & Publication Readiness (Phases 4.1–4.5)
- Phase 4.1 Audits: [Repository](publication/repository_audit.md) · [Algorithms](publication/algorithm_audit.md) · [Experimental Evidence](publication/experimental_evidence_audit.md) · [Reproducibility](publication/reproducibility_audit.md) · [Action Plan](publication/research_action_plan.md)
- Phase 4.2 Positioning: [Related Work](publication/related_work_review.md) · [Methods Comparison](publication/related_methods_comparison.md) · [Gap Analysis](publication/research_gap_analysis.md) · [Refined RQs](publication/refined_research_questions.md) · [Contribution Statement](publication/contribution_statement.md) · [Evidence Requirements](publication/evidence_requirements.md) · [Positioning](publication/research_positioning.md)
- Phase 4.5 Final Validation: [Algorithms](publication/final_algorithm_validation.md) · [Experiments](publication/final_experiment_validation.md) · [Statistics](publication/final_statistical_review.md) · [Citations](publication/final_citation_audit.md) · [Reproducibility Checklist](publication/reproducibility_package_checklist.md) · [Final Action Plan](publication/final_research_action_plan.md)

## Publication Tables (`publication/tables/`)
- [Table 1 — Algorithm Comparison](publication/tables/table1_algorithm_comparison.md)
- [Table 2 — Dataset Characteristics](publication/tables/table2_dataset_characteristics.md)
- [Table 3 — Memory Budget Sensitivity](publication/tables/table3_memory_budget_sensitivity.md)
- [Table 4 — Ablation Results](publication/tables/table4_ablation_results.md)
- [Table 5 — Computational Overhead](publication/tables/table5_computational_overhead.md)
- [Table 6 — Statistical Comparisons](publication/tables/table6_statistical_comparisons.md)
