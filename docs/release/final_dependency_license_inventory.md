# Final Dependency & Third-Party License Inventory

> **Audit Date:** 2026-12-30  
> **Disclaimer:** Extracted directly from installed `backend/.venv` (`importlib.metadata`) and `package-lock.json` / `node_modules/`. **Not legal advice.** Review with qualified legal counsel before commercial distribution or static binary bundling.

## Executive Summary
- **Python packages audited:** `57` (`18` direct, `39` transitive)
- **Frontend packages audited:** `327` (`24` direct, `303` transitive)
- **Copyleft / Weak-Copyleft / Special Licenses Flagged:**
  - **`psycopg` `3.3.11` & `psycopg-binary` `3.3.11` (`LGPL-3.0-only`, direct Python):** Dynamic import in source-only repositories is normally compatible with MIT/Apache-2.0. **If statically bundling binaries, installers, or commercial containers**, verify LGPL-3.0 relinking/source-offer compliance.
  - **`certifi` `2026.11.20` (`MPL-2.0`, transitive Python):** File-level weak copyleft; compatible when used unmodified.
  - **`lightningcss` + 11 platform binaries `1.33.0` (`MPL-2.0`, transitive build-time Frontend via `@tailwindcss/vite`):** File-level weak copyleft; build tool only, not bundled into browser runtime JS.
  - **`@fontsource/inter` `5.3.2` & `@fontsource/jetbrains-mono` `5.3.1` (`OFL-1.1`, direct Frontend):** Self-hosted fonts; preserve license notices, do not sell font files standalone.
  - **`torch` `2.16.0+cpu` (direct Python):** Multi-license (`Apache-2.0 AND Apache-2.0 WITH LLVM-exception AND BSD-2-Clause AND BSD-3-Clause AND BSL-1.0 AND ISC AND MIT AND Zlib`).
- **GPL-only / AGPL / UNLICENSED / UNKNOWN:** **`0`** detected in either ecosystem.

## Owner-Confirmed Distribution Model (`v0.1.0-alpha`)
- **Distribution model:** **`SOURCE-ONLY`** (confirmed by project owner **Rameez Shaik** on 2027-01-01).
- **No bundled dependencies:** This release distributes **no** bundled `psycopg`/`psycopg-binary` wheels, installers, Docker/container images, or binary dependency packages.
- **User installation:** Users install Python and frontend dependencies directly from upstream registries (`pip` / `npm`) under each package's own license.
- **Future binary redistribution (separate review required):** Any future release that ships containers, installers, or bundled dependency binaries must undergo a dedicated compliance review covering **`LGPL-3.0-only`** (`psycopg`/`psycopg-binary`), **`MPL-2.0`** (`certifi`, `lightningcss`), **`OFL-1.1`** (`@fontsource/*`), and composite multi-license **`torch`** notices/relinking rules.

## Why `psycopg` Is Installed & Distribution Details
- Declared in `backend/requirements.txt` as `psycopg[binary]>=3.2.0,<4.0.0` (standard PostgreSQL 3 driver for SQLAlchemy 2.0).
- **Not silently replaced:** replacing `psycopg` would require modifying the documented PostgreSQL backend stack. Note: `psycopg[binary]` wheels include prebuilt libpq; if strict LGPL avoidance is ever needed for binary redistribution, evaluate upstream pure-source/system `libpq` packaging with legal counsel.

## Python Packages (Direct & Transitive — `backend/.venv`)

