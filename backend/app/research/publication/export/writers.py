"""Vector (PDF/SVG), PNG, CSV, JSON provenance, Markdown & LaTeX writers."""

import csv
import json
from pathlib import Path
from typing import Any

from matplotlib.figure import Figure

from app.research.publication.schemas.provenance import FigureProvenance


def write_json(path: Path, payload: dict[str, Any]) -> str:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2, sort_keys=False), encoding="utf-8")
    return str(path)


def write_csv_rows(path: Path, headers: list[str], rows: list[list[Any]]) -> str:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as fh:
        writer = csv.writer(fh)
        writer.writerow(headers)
        for row in rows:
            writer.writerow(["" if v is None else v for v in row])
    return str(path)


def escape_latex(text: Any) -> str:
    s = "" if text is None else str(text)
    replacements = [
        ("\\", r"\textbackslash{}"),
        ("&", r"\&"),
        ("%", r"\%"),
        ("$", r"\$"),
        ("#", r"\#"),
        ("_", r"\_"),
        ("{", r"\{"),
        ("}", r"\}"),
        ("~", r"\textasciitilde{}"),
        ("^", r"\textasciicircum{}"),
    ]
    for old, new in replacements:
        s = s.replace(old, new)
    return s


def write_markdown_table(
    path: Path,
    *,
    title: str,
    caption: str,
    headers: list[str],
    rows: list[list[Any]],
) -> str:
    path.parent.mkdir(parents=True, exist_ok=True)
    lines = [
        f"# {title}",
        "",
        f"*{caption}*",
        "",
        "| " + " | ".join(headers) + " |",
        "| " + " | ".join(["---"] * len(headers)) + " |",
    ]
    for row in rows:
        rendered = ["—" if v is None else str(v) for v in row]
        lines.append("| " + " | ".join(rendered) + " |")
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return str(path)


def write_latex_table(
    path: Path,
    *,
    caption: str,
    label: str,
    headers: list[str],
    rows: list[list[Any]],
    alignments: str | None = None,
) -> str:
    path.parent.mkdir(parents=True, exist_ok=True)
    col_spec = alignments if alignments else ("l" + "r" * max(0, len(headers) - 1))
    lines = [
        r"\begin{table}[htbp]",
        r"\centering",
        f"\\caption{{{escape_latex(caption)}}}",
        f"\\label{{{escape_latex(label)}}}",
        f"\\begin{{tabular}}{{{col_spec}}}",
        r"\toprule",
        " & ".join(escape_latex(h) for h in headers) + r" \\",
        r"\midrule",
    ]
    for row in rows:
        rendered = ["--" if v is None else escape_latex(v) for v in row]
        lines.append(" & ".join(rendered) + r" \\")
    lines.extend([r"\bottomrule", r"\end{tabular}", r"\end{table}", ""])
    path.write_text("\n".join(lines), encoding="utf-8")
    return str(path)


def save_figure_bundle(
    fig: Figure,
    *,
    output_dir: Path,
    stem: str,
    provenance: FigureProvenance,
    csv_headers: list[str] | None = None,
    csv_rows: list[list[Any]] | None = None,
) -> dict[str, str]:
    """Save PDF, SVG, 300-DPI PNG, optional underlying CSV, and provenance JSON."""
    output_dir.mkdir(parents=True, exist_ok=True)
    pdf_path = output_dir / f"{stem}.pdf"
    svg_path = output_dir / f"{stem}.svg"
    png_path = output_dir / f"{stem}.png"

    fig.savefig(pdf_path, format="pdf", bbox_inches="tight")
    fig.savefig(svg_path, format="svg", bbox_inches="tight")
    fig.savefig(png_path, format="png", dpi=300, bbox_inches="tight")

    outputs: dict[str, str] = {
        "pdf": pdf_path.name,
        "svg": svg_path.name,
        "png": png_path.name,
    }
    if csv_headers is not None and csv_rows is not None:
        csv_path = output_dir / f"{stem}_data.csv"
        write_csv_rows(csv_path, csv_headers, csv_rows)
        outputs["csv"] = csv_path.name

    meta_dict = provenance.to_dict()
    meta_dict["output_files"] = outputs
    meta_path = output_dir / f"{stem}_provenance.json"
    write_json(meta_path, meta_dict)
    outputs["provenance"] = meta_path.name
    return outputs
