# Apache-2.0 License Application Record

**Date:** 2026-12-30  
**Approved SPDX Identifier:** `Apache-2.0`  
**Owner Authorization:** Explicitly approved locally by the project owner (without legal copyright-holder name supplied yet).

---

## 1. Files Created
- [LICENSE](../../LICENSE) — complete, unmodified official Apache License, Version 2.0 text (`11,358` bytes, `202` lines, SHA-256 `cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30`).
- `docs/release/license_application_record.md` *(this record)*.

## 2. Files Modified
- [README.md](../../README.md) — updated license badge from `Pending Selection` to `Apache-2.0` and updated the `## License` section to distinguish project-owned materials (`Apache-2.0`) from separately licensed third-party dependencies, fonts, datasets, and models.
- [CONTRIBUTING.md](../../CONTRIBUTING.md) — updated `## Licensing` paragraph so it no longer contradicts the newly added root `LICENSE`.
- [DEVELOPMENT_LOG.md](../../DEVELOPMENT_LOG.md) — logged local Apache-2.0 license application.

*Note on package metadata:* Neither `package.json` nor `backend/pyproject.toml` contained a pre-existing `license` field, so neither file was modified. Owners may optionally add `"license": "Apache-2.0"` (`package.json`) and `license = "Apache-2.0"` (`backend/pyproject.toml`) before publishing packages.

## 3. Official License Source
- **URL:** `https://www.apache.org/licenses/LICENSE-2.0.txt`
- **Retrieved via:** `curl.exe -sSL https://www.apache.org/licenses/LICENSE-2.0.txt -o LICENSE`
- **Integrity check:** `11,358` bytes, `202` lines, canonical SHA-256 `cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30` (`Apache License / Version 2.0, January 2004 / http://www.apache.org/licenses/` through `END OF TERMS AND CONDITIONS` and untouched Appendix).

## 4. Verification Results
- Root `LICENSE` exists and contains complete unmodified Apache-2.0 text: **PASS**
- No invented copyright owner, organization, or year added: **PASS** (`Copyright [yyyy] [name of copyright owner]` preserved verbatim in the official Appendix)
- `README.md` references `Apache-2.0` and explicitly notes third-party licenses remain separate: **PASS**
- Third-party license inventories remain intact: **PASS** ([final_dependency_license_inventory.md](final_dependency_license_inventory.md), [third_party_licenses.md](../development/third_party_licenses.md))
- Internal documentation links validated across touched Markdown files: **PASS**
- Application code / tests / `psycopg` setup untouched: **PASS**

## 5. Copyright Attribution Status
- **Status:** **Pending owner decision.**
- No personal legal name, company name, organization, or unsupported copyright year was inserted into `LICENSE` or source headers.
- Git config username/email were **not** assumed to represent the legal copyright owner.
- **Owner Action:** Before public release or external package distribution, decide the exact legal copyright-holder attribution notice (e.g., for source-file headers or a separate attribution statement without altering the official `LICENSE` terms).

## 6. `NOTICE` Decision & Reasoning
- **Decision:** **No `NOTICE` file created.**
- **Reasoning:** The repository currently distributes project-owned source code and original assets only; no third-party Apache-2.0 source trees containing upstream `NOTICE` files are vendored into this repository. Installed dependencies (`torch`, `numpy`, `scipy`, `matplotlib`, `psycopg`, `@fontsource/*`, etc.) are fetched externally via `npm` / `pip`.
- **Caveat:** If the project later bundles dependencies into container images, desktop binaries, or redistribution archives, review upstream `NOTICE` files (especially multi-license `torch` and Apache-2.0 packages) and `LGPL-3.0-only` / `OFL-1.1` obligations before shipping.

## 7. Remaining Third-Party Compliance Questions
- **`psycopg` & `psycopg-binary` `3.3.11` (`LGPL-3.0-only`):** Unchanged in this task. Separate compliance review required before static bundling, container redistribution, or commercial packaging.
- **`certifi` `2026.11.20` & `lightningcss` `1.33.0` (`MPL-2.0`):** File-level weak copyleft; compliant when unmodified.
- **`@fontsource/inter` `5.3.2` & `@fontsource/jetbrains-mono` `5.3.1` (`OFL-1.1`):** Preserve font license notices; no standalone font resale.
- **`torch` `2.16.0+cpu`:** Composite multi-license (`Apache-2.0 AND Apache-2.0 WITH LLVM-exception AND BSD-2-Clause AND BSD-3-Clause AND BSL-1.0 AND ISC AND MIT AND Zlib`).
- **External user datasets / future pretrained weights:** Users remain responsible for verifying upstream licenses and privacy rights.

## 8. Final Git Status
- **`.git` exists:** **`False`** (no Git repository is initialized in this workspace).
- No `git init`, `git add`, commit, push, tag, release, or visibility change was performed.
- Therefore, no `git diff` is available from Git tooling; modified files are listed exhaustively in Section 2 above.
