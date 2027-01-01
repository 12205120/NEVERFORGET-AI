"""Real classification and regression metrics computed from actual predictions."""

from typing import Any

import numpy as np


def compute_classification_metrics(
    *,
    y_true: np.ndarray,
    y_pred: np.ndarray,
    num_classes: int,
    class_labels: list[str] | None = None,
    loss: float,
    max_matrix_classes: int = 20,
) -> dict[str, Any]:
    """
    Compute actual classification metrics with explicit zero-division safety
    and both macro and weighted averages for imbalanced splits.
    """
    if y_true.size == 0 or y_pred.size == 0 or y_true.shape != y_pred.shape:
        raise ValueError("Cannot compute classification metrics on empty or mismatched arrays.")

    yt = y_true.astype(np.int64).ravel()
    yp = y_pred.astype(np.int64).ravel()
    total = int(yt.size)
    accuracy = float(np.mean(yt == yp))

    precisions: list[float] = []
    recalls: list[float] = []
    f1s: list[float] = []
    supports: list[int] = []

    for c in range(num_classes):
        tp = int(np.sum((yt == c) & (yp == c)))
        fp = int(np.sum((yt != c) & (yp == c)))
        fn = int(np.sum((yt == c) & (yp != c)))
        support = int(np.sum(yt == c))
        supports.append(support)

        prec = tp / (tp + fp) if (tp + fp) > 0 else 0.0
        rec = tp / (tp + fn) if (tp + fn) > 0 else 0.0
        f1 = (2 * prec * rec / (prec + rec)) if (prec + rec) > 0 else 0.0
        precisions.append(float(prec))
        recalls.append(float(rec))
        f1s.append(float(f1))

    support_arr = np.asarray(supports, dtype=np.float64)
    support_sum = float(np.sum(support_arr))
    macro_precision = float(np.mean(precisions)) if precisions else 0.0
    macro_recall = float(np.mean(recalls)) if recalls else 0.0
    macro_f1 = float(np.mean(f1s)) if f1s else 0.0

    if support_sum > 0:
        weighted_precision = float(np.sum(np.asarray(precisions) * support_arr) / support_sum)
        weighted_recall = float(np.sum(np.asarray(recalls) * support_arr) / support_sum)
        weighted_f1 = float(np.sum(np.asarray(f1s) * support_arr) / support_sum)
    else:
        weighted_precision = weighted_recall = weighted_f1 = 0.0

    confusion_matrix: list[list[int]] | None = None
    if num_classes <= max_matrix_classes:
        matrix = np.zeros((num_classes, num_classes), dtype=np.int64)
        for t, p in zip(yt, yp, strict=True):
            if 0 <= t < num_classes and 0 <= p < num_classes:
                matrix[t, p] += 1
        confusion_matrix = matrix.tolist()

    return {
        "loss": round(float(loss), 6),
        "accuracy": round(accuracy, 6),
        "precision_macro": round(macro_precision, 6),
        "recall_macro": round(macro_recall, 6),
        "f1_macro": round(macro_f1, 6),
        "precision_weighted": round(weighted_precision, 6),
        "recall_weighted": round(weighted_recall, 6),
        "f1_weighted": round(weighted_f1, 6),
        "sample_count": total,
        "num_classes": num_classes,
        "class_labels": class_labels if class_labels else [str(i) for i in range(num_classes)],
        "confusion_matrix": confusion_matrix,
    }


def compute_regression_metrics(
    *,
    y_true: np.ndarray,
    y_pred: np.ndarray,
    loss: float,
) -> dict[str, Any]:
    """Compute actual regression metrics (MSE, RMSE, MAE, R^2, bounded normalized score)."""
    if y_true.size == 0 or y_pred.size == 0:
        raise ValueError("Cannot compute regression metrics on empty arrays.")

    yt = y_true.astype(np.float64).ravel()
    yp = y_pred.astype(np.float64).ravel()
    if yt.shape != yp.shape:
        raise ValueError("Mismatched shapes between y_true and y_pred.")

    diff = yp - yt
    mse = float(np.mean(diff**2))
    rmse = float(np.sqrt(mse))
    mae = float(np.mean(np.abs(diff)))

    ss_res = float(np.sum(diff**2))
    y_mean = float(np.mean(yt))
    ss_tot = float(np.sum((yt - y_mean) ** 2))
    r2: float | None = round(1.0 - (ss_res / ss_tot), 6) if ss_tot > 1e-12 else None
    # Monotonic bounded score in (0, 1], higher is better, defined for all finite RMSE >= 0
    normalized_score = round(float(1.0 / (1.0 + rmse)), 6) if np.isfinite(rmse) else None

    return {
        "loss": round(float(loss), 6),
        "mse": round(mse, 6),
        "rmse": round(rmse, 6),
        "mae": round(mae, 6),
        "r2": r2,
        "normalized_score": normalized_score,
        "sample_count": int(yt.size),
    }