| Package | Version | Type | License | Compliance Note |
| --- | --- | --- | --- | --- |
| `alembic` | `1.20.1` | direct | `MIT` |  |
| `annotated-doc` | `0.0.7` | transitive | `MIT` |  |
| `annotated-types` | `0.8.0` | transitive | `MIT` |  |
| `anyio` | `4.16.0` | transitive | `MIT` |  |
| `certifi` | `2026.11.20` | transitive | `Mozilla Public License 2.0 (MPL 2.0)` | Weak copyleft (file-level, ok unmodified) |
| `click` | `8.5.1` | transitive | `BSD-3-Clause` |  |
| `colorama` | `0.4.6` | transitive | `BSD License` |  |
| `contourpy` | `1.4.0` | transitive | `BSD-3-Clause` |  |
| `cycler` | `0.12.1` | transitive | `BSD License` |  |
| `fastapi` | `0.168.5` | direct | `MIT` |  |
| `filelock` | `4.6.1` | transitive | `MIT` |  |
| `fonttools` | `4.69.1` | transitive | `MIT` |  |
| `fsspec` | `2026.9.0` | transitive | `BSD-3-Clause` |  |
| `h11` | `0.16.0` | transitive | `MIT License` |  |
| `httpcore` | `1.0.9` | transitive | `BSD-3-Clause` |  |
| `httptools` | `0.9.0` | transitive | `MIT` |  |
| `httpx` | `0.29.0` | direct | `BSD-3-Clause` |  |
| `idna` | `3.22` | transitive | `BSD-3-Clause` |  |
| `iniconfig` | `2.3.1` | transitive | `MIT` |  |
| `Jinja2` | `3.1.6` | transitive | `BSD License` |  |
| `kiwisolver` | `1.5.1` | transitive | `BSD License` |  |
| `Mako` | `1.4.3` | transitive | `MIT` |  |
| `MarkupSafe` | `3.0.4` | transitive | `BSD-3-Clause` |  |
| `matplotlib` | `3.11.2` | direct | `Python Software Foundation License` |  |
| `mpmath` | `1.3.0` | transitive | `BSD License` |  |
| `networkx` | `3.7` | transitive | `BSD-3-Clause` |  |
| `numpy` | `2.6.0` | direct | `BSD-3-Clause AND 0BSD AND MIT AND CC0-1.0` |  |
| `opentelemetry-api` | `1.46.2` | transitive | `Apache-2.0` |  |
| `packaging` | `26.4` | transitive | `Apache-2.0 OR BSD-2-Clause` |  |
| `pandas` | `3.1.2` | direct | `BSD-3-Clause` |  |
| `pillow` | `13.0.0` | direct | `MIT-CMU` |  |
| `pip` | `25.3` | transitive | `MIT` |  |
| `pluggy` | `1.7.0` | transitive | `MIT License` |  |
| `psycopg` | `3.3.11` | direct | `LGPL-3.0-only` | Review if bundling binaries/containers |
| `psycopg-binary` | `3.3.11` | direct | `LGPL-3.0-only` | Review if bundling binaries/containers |
| `pydantic` | `2.14.4` | direct | `MIT` |  |
| `pydantic-settings` | `2.16.4` | direct | `MIT` |  |
| `pydantic_core` | `2.50.5` | transitive | `MIT` |  |
| `Pygments` | `2.21.1` | transitive | `BSD-2-Clause` |  |
| `pyparsing` | `3.3.4` | transitive | `MIT` |  |
| `pytest` | `8.4.2` | direct | `MIT License` |  |
| `python-dateutil` | `4.0.0` | transitive | `BSD-3-Clause` |  |
| `python-dotenv` | `1.2.5` | direct | `BSD-3-Clause` |  |
| `python-multipart` | `0.0.37` | direct | `Apache-2.0` |  |
| `PyYAML` | `6.0.5` | transitive | `MIT License` |  |
| `scipy` | `1.18.1` | direct | `BSD License` |  |
| `setuptools` | `78.1.0` | transitive | `MIT License` |  |
| `SQLAlchemy` | `2.1.10` | direct | `MIT` |  |
| `starlette` | `1.11.2` | transitive | `BSD-3-Clause` |  |
| `sympy` | `1.14.0` | transitive | `BSD License` |  |
| `torch` | `2.16.0+cpu` | direct | `Apache-2.0 AND Apache-2.0 WITH LLVM-exception AND BSD-2-Clause AND BSD-3-Clause AND BSL-1.0 AND ISC AND MIT AND Zlib` | Multi-license; retain notices if redistributing |
| `typing-inspection` | `0.4.5` | transitive | `MIT` |  |
| `typing_extensions` | `4.16.0` | transitive | `PSF-2.0` |  |
| `tzdata` | `2026.6` | transitive | `Apache-2.0` |  |
| `uvicorn` | `0.58.0` | direct | `BSD-3-Clause` |  |
| `watchfiles` | `1.3.0` | transitive | `MIT License` |  |
| `websockets` | `17.4` | transitive | `BSD-3-Clause` |  |

## Frontend Direct Dependencies (`package.json`)

