# Phase 4.5 — Final Citation & Bibliography Audit

**Audit Date:** 2026-12-30  
**Total Verified Entries:** **27 primary references** (`docs/research/publication/latex/references.bib` & `manuscript.md`).

---

## 1. Verification Status Summary

- **27 / 27 entries** have verified titles, author lists, venues, years, and stable identifiers (DOI / arXiv / PMLR / CVF) confirmed via live web search in Phases 4.2 & 4.5.
- **Newly Pinned in Phase 4.5:**
  - **Smith et al. (2024), *Adaptive Memory Replay for Continual Learning*:** confirmed **`arXiv:2404.12526`**, CVPR 2024 Workshops (`CLCV`), **pp. 3605–3615**, direct URL: `https://openaccess.thecvf.com/content/CVPR2024W/CLCV/html/Smith_Adaptive_Memory_Replay_for_Continual_Learning_CVPRW_2024_paper.html`. *(Note: `references.bib` and `manuscript.md` still carry the generic CVF link — update those two lines before submission!)*
- **Prior Errors Caught & Fixed in Phase 4.2:**
  - **HAL** (`arXiv:2002.08165`): corrected `AAAI 2020` $\rightarrow$ **`AAAI 2021`**.
  - **De Lange et al.**: clarified Early Access `2021` vs print **`IEEE TPAMI 44(7), 3366–3385, 2022`**.
- **Excluded Unverified Leads:** Aggregator-only references (e.g., *DM-DAR*) were intentionally excluded pending primary PDF/DOI verification.

---

## 2. Fairness & Remaining Citation Caveats
- **Fairness of related-work representation:** Competing paradigms (MIR, AMR, ASER, CBRS, DER++, GEM, A-GEM, HAL, RM, OCS, iCaRL, GDumb) are described accurately without caricaturing them to inflate RAAMA.
- **Remaining action before submission:**
  1. Add `eprint = {2404.12526}` and `pages = {3605--3615}` to `smith2024adaptive` in `references.bib` and update Ref #23 in `manuscript.md`.
  2. Perform **full-text PDF checks** (not just abstracts/metadata) for any method whose exact algorithmic equation or reported benchmark number is cited verbatim in the final paper.
  3. Add newer 2023–2026 fixed-budget continual-learning replay papers once the target venue is chosen.
