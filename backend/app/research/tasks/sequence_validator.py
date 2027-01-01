"""Strict sequential task-sequence validator enforcing scenario & provenance rules."""

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.models.dataset import Dataset, DatasetVersion
from app.models.sequential_task import SequentialTask, TaskSequenceMember
from app.models.task_sequence import TaskSequence
from app.research.core.abstractions import ContinualScenario
from app.research.tasks.adapters import TaskAdapterError, load_sequential_task_bundle


def validate_task_sequence_record(
    *,
    db: Session,
    settings: Settings,
    sequence: TaskSequence,
    load_data_checks: bool = True,
) -> dict[str, Any]:
    """
    Validate an ordered TaskSequence's formal TaskSequenceMember rows, dataset
    provenance, checksums, scenario compatibility, and leak-free preprocessing.
    """
    errors: list[str] = []
    warnings: list[str] = []
    task_reports: list[dict[str, Any]] = []
    provenance: list[dict[str, Any]] = []

    scenario_raw = (sequence.scenario or "").strip().lower()
    valid_scenarios = {s.value for s in ContinualScenario}
    if not scenario_raw:
        errors.append(
            f"Sequence scenario is required. Supported: {', '.join(sorted(valid_scenarios))}."
        )
    elif scenario_raw not in valid_scenarios:
        errors.append(
            f"Unsupported scenario '{scenario_raw}'. Supported: {', '.join(sorted(valid_scenarios))}."
        )

    members = list(
        db.execute(
            select(TaskSequenceMember)
            .where(TaskSequenceMember.sequence_id == sequence.id)
            .order_by(TaskSequenceMember.position.asc())
        )
        .scalars()
        .all()
    )

    if len(members) < 2:
        errors.append(
            f"Sequence requires at least 2 ordered formal tasks (currently {len(members)})."
        )

    # Check contiguous explicit ordering 0..N-1
    for expected_pos, member in enumerate(members):
        if member.position != expected_pos:
            errors.append(
                f"Non-contiguous task ordering detected: found position {member.position}, expected {expected_pos}."
            )

    seen_input_dims: set[int] = set()
    seen_task_types: set[str] = set()
    label_sets: list[tuple[str, set[str]]] = []
    seen_classes_global: set[str] = set()

    for member in members:
        task = db.get(SequentialTask, member.task_id)
        if task is None:
            errors.append(f"Task member at position {member.position} references missing task '{member.task_id}'.")
            continue

        ds = db.get(Dataset, task.dataset_id)
        dv = db.get(DatasetVersion, task.dataset_version_id)
        seen_task_types.add(task.task_type)

        prov_entry: dict[str, Any] = {
            "position": member.position,
            "task_id": str(task.id),
            "task_key": task.task_key,
            "task_name": task.name,
            "dataset_id": str(task.dataset_id),
            "dataset_name": ds.name if ds else None,
            "dataset_version_id": str(task.dataset_version_id),
            "version_number": dv.version_number if dv else None,
            "file_format": dv.file_format if dv else None,
            "checksum_sha256": dv.checksum_sha256 if dv else None,
        }
        provenance.append(prov_entry)

        if scenario_raw == ContinualScenario.CLASS_INCREMENTAL.value and task.task_type != "classification":
            errors.append(
                f"Task '{task.task_key}' has task_type='{task.task_type}', which is unsupported for class_incremental sequences."
            )

        if load_data_checks:
            try:
                bundle = load_sequential_task_bundle(
                    db=db,
                    settings=settings,
                    task=task,
                    sequence_seed=sequence.random_seed,
                )
                seen_input_dims.add(bundle.input_dim)
                if bundle.label_mapping is not None:
                    cls_set = set(bundle.label_mapping.keys())
                    label_sets.append((task.task_key, cls_set))
                    if scenario_raw == ContinualScenario.CLASS_INCREMENTAL.value:
                        overlap = seen_classes_global.intersection(cls_set)
                        if overlap:
                            errors.append(
                                f"class_incremental requires disjoint classes, but task '{task.task_key}' "
                                f"overlaps prior tasks on classes: {sorted(overlap)}."
                            )
                        seen_classes_global.update(cls_set)

                task_reports.append({"status": "valid", "error": None, **bundle.summary()})
            except TaskAdapterError as exc:
                errors.append(f"Task '{task.task_key}' failed validation: {exc}")
                task_reports.append(
                    {
                        "status": "invalid",
                        "task_id": str(task.id),
                        "task_key": task.task_key,
                        "error": str(exc),
                    }
                )
        else:
            task_reports.append(
                {
                    "status": "metadata_only",
                    "task_id": str(task.id),
                    "task_key": task.task_key,
                    "task_type": task.task_type,
                    "target_column": task.target_column,
                }
            )

    if len(seen_task_types) > 1:
        errors.append(
            f"Mixed task types {sorted(seen_task_types)} within one sequence are not supported in Phase 3.2."
        )

    if len(seen_input_dims) > 1:
        errors.append(
            f"Tasks produce inconsistent transformed feature dimensions {sorted(seen_input_dims)}. "
            "All tasks in a sequential model must share the same input dimension."
        )

    if scenario_raw == ContinualScenario.DOMAIN_INCREMENTAL.value and len(label_sets) >= 2:
        ref_key, ref_labels = label_sets[0]
        for t_key, cls_set in label_sets[1:]:
            if cls_set != ref_labels:
                errors.append(
                    f"domain_incremental requires a shared label space, but task '{t_key}' "
                    f"({sorted(cls_set)}) differs from task '{ref_key}' ({sorted(ref_labels)})."
                )

    if scenario_raw == ContinualScenario.TASK_INCREMENTAL.value and len(members) >= 2:
        warnings.append(
            "Task-incremental evaluation assumes task identity is supplied at inference time."
        )

    if sequence.random_seed is None:
        warnings.append("No sequence-level random_seed configured; defaulting to 42 for deterministic splits.")

    is_valid = len(errors) == 0
    return {
        "valid": is_valid,
        "validation_status": "valid" if is_valid else "invalid",
        "sequence_id": str(sequence.id),
        "sequence_version": sequence.sequence_version,
        "scenario": scenario_raw or None,
        "random_seed": sequence.random_seed,
        "task_count": len(members),
        "errors": errors,
        "warnings": warnings,
        "provenance": provenance,
        "task_reports": task_reports,
        "validated_at": datetime.now(timezone.utc).isoformat(),
    }
