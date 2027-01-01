# Datasets Guide

The **Datasets** workspace (`/datasets`) manages local research datasets with checksum provenance, immutable versions, and safe deletion rules.

## Supported Formats & Limits
- **Registry Upload:** `CSV`, `JSON`, `JSONL`, `TXT`, and `Parquet` (default upload limit `50 MiB` via `DATASET_MAX_UPLOAD_BYTES`).
- **Preview Limit:** bounded to `50` rows per request (`DATASET_PREVIEW_MAX_ROWS`).
- **Sequential Training Adapters:** tabular **`CSV`, `JSON`, and `JSONL` only**. Image, NLP, and Parquet sequential loaders are not implemented yet.
- **Python 3.14 Note:** `pyarrow` is conditionally skipped on Python `3.14+` in `backend/requirements.txt`.

## Common Actions
1. **Upload a Dataset:** Click upload on `/datasets`, choose a file, supply name/description/type (`classification`, `regression`, `text`, `image`, or `other`). The backend validates size/format, computes a **SHA-256 checksum**, inspects metadata, and writes to `DATASET_STORAGE_DIR` (outside `public/`).
2. **Add an Immutable Version:** Upload a revised file under an existing dataset via `POST /api/v1/datasets/{dataset_id}/versions`. Previous versions remain preserved so older runs retain exact provenance.
3. **Preview Rows:** Inspect bounded previews (`GET /api/v1/datasets/{dataset_id}/preview`) before binding a dataset to a task sequence.
4. **Safe Deletion:** Deleting a dataset referenced by downstream records returns `409 Conflict` instead of breaking experiment history.

## Privacy & Storage Hygiene
- Uploaded datasets are stored locally on disk and excluded from Git via `.gitignore`.
- Do **not** upload sensitive, personal, or licensed datasets without proper authorization.
