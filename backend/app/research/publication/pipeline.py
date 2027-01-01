"""CLI-invocable deterministic pipeline generating all Phase 4.4 figures & tables."""

import argparse
import json
from pathlib import Path
from typing import Any

from app.research.publication.export.writers import write_json
from app.research.publication.figures.generators import generate_all_figures
from app.research.publication.tables.generators import generate_all_tables


def run_publication_pipeline(
    *,
    report_path: Path,
    figures_dir: Path,
    tables_dir: Path,
) -> dict[str, Any]:
    report = json.loads(report_path.read_text(encoding="utf-8"))
    generated_figs, pending_figs = generate_all_figures(report, figures_dir)
    generated_tables = generate_all_tables(report, tables_dir)

    manifest = {
        "source_report": str(report_path),
        "suite_id": report.get("suite_id"),
        "data_provenance": report.get("data_provenance"),
        "generated_figures": [
            {"figure_id": g.figure_id, "status": g.status, "files": g.files}
            for g in generated_figs
        ],
        "pending_figures": [p.to_dict() for p in pending_figs],
        "generated_tables": generated_tables,
    }
    write_json(figures_dir / "pipeline_manifest.json", manifest)
    return manifest


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate NEVERFORGET AI Phase 4.4 figures & tables.")
    parser.add_argument("--report", required=True, help="Path to phase39_report.json")
    parser.add_argument("--figures-dir", required=True, help="Output directory for figures")
    parser.add_argument("--tables-dir", required=True, help="Output directory for tables")
    args = parser.parse_args()
    manifest = run_publication_pipeline(
        report_path=Path(args.report),
        figures_dir=Path(args.figures_dir),
        tables_dir=Path(args.tables_dir),
    )
    print(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    main()
