# Development Standards

## Frontend (React 19 + TypeScript + Vite)
- **Strict TypeScript:** `tsconfig.app.json` enforces `strict: true`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, and `noUncheckedSideEffectImports`.
- **Centralized API client:** All HTTP calls must go through `src/api/client.ts` (`apiRequest` / `getApiBaseUrl()`). Never scatter hardcoded backend URLs across components.
- **Design identity:** Preserve the locked **Midnight Research Lab** tokens (`src/styles/tokens.css`, `src/design-system/`), violet primary accent (`#9275FF`), and clear `DEMO DATA` vs measured provenance badges.
- **Formatting:** 2-space indentation, LF line endings (`.editorconfig`), zero `console.log` debugging left in source.

## Backend (Python 3.11+ + FastAPI + SQLAlchemy 2.0)
- **Layering:** Keep HTTP routing in `app/api/routes/`, Pydantic contracts in `app/schemas/`, DB queries in `app/repositories/`, orchestration/storage in `app/services/`, PyTorch runtime in `app/ml/`, and continual-learning logic in `app/research/`.
- **Tooling (`backend/pyproject.toml`):**
  - Formatting & linting: **Ruff** (`target-version = "py311"`, `line-length = 110`, rules `E, F, I, UP, B`).
  - Testing: **Pytest** across `tests`, `app/research/tests`, and `app/research/publication/tests`.
  - Typing: **MyPy** config provided (`warn_unused_ignores = true`, `ignore_missing_imports = true`).
- **Safety & Integrity:**
  - Always load PyTorch checkpoints with `weights_only=True`.
  - Fit preprocessing statistics strictly on training splits only.
  - Never substitute missing metrics (`None`) with `0.0`.
  - Never suppress negative or inconclusive experimental findings.
