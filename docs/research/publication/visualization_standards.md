# Phase 4.4 — Scientific Visualization Standards

**Module:** `backend/app/research/publication/visualization/style.py`  
**Backend:** Matplotlib `Agg` (`matplotlib 3.11.2`, deterministic headless vector/raster rendering).

---

## 1. Visual Design Principles
- **Canvas:** Pure white background (`#FFFFFF`), high-contrast dark spines (`#222222`, `0.8 pt`), light dashed gridlines (`#D9D9D9`, `0.5 pt`).
- **No chartjunk:** Zero gradients, zero drop shadows, zero 3D bars/pies, zero decorative neural-network artwork.
- **Typography:** `DejaVu Sans`, titles `9.5 pt` bold, labels `8.5 pt`, ticks `8.0 pt`, legends `7.5 pt`. Embedded TrueType fonts in PDF/PS (`pdf.fonttype = 42`, `svg.fonttype = "none"`).
- **Dimensions:** Sized for standard academic single/double-column widths (`7.0–7.6 in` wide multi-panel figures).
- **Resolution:** Vector **PDF** + vector **SVG** + **300 DPI PNG**.

---

## 2. Colorblind-Accessible & Grayscale-Safe Encoding (Okabe–Ito Palette)

| Algorithm | Display Label | Color (Hex) | Line Style | Marker | Bar Hatch |
|---|---|---|---|---|---|
| `naive_finetuning` | Naive Fine-tuning | `#595959` (dark gray) | `:` | `x` | `//` |
| `ewc_sep_100` | EWC (Separate, $\lambda=100$) | `#E69F00` (orange) | `-.` | `D` | `\\` |
| `lwf_T2_a0.5` | LwF ($T=2, \alpha=0.5$) | `#CC79A7` (reddish purple) | `--` | `^` | `xx` |
| `er_uniform_30` / `er_uniform` | Uniform Replay (ER) | `#0072B2` (blue) | `-` | `o` | *(solid)* |
| `er_reservoir_30` / `er_reservoir` | Reservoir Sampling | `#009E73` (bluish green) | `--` | `s` | `..` |
| `raama_risk_30` / `raama_risk` | RAAMA (Experimental) | `#D55E00` (vermilion) | `-` | `P` | `++` |

In Fig. 7 (Ablations), rows confounded by **Bug `C1`** (`update_freq_2`, `no_rebalancing`) use muted gray (`#B0B0B0`), `xx` hatching, and explicit `[C1!]` axis labels so readers cannot mistake them for valid controls.

---

## 3. Axis, Uncertainty & Significance Rules
- **Bar plots (`Fig. 4`, `Fig. 6`, `Fig. 8`):** Strictly **zero-based** y-axes (`0.0`).
- **Direction indicators:** Every metric subplot explicitly states `(↑ better)` or `(↓ better)`.
- **Error bars:** 95% Student-$t$ confidence intervals across independent seeds only (never treating within-seed repeats as independent samples).
- **Axis-range disclosure:** Fig. 5 (`[0.55, 0.85]`) and Fig. 7 panel A (`[0.55, 0.84]`) narrow the accuracy axis for CI legibility and explicitly disclose this in `provenance.json` alongside zero-based Fig. 4.
- **No significance stars without tests:** Significance symbols are never drawn from overlapping/non-overlapping error bars.
- **No interpolation of missing points:** Discrete markers connect adjacent measured budgets only.
