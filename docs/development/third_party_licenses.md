# Licensing Audit & Third-Party Dependencies

> **Legal Disclaimer:** This document summarizes **observed package metadata** extracted directly from `node_modules/*/package.json` and Python `importlib.metadata` on **2026-12-30**. It is **not legal advice** and does **not** certify full legal compliance. Manual legal review is recommended before commercial distribution, static bundling, or redistributing third-party assets.

---

## 1. Repository License Status & Selection Analysis

- **Current root `LICENSE` file:** **Apache License 2.0 (`Apache-2.0`)**, `Copyright 2026-2027 Rameez Shaik` (official unmodified license terms; Appendix copyright line updated per owner instruction).
- **Confirmed `v0.1.0-alpha` distribution model:** **`SOURCE-ONLY`** — no bundled `psycopg`/`psycopg-binary`, installers, containers, or binary dependency packages. Users install dependencies themselves from `pip` / `npm`.
- **Source vs. binary redistribution:** Third-party packages retain their own licenses and are **not** relicensed under Apache-2.0. Future binary/container redistribution requires separate legal review of `LGPL-3.0-only` (`psycopg`/`psycopg-binary`), `MPL-2.0` (`certifi`/`lightningcss`), `OFL-1.1` (`@fontsource/*`), and multi-license `torch` obligations.

### Candidate License Comparison (for Owner Approval)

| Criterion | MIT | Apache License 2.0 | BSD 3-Clause |
| --- | --- | --- | --- |
| **Commercial reuse** | Allowed | Allowed | Allowed |
| **Attribution required** | Preserve copyright + license text | Preserve copyright + license + `NOTICE` if present | Preserve copyright + license text |
| **Patent grant** | None (implicit at best) | **Explicit patent grant & retaliation clause** | None (explicitly no endorsement) |
| **Redistribution & derivatives** | Allowed (permissive) | Allowed (must note significant changes) | Allowed (no name-endorsement clause) |
| **Compatibility with `LGPL-3.0-only` (`psycopg`)** | Dynamically imported: generally compatible | Explicitly GPL-3.0 / LGPL-3.0 compatible | Dynamically imported: generally compatible |
| **Ecosystem fit** | Very common for web/UI repos | Standard for ML/research repos (e.g., PyTorch, Arrow) | Common in scientific Python (`NumPy`, `SciPy`, `Pandas`) |

### Recommendation (Pending Owner Approval)
- **Recommended primary choice:** **Apache License 2.0** — strong fit for an AI/ML research platform because it provides an explicit **patent grant**, explicit **`LGPL-3.0`/`GPL-3.0` compatibility**, clear modification notices for academic forks, and aligns with major ML tooling (`PyTorch`, `TypeScript`).
- **Simpler alternative:** **MIT License** — if the owner prefers maximum brevity and minimal notice overhead without explicit patent clauses.

---

## 2. Direct Frontend Dependencies (`package.json` / `node_modules/`)

Audited directly from installed package manifests on `2026-12-30`:

### Runtime Dependencies
| Package | Installed Version | License | Notes |
| --- | --- | --- | --- |
| `@fontsource/inter` | `5.3.2` | `OFL-1.1` | SIL Open Font License 1.1 — permits embedding/distribution; do not sell font files standalone |
| `@fontsource/jetbrains-mono` | `5.3.1` | `OFL-1.1` | SIL Open Font License 1.1 — permits embedding/distribution; preserve font copyright |
| `@xyflow/react` | `13.1.0` | `MIT` | Permissive |
| `clsx` | `2.1.1` | `MIT` | Permissive |
| `lucide-react` | `0.511.0` | `ISC` | Permissive (MIT-equivalent icon set) |
| `react` | `19.3.1` | `MIT` | Permissive |
| `react-dom` | `19.3.1` | `MIT` | Permissive |
| `react-router-dom` | `7.18.8` | `MIT` | Permissive |
| `recharts` | `3.11.3` | `MIT` | Permissive |
| `tailwind-merge` | `3.7.3` | `MIT` | Permissive |

### Development Dependencies
| Package | Installed Version | License |
| --- | --- | --- |
| `@eslint/js` | `9.39.5` | `MIT` |
| `@tailwindcss/vite` | `4.3.5` | `MIT` |
| `@types/node` | `22.20.8` | `MIT` |
| `@types/react` | `19.3.4` | `MIT` |
| `@types/react-dom` | `19.3.0` | `MIT` |
| `@vitejs/plugin-react` | `4.7.0` | `MIT` |
| `eslint` | `9.39.5` | `MIT` |
| `eslint-plugin-react-hooks` | `5.2.0` | `MIT` |
| `eslint-plugin-react-refresh` | `0.4.26` | `MIT` |
| `globals` | `16.5.0` | `MIT` |
| `tailwindcss` | `4.3.5` | `MIT` |
| `typescript` | `5.8.3` | `Apache-2.0` |
| `typescript-eslint` | `8.77.0` | `MIT` |
| `vite` | `6.4.6` | `MIT` |

