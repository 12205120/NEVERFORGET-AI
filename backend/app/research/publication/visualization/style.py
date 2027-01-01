"""Restrained academic plotting style (white background, colorblind & grayscale safe).

Uses Okabe-Ito colorblind-accessible palette combined with distinct markers,
line styles, and hatch patterns so every figure stays legible in grayscale print.
"""

from typing import Any

import matplotlib

matplotlib.use("Agg", force=True)
import matplotlib.pyplot as plt


# Okabe-Ito colorblind-safe palette with paired grayscale-distinct line/marker/hatch encodings
ALGORITHM_STYLES: dict[str, dict[str, Any]] = {
    "naive_finetuning": {
        "label": "Naive Fine-tuning",
        "color": "#595959",  # Dark gray
        "linestyle": ":",
        "marker": "x",
        "hatch": "//",
    },
    "ewc_sep_100": {
        "label": "EWC (Separate, λ=100)",
        "color": "#E69F00",  # Okabe-Ito orange
        "linestyle": "-.",
        "marker": "D",
        "hatch": "\\\\",
    },
    "lwf_T2_a0.5": {
        "label": "LwF (T=2, α=0.5)",
        "color": "#CC79A7",  # Okabe-Ito reddish purple
        "linestyle": "--",
        "marker": "^",
        "hatch": "xx",
    },
    "er_uniform_30": {
        "label": "Uniform Replay (ER)",
        "color": "#0072B2",  # Okabe-Ito blue
        "linestyle": "-",
        "marker": "o",
        "hatch": "",
    },
    "er_uniform": {
        "label": "Uniform Replay (ER)",
        "color": "#0072B2",
        "linestyle": "-",
        "marker": "o",
        "hatch": "",
    },
    "er_reservoir_30": {
        "label": "Reservoir Sampling",
        "color": "#009E73",  # Okabe-Ito bluish green
        "linestyle": "--",
        "marker": "s",
        "hatch": "..",
    },
    "er_reservoir": {
        "label": "Reservoir Sampling",
        "color": "#009E73",
        "linestyle": "--",
        "marker": "s",
        "hatch": "..",
    },
    "raama_risk_30": {
        "label": "RAAMA (Experimental)",
        "color": "#D55E00",  # Okabe-Ito vermilion
        "linestyle": "-",
        "marker": "P",
        "hatch": "++",
    },
    "raama_risk": {
        "label": "RAAMA (Experimental)",
        "color": "#D55E00",
        "linestyle": "-",
        "marker": "P",
        "hatch": "++",
    },
}


def get_algorithm_style(alg_id: str) -> dict[str, Any]:
    return ALGORITHM_STYLES.get(
        alg_id,
        {
            "label": alg_id,
            "color": "#333333",
            "linestyle": "-",
            "marker": "o",
            "hatch": "",
        },
    )


def apply_publication_style() -> None:
    """Apply crisp academic Matplotlib defaults (zero gradients/shadows/3D)."""
    plt.rcParams.update(
        {
            "figure.facecolor": "white",
            "axes.facecolor": "white",
            "savefig.facecolor": "white",
            "axes.edgecolor": "#222222",
            "axes.linewidth": 0.8,
            "axes.grid": True,
            "grid.color": "#D9D9D9",
            "grid.linestyle": "--",
            "grid.linewidth": 0.5,
            "axes.axisbelow": True,
            "font.family": "DejaVu Sans",
            "font.size": 8.5,
            "axes.titlesize": 9.5,
            "axes.titleweight": "bold",
            "axes.labelsize": 8.5,
            "xtick.labelsize": 8.0,
            "ytick.labelsize": 8.0,
            "legend.fontsize": 7.5,
            "legend.frameon": True,
            "legend.edgecolor": "#CCCCCC",
            "legend.facecolor": "white",
            "pdf.fonttype": 42,
            "ps.fonttype": 42,
            "svg.fonttype": "none",
            "figure.dpi": 150,
            "savefig.dpi": 300,
        }
    )
