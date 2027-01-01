# Dataset Task Adapters & Data Leakage Protections (Phase 3.2)

## Supported Formats
- **CSV** (`classification`, `regression`)
- **JSON** (list of objects or `{"data": [...]}` for tabular `classification`/`regression`)
- **JSONL** (one JSON object per line for tabular `classification`/`regression`)
- Unsupported for Phase 3.2 tabular sequential adapters: `txt`, `parquet` (unless converted/registered with a supported schema), and multi-file image directories.

## Strict Data Leakage Protections
1. **Split first, fit second:** Rows are split deterministically (`numpy.random.default_rng(seed)`) into `train`, `val`, and `test` **before** fitting any preprocessing statistics.
2. **Train-only fitting (`FittedPreprocessor`):** Numeric imputation means, standardization mean/std, and categorical one-hot vocabularies are fitted **strictly on training rows only** (`fitted_on_split: "train_only"`).
3. **Transform-only evaluation:** Validation and final test splits are transformed using the frozen train-fitted statistics. Unseen categories follow the explicit `unknown_category_policy` (`ignore` or `error`).
4. **Target leakage guard:** Rejects any configuration where `target_column` appears inside `feature_columns`.
5. **Separated accessors (`TaskSplitBundle`):**
   - Training code uses `get_train_split()`, `get_val_split()`, and `get_test_features()` (no test labels!).
   - Final test labels are accessible **only** via `get_test_split_for_evaluation()` (reserved for Phase 3.7 evaluation matrix).

## Missing Values & Unsupported Configurations
- `missing_strategy="drop"` (explicitly reports `dropped_rows_by_split`), `"mean"` (numeric train-only mean imputation), or `"error"` (fails fast).
- Never silently drops incompatible columns or guesses missing target columns.
- Mixed regression + classification sequences and automatic dataset downloading are explicitly unsupported.