| Package | Version | Type | License | Compliance Note |
| --- | --- | --- | --- | --- |
| `@eslint/js` | `9.39.5` | direct | `MIT` |  |
| `@fontsource/inter` | `5.3.2` | direct | `OFL-1.1` | Preserve OFL-1.1 notice; no standalone font resale |
| `@fontsource/jetbrains-mono` | `5.3.1` | direct | `OFL-1.1` | Preserve OFL-1.1 notice; no standalone font resale |
| `@tailwindcss/vite` | `4.3.5` | direct | `MIT` |  |
| `@types/node` | `22.20.8` | direct | `MIT` |  |
| `@types/react` | `19.3.4` | direct | `MIT` |  |
| `@types/react-dom` | `19.3.0` | direct | `MIT` |  |
| `@vitejs/plugin-react` | `4.7.0` | direct | `MIT` |  |
| `@xyflow/react` | `13.1.0` | direct | `MIT` |  |
| `clsx` | `2.1.1` | direct | `MIT` |  |
| `eslint` | `9.39.5` | direct | `MIT` |  |
| `eslint-plugin-react-hooks` | `5.2.0` | direct | `MIT` |  |
| `eslint-plugin-react-refresh` | `0.4.26` | direct | `MIT` |  |
| `globals` | `16.5.0` | direct | `MIT` |  |
| `lucide-react` | `0.511.0` | direct | `ISC` |  |
| `react` | `19.3.1` | direct | `MIT` |  |
| `react-dom` | `19.3.1` | direct | `MIT` |  |
| `react-router-dom` | `7.18.8` | direct | `MIT` |  |
| `recharts` | `3.11.3` | direct | `MIT` |  |
| `tailwind-merge` | `3.7.3` | direct | `MIT` |  |
| `tailwindcss` | `4.3.5` | direct | `MIT` |  |
| `typescript` | `5.8.3` | direct | `Apache-2.0` |  |
| `typescript-eslint` | `8.77.0` | direct | `MIT` |  |
| `vite` | `6.4.6` | direct | `MIT` |  |

## Frontend Transitive Dependencies Summary (`303` Packages)

| License Expression | Package Count | Review Note |
| --- | ---: | --- |
| `MIT` | 233 |  |
| `ISC` | 27 |  |
| `Apache-2.0` | 15 |  |
| `MPL-2.0` | 12 | Build-time `lightningcss` CSS engine (file-level weak copyleft) |
| `BSD-2-Clause` | 6 |  |
| `BlueOak-1.0.0` | 3 |  |
| `BSD-3-Clause` | 3 |  |
| `0BSD` | 1 |  |
| `Python-2.0` | 1 |  |
| `CC-BY-4.0` | 1 |  |
| `MIT AND ISC AND BSD-3-Clause` | 1 |  |

## Complete Frontend Transitive Inventory (`package-lock.json`)

