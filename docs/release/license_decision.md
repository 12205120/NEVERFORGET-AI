# License Decision & Owner Approval Brief

> **Status:** **NO `LICENSE` FILE HAS BEEN CREATED.** Until the repository owner selects, approves, and commits an open-source license, **NEVERFORGET AI retains default copyright restrictions** and must **not** be described as open-source software.

## Side-by-Side Evaluation: MIT vs. Apache License 2.0

| Criterion | MIT License | Apache License 2.0 |
| --- | --- | --- |
| **Permissive commercial reuse** | Allowed | Allowed |
| **Redistribution & modification** | Allowed | Allowed (significant changes must be stated) |
| **Explicit patent grant & retaliation** | **None** | **Yes** — explicit patent license from contributors; terminates if a licensee sues for patent infringement |
| **Attribution requirements** | Retain copyright + license text | Retain copyright, license text, and `NOTICE` file (if provided) |
| **Trademark protection** | Silent | Explicitly does **not** grant trademark rights (protects `NEVERFORGET AI` name/logo) |
| **Compatibility with `LGPL-3.0-only` (`psycopg`)** | Dynamically imported: generally compatible | Explicitly recognized as **GPL-3.0 / LGPL-3.0 compatible** |
| **Compatibility with `MPL-2.0` (`certifi`, `lightningcss`)** | Compatible (file-level weak copyleft) | Compatible (file-level weak copyleft) |
| **Compatibility with `OFL-1.1` (`@fontsource/*`)** | Compatible (separate font license notices) | Compatible (separate font license notices) |
| **Ecosystem alignment** | Common for small web libraries | Standard for ML/research platforms (`PyTorch`, `TypeScript`, `Arrow`) |
| **Maintenance / legal overhead** | Minimal (short single-page text) | Slightly longer text; optional `NOTICE` file |

## Recommendation
**Recommended option:** **Apache License 2.0** — best match for an AI/ML research platform where contributors may implement algorithms/methods (`patent grant + trademark protection + explicit LGPL-3.0 compatibility + academic modification notice`).

**Acceptable alternative:** **MIT License** — if the owner strongly prefers the shortest permissive text and does not require explicit patent or trademark clauses.

## Owner Approval Block (Complete Manually Before Creating `LICENSE`)
- [ ] Approved license: `Apache-2.0` / `MIT` / `Other: __________`
- [ ] Copyright holder name: `____________________`
- [ ] Copyright year: `2026`
- [ ] Confirm ownership of all original code, SVG assets, screenshots, and documentation before adding `LICENSE`.
- [ ] Once approved, copy verbatim official text into root `LICENSE` (and optionally `NOTICE` for Apache-2.0), then update `README.md` license badge from `Pending Selection` to the approved license.
