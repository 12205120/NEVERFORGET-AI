# Security Notes & Known Limitations

> **IMPORTANT:** NEVERFORGET AI is designed as a **single-user local research workstation**, **not** a hardened multi-tenant production SaaS platform. Do **not** expose the FastAPI backend directly to the public internet without adding authentication, TLS termination, and hardened deployment controls.

## Verified Security Safeguards
- **No unsafe deserialization / code execution:** Repository scan confirmed zero `pickle.`, Python `eval(`, `exec(`, `shell=True`, `yaml.load(`, or `weights_only=False`. PyTorch checkpoints enforce `torch.load(..., weights_only=True)` (`checkpoint_manager.py`).
- **Path traversal & upload hygiene:** Managed dataset and checkpoint resolvers verify `Path.resolve().is_relative_to(allowed_root)` and enforce upload size limits (`DATASET_MAX_UPLOAD_BYTES = 50 MiB`).
- **CORS hardening:** `Settings.cors_origins_list` rejects wildcard `*`, sets `allow_credentials=False`, and restricts methods/headers (`main.py`).
- **Safe logging & error handling:** Request middleware logs method, path, status, and duration only (no headers/bodies). Unhandled exceptions return generic JSON without stack traces.
- **Secret hygiene:** Zero hardcoded passwords, API keys, or real tokens found in source code; browser state intentionally excludes external credentials.
- **Resource bounds:** `ML_MAX_EPOCHS`, `ML_MAX_BATCH_SIZE`, `ML_MAX_DATASET_SAMPLES`, and `MAX_CONCURRENT_RUNS` bound local compute exhaustion.
- **CI hygiene:** `.github/workflows/ci.yml` sets `permissions: contents: read` and exposes zero secrets.

## Known Security Limitations (Unresolved)
1. **No API authentication / authorization:** All endpoints are unauthenticated for local loopback use (`127.0.0.1`).
2. **No rate limiting or WAF:** Not intended for public exposure.
3. **Dataset privacy:** Local CSV/JSON/JSONL datasets are stored unencrypted on disk under `./storage/datasets` (excluded via `.gitignore`). Do not store sensitive PII/PHI without encryption and access controls.
4. **Local absolute paths in internal provenance files:** Historical Phase 4.4 provenance JSONs/guides reference local Windows paths (`C:\Users\DELL\...`); sanitize before publishing a public release tarball.
5. **No automated dependency vulnerability scan (e.g., `pip-audit` / `npm audit`) executed in this offline phase.**
6. **No `LICENSE` chosen yet:** Add an explicit open-source license before public redistribution.