| Package | Version | License |
| --- | --- | --- |
| `@babel/code-frame` | `7.29.20` | `MIT` |
| `@babel/compat-data` | `7.29.17` | `MIT` |
| `@babel/core` | `7.29.21` | `MIT` |
| `@babel/generator` | `7.29.21` | `MIT` |
| `@babel/helper-compilation-targets` | `7.29.17` | `MIT` |
| `@babel/helper-globals` | `7.29.17` | `MIT` |
| `@babel/helper-module-imports` | `7.29.17` | `MIT` |
| `@babel/helper-module-transforms` | `7.29.20` | `MIT` |
| `@babel/helper-plugin-utils` | `7.29.17` | `MIT` |
| `@babel/helper-string-parser` | `7.29.20` | `MIT` |
| `@babel/helper-validator-identifier` | `7.29.20` | `MIT` |
| `@babel/helper-validator-option` | `7.29.17` | `MIT` |
| `@babel/helpers` | `7.29.20` | `MIT` |
| `@babel/parser` | `7.29.21` | `MIT` |
| `@babel/plugin-transform-react-jsx-self` | `7.29.7` | `MIT` |
| `@babel/plugin-transform-react-jsx-source` | `7.29.7` | `MIT` |
| `@babel/template` | `7.29.17` | `MIT` |
| `@babel/traverse` | `7.29.20` | `MIT` |
| `@babel/types` | `7.29.20` | `MIT` |
| `@esbuild/aix-ppc64` | `0.25.12` | `MIT` |
| `@esbuild/android-arm` | `0.25.12` | `MIT` |
| `@esbuild/android-arm64` | `0.25.12` | `MIT` |
| `@esbuild/android-x64` | `0.25.12` | `MIT` |
| `@esbuild/darwin-arm64` | `0.25.12` | `MIT` |
| `@esbuild/darwin-x64` | `0.25.12` | `MIT` |
| `@esbuild/freebsd-arm64` | `0.25.12` | `MIT` |
| `@esbuild/freebsd-x64` | `0.25.12` | `MIT` |
| `@esbuild/linux-arm` | `0.25.12` | `MIT` |
| `@esbuild/linux-arm64` | `0.25.12` | `MIT` |
| `@esbuild/linux-ia32` | `0.25.12` | `MIT` |
| `@esbuild/linux-loong64` | `0.25.12` | `MIT` |
| `@esbuild/linux-mips64el` | `0.25.12` | `MIT` |
| `@esbuild/linux-ppc64` | `0.25.12` | `MIT` |
| `@esbuild/linux-riscv64` | `0.25.12` | `MIT` |
| `@esbuild/linux-s390x` | `0.25.12` | `MIT` |
| `@esbuild/linux-x64` | `0.25.12` | `MIT` |
| `@esbuild/netbsd-arm64` | `0.25.12` | `MIT` |
| `@esbuild/netbsd-x64` | `0.25.12` | `MIT` |
| `@esbuild/openbsd-arm64` | `0.25.12` | `MIT` |
| `@esbuild/openbsd-x64` | `0.25.12` | `MIT` |
| `@esbuild/openharmony-arm64` | `0.25.12` | `MIT` |
| `@esbuild/sunos-x64` | `0.25.12` | `MIT` |
| `@esbuild/win32-arm64` | `0.25.12` | `MIT` |
| `@esbuild/win32-ia32` | `0.25.12` | `MIT` |
| `@esbuild/win32-x64` | `0.25.12` | `MIT` |
| `@eslint-community/eslint-utils` | `4.10.1` | `MIT` |
| `eslint-visitor-keys` | `3.4.3` | `Apache-2.0` |
| `@eslint-community/regexpp` | `4.12.4` | `MIT` |
| `@eslint/config-array` | `0.21.2` | `Apache-2.0` |
| `@eslint/config-helpers` | `0.4.2` | `Apache-2.0` |
| `@eslint/core` | `0.17.0` | `Apache-2.0` |
| `@eslint/eslintrc` | `3.3.7` | `MIT` |
| `globals` | `14.0.0` | `MIT` |
| `@eslint/object-schema` | `2.1.7` | `Apache-2.0` |
| `@eslint/plugin-kit` | `0.4.1` | `Apache-2.0` |
| `@humanfs/core` | `0.19.2` | `Apache-2.0` |
| `@humanfs/node` | `0.16.8` | `Apache-2.0` |
| `@humanfs/types` | `0.15.0` | `Apache-2.0` |
| `@humanwhocodes/module-importer` | `1.0.1` | `Apache-2.0` |
| `@humanwhocodes/retry` | `0.4.3` | `Apache-2.0` |
| `@isaacs/nonrecursive-glob-match` | `1.1.13` | `BlueOak-1.0.0` |
| `@jridgewell/gen-mapping` | `0.3.13` | `MIT` |
| `@jridgewell/remapping` | `2.3.5` | `MIT` |
| `@jridgewell/resolve-uri` | `3.1.3` | `MIT` |
| `@jridgewell/sourcemap-codec` | `1.6.0` | `MIT` |
| `@jridgewell/trace-mapping` | `0.3.31` | `MIT` |
| `@reduxjs/toolkit` | `2.17.0` | `MIT` |
| `reselect` | `5.4.0` | `MIT` |
| `@rolldown/pluginutils` | `1.0.0-beta.27` | `MIT` |
| `@rollup/rollup-android-arm-eabi` | `4.71.1` | `MIT` |
| `@rollup/rollup-android-arm64` | `4.71.1` | `MIT` |
| `@rollup/rollup-android-x64` | `4.71.1` | `MIT` |
| `@rollup/rollup-darwin-arm64` | `4.71.1` | `MIT` |
| `@rollup/rollup-darwin-x64` | `4.71.1` | `MIT` |
| `@rollup/rollup-freebsd-arm64` | `4.71.1` | `MIT` |
| `@rollup/rollup-freebsd-x64` | `4.71.1` | `MIT` |
| `@rollup/rollup-linux-arm-gnueabihf` | `4.71.1` | `MIT` |
| `@rollup/rollup-linux-arm-musleabihf` | `4.71.1` | `MIT` |
| `@rollup/rollup-linux-arm64-gnu` | `4.71.1` | `MIT` |
| `@rollup/rollup-linux-arm64-musl` | `4.71.1` | `MIT` |
| `@rollup/rollup-linux-loong64-gnu` | `4.71.1` | `MIT` |
| `@rollup/rollup-linux-loong64-musl` | `4.71.1` | `MIT` |
| `@rollup/rollup-linux-ppc64-gnu` | `4.71.1` | `MIT` |
| `@rollup/rollup-linux-ppc64-musl` | `4.71.1` | `MIT` |
| `@rollup/rollup-linux-riscv64-gnu` | `4.71.1` | `MIT` |
| `@rollup/rollup-linux-riscv64-musl` | `4.71.1` | `MIT` |
| `@rollup/rollup-linux-s390x-gnu` | `4.71.1` | `MIT` |
| `@rollup/rollup-linux-x64-gnu` | `4.71.1` | `MIT` |
| `@rollup/rollup-linux-x64-musl` | `4.71.1` | `MIT` |
| `@rollup/rollup-openbsd-x64` | `4.71.1` | `MIT` |
| `@rollup/rollup-openharmony-arm64` | `4.71.1` | `MIT` |
| `@rollup/rollup-win32-arm64-msvc` | `4.71.1` | `MIT` |
| `@rollup/rollup-win32-ia32-msvc` | `4.71.1` | `MIT` |
| `@rollup/rollup-win32-x64-gnu` | `4.71.1` | `MIT` |
| `@rollup/rollup-win32-x64-msvc` | `4.71.1` | `MIT` |
| `@standard-schema/spec` | `1.1.0` | `MIT` |
| `@standard-schema/utils` | `0.3.0` | `MIT` |
| `@tailwindcss/node` | `4.3.5` | `MIT` |
| `@tailwindcss/oxide` | `4.3.5` | `MIT` |
| `@tailwindcss/oxide-android-arm64` | `4.3.5` | `MIT` |
| `@tailwindcss/oxide-darwin-arm64` | `4.3.5` | `MIT` |
| `@tailwindcss/oxide-darwin-x64` | `4.3.5` | `MIT` |
| `@tailwindcss/oxide-freebsd-x64` | `4.3.5` | `MIT` |
| `@tailwindcss/oxide-linux-arm-gnueabihf` | `4.3.5` | `MIT` |
| `@tailwindcss/oxide-linux-arm64-gnu` | `4.3.5` | `MIT` |
| `@tailwindcss/oxide-linux-arm64-musl` | `4.3.5` | `MIT` |
| `@tailwindcss/oxide-linux-x64-gnu` | `4.3.5` | `MIT` |
| `@tailwindcss/oxide-linux-x64-musl` | `4.3.5` | `MIT` |
| `@tailwindcss/oxide-wasm32-wasi` | `4.3.5` | `MIT` |
| `@emnapi/core` | `1.11.3` | `MIT` |
| `@emnapi/runtime` | `1.11.3` | `MIT` |
| `@emnapi/wasi-threads` | `1.2.3` | `MIT` |
| `@napi-rs/wasm-runtime` | `1.2.2` | `MIT` |
| `@tybys/wasm-util` | `0.10.3` | `MIT` |
| `tslib` | `2.8.1` | `0BSD` |
| `@tailwindcss/oxide-win32-arm64-msvc` | `4.3.5` | `MIT` |
| `@tailwindcss/oxide-win32-x64-msvc` | `4.3.5` | `MIT` |
| `@types/babel__core` | `7.20.5` | `MIT` |
| `@types/babel__generator` | `7.27.1` | `MIT` |
| `@types/babel__template` | `7.4.4` | `MIT` |
| `@types/babel__traverse` | `7.28.0` | `MIT` |
| `@types/d3-array` | `3.2.2` | `MIT` |
| `@types/d3-color` | `3.1.3` | `MIT` |
| `@types/d3-drag` | `3.0.7` | `MIT` |
| `@types/d3-ease` | `3.0.2` | `MIT` |
| `@types/d3-interpolate` | `3.0.4` | `MIT` |
| `@types/d3-path` | `3.1.1` | `MIT` |
| `@types/d3-scale` | `4.0.9` | `MIT` |
| `@types/d3-selection` | `3.0.14` | `MIT` |
| `@types/d3-shape` | `3.2.0` | `MIT` |
| `@types/d3-time` | `3.0.4` | `MIT` |
| `@types/d3-timer` | `3.0.2` | `MIT` |
| `@types/d3-transition` | `3.0.9` | `MIT` |
| `@types/d3-zoom` | `3.0.9` | `MIT` |
| `@types/estree` | `1.0.11` | `MIT` |
| `@types/json-schema` | `7.0.15` | `MIT` |
| `@typescript-eslint/eslint-plugin` | `8.77.0` | `MIT` |
| `ignore` | `7.0.18` | `MIT` |
| `@typescript-eslint/parser` | `8.77.0` | `MIT` |
| `@typescript-eslint/project-service` | `8.77.0` | `MIT` |
| `@typescript-eslint/scope-manager` | `8.77.0` | `MIT` |
| `@typescript-eslint/tsconfig-utils` | `8.77.0` | `MIT` |
| `@typescript-eslint/type-utils` | `8.77.0` | `MIT` |
| `@typescript-eslint/types` | `8.77.0` | `MIT` |
| `@typescript-eslint/typescript-estree` | `8.77.0` | `MIT` |
| `balanced-match` | `4.0.4` | `MIT` |
| `brace-expansion` | `5.1.6` | `MIT` |
| `minimatch` | `11.0.28` | `BlueOak-1.0.0` |
| `semver` | `7.8.6` | `ISC` |
| `@typescript-eslint/utils` | `8.77.0` | `MIT` |
| `@typescript-eslint/visitor-keys` | `8.77.0` | `MIT` |
| `eslint-visitor-keys` | `5.0.1` | `Apache-2.0` |
| `@xyflow/system` | `1.0.2` | `MIT` |
| `acorn` | `8.19.2` | `MIT` |
| `acorn-jsx` | `5.3.2` | `MIT` |
| `ajv` | `6.15.1` | `MIT` |
| `ansi-styles` | `4.3.0` | `MIT` |
| `argparse` | `2.0.1` | `Python-2.0` |
| `balanced-match` | `1.0.2` | `MIT` |
| `baseline-browser-mapping` | `2.11.46` | `Apache-2.0` |
| `brace-expansion` | `1.1.22` | `MIT` |
| `browserslist` | `4.30.0` | `MIT` |
| `callsites` | `3.1.0` | `MIT` |
| `caniuse-lite` | `1.0.30001835` | `CC-BY-4.0` |
| `chalk` | `4.1.2` | `MIT` |
| `classcat` | `5.0.5` | `MIT` |
| `color-convert` | `2.0.1` | `MIT` |
| `color-name` | `1.1.4` | `MIT` |
| `concat-map` | `0.0.1` | `MIT` |
| `convert-source-map` | `2.0.0` | `MIT` |
| `cookie` | `1.1.1` | `MIT` |
| `cross-spawn` | `7.1.2` | `MIT` |
| `csstype` | `3.2.4` | `MIT` |
| `d3-array` | `3.2.5` | `ISC` |
| `d3-color` | `3.1.1` | `ISC` |
| `d3-dispatch` | `3.0.2` | `ISC` |
| `d3-drag` | `3.0.1` | `ISC` |
| `d3-ease` | `3.0.2` | `BSD-3-Clause` |
| `d3-format` | `3.1.3` | `ISC` |
| `d3-interpolate` | `3.0.2` | `ISC` |
| `d3-path` | `3.1.1` | `ISC` |
| `d3-scale` | `4.0.3` | `ISC` |
| `d3-selection` | `3.0.1` | `ISC` |
| `d3-shape` | `3.2.1` | `ISC` |
| `d3-time` | `3.1.1` | `ISC` |
| `d3-time-format` | `4.1.1` | `ISC` |
| `d3-timer` | `3.0.2` | `ISC` |
| `d3-transition` | `3.0.2` | `ISC` |
| `d3-zoom` | `3.0.1` | `ISC` |
| `debug` | `4.4.3` | `MIT` |
| `decimal.js-light` | `2.5.1` | `MIT` |
| `deep-is` | `0.1.4` | `MIT` |
| `detect-libc` | `2.1.2` | `Apache-2.0` |
| `electron-to-chromium` | `1.5.515` | `ISC` |
| `enhanced-resolve` | `5.27.3` | `MIT` |
| `es-toolkit` | `1.54.0` | `MIT` |
| `esbuild` | `0.25.12` | `MIT` |
| `escalade` | `3.2.0` | `MIT` |
| `escape-string-regexp` | `4.0.0` | `MIT` |
| `eslint-scope` | `8.4.0` | `BSD-2-Clause` |
| `eslint-visitor-keys` | `4.2.1` | `Apache-2.0` |
| `espree` | `10.4.0` | `BSD-2-Clause` |
| `esquery` | `1.7.0` | `BSD-3-Clause` |
| `esrecurse` | `4.3.0` | `BSD-2-Clause` |
| `estraverse` | `5.3.0` | `BSD-2-Clause` |
| `esutils` | `2.0.3` | `BSD-2-Clause` |
| `eventemitter3` | `5.0.4` | `MIT` |
| `fast-deep-equal` | `3.1.5` | `MIT` |
| `fast-json-stable-stringify` | `2.1.0` | `MIT` |
| `fast-levenshtein` | `2.0.6` | `MIT` |
| `fdir` | `6.5.0` | `MIT` |
| `file-entry-cache` | `8.0.0` | `MIT` |
| `find-up` | `5.0.0` | `MIT` |
| `flat-cache` | `4.0.1` | `MIT` |
| `flatted` | `3.6.1` | `ISC` |
| `fsevents` | `2.3.3` | `MIT` |
| `gensync` | `1.0.0-beta.2` | `MIT` |
| `glob-parent` | `6.0.2` | `ISC` |
| `graceful-fs` | `4.2.12` | `BlueOak-1.0.0` |
| `has-flag` | `4.0.0` | `MIT` |
| `ignore` | `5.3.2` | `MIT` |
| `immer` | `11.2.26` | `MIT` |
| `import-fresh` | `3.3.1` | `MIT` |
| `imurmurhash` | `0.1.4` | `MIT` |
| `internmap` | `2.0.3` | `ISC` |
| `is-extglob` | `2.1.1` | `MIT` |
| `is-glob` | `4.0.3` | `MIT` |
| `isexe` | `2.0.0` | `ISC` |
| `jiti` | `2.7.0` | `MIT` |
| `js-tokens` | `4.0.0` | `MIT` |
| `js-yaml` | `4.3.3` | `MIT` |
| `jsesc` | `3.1.0` | `MIT` |
| `json-buffer` | `3.0.1` | `MIT` |
| `json-schema-traverse` | `0.4.1` | `MIT` |
| `json-stable-stringify-without-jsonify` | `1.0.1` | `MIT` |
| `json5` | `2.2.3` | `MIT` |
| `keyv` | `4.5.4` | `MIT` |
| `levn` | `0.4.1` | `MIT` |
| `lightningcss` | `1.33.0` | `MPL-2.0` |
| `lightningcss-android-arm64` | `1.33.0` | `MPL-2.0` |
| `lightningcss-darwin-arm64` | `1.33.0` | `MPL-2.0` |
| `lightningcss-darwin-x64` | `1.33.0` | `MPL-2.0` |
| `lightningcss-freebsd-x64` | `1.33.0` | `MPL-2.0` |
| `lightningcss-linux-arm-gnueabihf` | `1.33.0` | `MPL-2.0` |
| `lightningcss-linux-arm64-gnu` | `1.33.0` | `MPL-2.0` |
| `lightningcss-linux-arm64-musl` | `1.33.0` | `MPL-2.0` |
| `lightningcss-linux-x64-gnu` | `1.33.0` | `MPL-2.0` |
| `lightningcss-linux-x64-musl` | `1.33.0` | `MPL-2.0` |
| `lightningcss-win32-arm64-msvc` | `1.33.0` | `MPL-2.0` |
| `lightningcss-win32-x64-msvc` | `1.33.0` | `MPL-2.0` |
| `locate-path` | `6.0.0` | `MIT` |
| `lodash.merge` | `4.6.2` | `MIT` |
| `lru-cache` | `5.1.1` | `ISC` |
| `magic-string` | `1.5.3` | `MIT` |
| `minimatch` | `3.1.5` | `ISC` |
| `ms` | `2.1.3` | `MIT` |
| `nanoid` | `3.3.20` | `MIT` |
| `natural-compare` | `1.4.0` | `MIT` |
| `node-releases` | `2.0.71` | `MIT` |
| `optionator` | `0.9.4` | `MIT` |
| `p-limit` | `3.1.0` | `MIT` |
| `p-locate` | `5.0.0` | `MIT` |
| `parent-module` | `1.0.1` | `MIT` |
| `path-exists` | `4.0.0` | `MIT` |
| `path-key` | `3.1.1` | `MIT` |
| `picocolors` | `1.1.1` | `ISC` |
| `picomatch` | `4.0.7` | `MIT` |
| `postcss` | `8.5.35` | `MIT` |
| `prelude-ls` | `1.2.1` | `MIT` |
| `punycode` | `2.3.1` | `MIT` |
| `react-compiler-runtime` | `1.0.0` | `MIT` |
| `react-is` | `19.3.1` | `MIT` |
| `react-redux` | `9.3.3` | `MIT` |
| `react-refresh` | `0.17.0` | `MIT` |
| `react-router` | `7.18.8` | `MIT` |
| `redux` | `5.0.1` | `MIT` |
| `redux-thunk` | `3.1.0` | `MIT` |
| `reselect` | `5.2.0` | `MIT` |
| `resolve-from` | `4.0.0` | `MIT` |
| `rollup` | `4.71.1` | `MIT` |
| `scheduler` | `0.28.0` | `MIT` |
| `semver` | `6.3.2` | `ISC` |
| `set-cookie-parser` | `2.7.3` | `MIT` |
| `shebang-command` | `2.0.0` | `MIT` |
| `shebang-regex` | `3.0.0` | `MIT` |
| `source-map-js` | `1.3.0` | `BSD-3-Clause` |
| `strip-json-comments` | `3.1.1` | `MIT` |
| `supports-color` | `7.2.0` | `MIT` |
| `tapable` | `2.3.6` | `MIT` |
| `tiny-invariant` | `1.3.3` | `MIT` |
| `tinyglobby` | `0.2.17` | `MIT` |
| `ts-api-utils` | `2.5.0` | `MIT` |
| `type-check` | `0.4.0` | `MIT` |
| `undici-types` | `6.21.0` | `MIT` |
| `update-browserslist-db` | `1.4.1` | `MIT` |
| `uri-js` | `4.4.1` | `BSD-2-Clause` |
| `use-sync-external-store` | `1.7.0` | `MIT` |
| `victory-vendor` | `38.2.1` | `MIT AND ISC AND BSD-3-Clause` |
| `which` | `2.0.2` | `ISC` |
| `word-wrap` | `1.2.5` | `MIT` |
| `yallist` | `3.1.1` | `ISC` |
| `yocto-queue` | `0.1.0` | `MIT` |
| `zustand` | `5.1.1` | `MIT` |

## Non-Package Assets, Datasets & Models
- **Vector SVGs (`docs/assets/*.svg`):** Original artwork created for NEVERFORGET AI.
- **Screenshots (`docs/assets/screenshots/*.png`):** Original captures of the NEVERFORGET AI UI (`SYNTHETIC_DEMO` data).
- **Icons (`lucide-react`):** `ISC` license (permissive).
- **Demo CSV datasets (`examples/demo_run/datasets/`):** 100% synthetic Gaussian data generated deterministically by `benchmarks.py`.
- **Pretrained weights:** None bundled in repository.
- **Literature references:** Links/citations only; no copyrighted PDFs redistributed.

## Unresolved / Owner Review Items
1. Approve root `LICENSE` (Apache-2.0 recommended; see [license_decision.md](license_decision.md)).
2. Confirm distribution model (source-only Git repo vs. bundled binaries/Docker image) for `psycopg`/`psycopg-binary` (`LGPL-3.0-only`).
3. Confirm optional `pyarrow` (`>=18.0.0`, Apache-2.0, skipped on Python `3.14`) if Python `3.12`/`3.13` wheels are later shipped.