---

## 3. Direct Backend & ML Dependencies (`importlib.metadata`)

Audited directly from `backend/.venv` on `2026-12-30`:

| Package | Installed Version | License Metadata | Review Status |
| --- | --- | --- | --- |
| `fastapi` | `0.168.5` | `MIT` | Standard permissive |
| `uvicorn` | `0.58.0` | `BSD-3-Clause` | Standard permissive |
| `pydantic` | `2.14.4` | `MIT` | Standard permissive |
| `pydantic-settings` | `2.16.4` | `MIT` | Standard permissive |
| `python-dotenv` | `1.2.5` | `BSD-3-Clause` | Standard permissive |
| `python-multipart` | `0.0.37` | `Apache-2.0` | Standard permissive |
| `SQLAlchemy` | `2.1.10` | `MIT` | Standard permissive |
| `alembic` | `1.20.1` | `MIT` | Standard permissive |
| **`psycopg`** | **`3.3.11`** | **`LGPL-3.0-only`** | **Manual review flagged** *(see Section 4)* |
| **`psycopg-binary`** | **`3.3.11`** | **`LGPL-3.0-only`** | **Manual review flagged** *(see Section 4)* |
| `pytest` | `8.4.2` | `MIT` | Dev/test dependency |
| `httpx` | `0.29.0` | `BSD-3-Clause` | Dev/test dependency |
| `torch` | `2.16.0+cpu` | `Apache-2.0 AND Apache-2.0 WITH LLVM-exception AND BSD-2-Clause AND BSD-3-Clause AND BSL-1.0 AND ISC AND MIT AND Zlib` | Multi-license; review if redistributing binaries |
| `numpy` | `2.6.0` | `BSD-3-Clause AND 0BSD AND MIT AND CC0-1.0` | Standard permissive |
| `scipy` | `1.18.1` | `BSD License` | Standard permissive (review exact wheel NOTICE if bundling) |
| `pandas` | `3.1.2` | `BSD-3-Clause` | Standard permissive |
| `pillow` | `13.0.0` | `MIT-CMU` | Permissive (attribution notice) |
| `matplotlib` | `3.11.2` | `Python Software Foundation License` | Permissive (review bundled fonts/assets if redistributing) |

*Note: Optional `pyarrow` (`>=18.0.0`, conditional on Python `< 3.14`) is **not** installed in Python `3.14.2`.*

---

## 4. Items Flagged for Manual Review

1. **`psycopg` & `psycopg-binary` (`LGPL-3.0-only`):** Source-only Git repos that install `psycopg` via `pip` normally avoid copyleft propagation into original code, **but** statically bundled binaries, container images, or commercial distributions must verify LGPL-3.0 relinking/source-offer compliance.
2. **Transitive dependencies:** Only **direct** dependencies were audited above. Run dedicated transitive checks (e.g., `pip-licenses` and `license-checker`) before commercial redistribution.
3. **Fonts (`OFL-1.1`):** Self-hosted `@fontsource/inter` and `@fontsource/jetbrains-mono` require preserving license notices if bundled; do not sell font files standalone.
4. **Original Assets (`docs/assets/`):**
   - `banner.svg`, `system_architecture.svg`, `raama_workflow.svg` — original vector graphics authored for NEVERFORGET AI.
   - `docs/assets/screenshots/*.png` — original captures of the NEVERFORGET AI UI using synthetic demo data.
   - Publication figures (`docs/research/publication/figures/`) — generated by Matplotlib from synthetic Phase 3.9 reports.
5. **Datasets:**
   - Included demo CSVs (`examples/demo_run/datasets/demo_het_t{0,1,2}.csv`) are **100% synthetic Gaussian samples** generated deterministically by `benchmarks.py` (no external dataset rights involved).
   - Users uploading external datasets via `/datasets` are responsible for verifying their own dataset licenses and privacy obligations.
6. **Models & Pretrained Weights:**
   - No pretrained model weights are bundled in this repository.
   - Frontend catalog names (`ResNet-50`, `ViT-Base`, `BERT-Base`, etc.) are text reference metadata only — future loaders downloading third-party weights must document and respect upstream licenses (e.g., ImageNet/Hugging Face model cards).
7. **Literature References:** Bibliographic citations in `docs/research/publication/` link to primary papers; no copyrighted PDFs or full-text paper copies are redistributed in this repository.
