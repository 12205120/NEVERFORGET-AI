# Table 2: Dataset and Task-Sequence Characteristics

*Verified configuration of the synthetic benchmark executed in phase39_validation_v1. Real-world benchmarks are pending.*

| Property | Value |
| --- | --- |
| Benchmark ID | synthetic_domain_il_heterogeneous_3task |
| Scenario | domain_incremental |
| Task Type | classification |
| Primary Metric (Direction) | accuracy (higher_is_better) |
| Input Dim / Output Dim | 4 / 2 |
| Task Names | het_t0, het_t1, het_t2 |
| Data Source | synthetic_deterministic_numpy |
| External Downloads | false |
| Default Model | simple_mlp {'hidden_dims': [32, 16]} |
| Default Schedule | epochs=10, batch=16, lr=0.015 |
