r"""Evaluate the trained checkpoint through the same preprocessing used by the API.

Reports held-out accuracy, confidence distribution, Grad-CAM area distribution,
severity distribution, and image-quality pass rate. This complements the
training metrics in models/metadata.json by exercising the inference pipeline.

Usage (from the backend directory):
    .\.venv\Scripts\python.exe scripts\evaluate.py --limit 200
"""

from __future__ import annotations

import argparse
import json
import random
import statistics
import sys
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.config import MODELS_DIR  # noqa: E402
from app.services.disease_data import disease_id_for_class  # noqa: E402
from app.services.image_quality import assess_image_quality  # noqa: E402
from app.services.model import (  # noqa: E402
    GradCAM,
    load_runtime_model,
    make_heatmap_overlay,
    preprocess_image,
    severity_from,
)

TEST_DIR = BACKEND_DIR / "data" / "raw" / "sugarcane-leaf" / "test"

CLASS_NAMES = ["Healthy", "Mosaic", "RedRot", "Rust", "Yellow"]


def percentile(values: list[float], q: float) -> float:
    if not values:
        return 0.0
    return float(np.percentile(np.asarray(values, dtype=np.float64), q))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--limit", type=int, default=200, help="Maximum images to evaluate (0 = all)")
    parser.add_argument("--seed", type=int, default=7)
    parser.add_argument("--output", type=Path, default=MODELS_DIR / "eval_report.json")
    args = parser.parse_args()

    runtime = load_runtime_model()
    if runtime.checkpoint_path is None:
        raise SystemExit("No checkpoint found. Run scripts/train.py first.")

    by_folder = {name.lower(): name for name in CLASS_NAMES}
    samples = []
    for folder in sorted(TEST_DIR.iterdir()):
        if not folder.is_dir():
            continue
        label = by_folder.get(folder.name.lower())
        if label is None:
            continue
        for path in sorted(folder.glob("*.jpg")):
            samples.append((path, label))

    if not samples:
        raise SystemExit(f"No held-out images found under {TEST_DIR}")
    random.Random(args.seed).shuffle(samples)
    if args.limit > 0:
        samples = samples[: args.limit]

    print(f"Checkpoint: {runtime.checkpoint_path}")
    print(f"Device: {runtime.device} | classes: {runtime.class_names}")
    print(f"Evaluating {len(samples)} images through the API preprocessing path...\n")

    quality_pass = 0
    correct = 0
    confidence_by_class: dict[str, list[float]] = defaultdict(list)
    area_by_class: dict[str, list[float]] = defaultdict(list)
    severity_counts: Counter[str] = Counter()
    status_counts: Counter[str] = Counter()
    confusion: Counter[tuple[str, str]] = Counter()
    rows = []

    for index, (path, true_label) in enumerate(samples, start=1):
        content = path.read_bytes()
        quality = assess_image_quality(content)
        if quality["ok"]:
            quality_pass += 1
        image = Image.open(path)
        image = ImageOps.exif_transpose(image).convert("RGB")

        tensor = preprocess_image(image, runtime.image_size).to(runtime.device)
        cam_engine = GradCAM(runtime.model)
        try:
            cam, probabilities = cam_engine(tensor)
        finally:
            cam_engine.close()

        top_index = int(np.argmax(probabilities))
        predicted = runtime.class_names[top_index]
        confidence = round(float(probabilities[top_index]) * 100, 2)
        _, area_ratio = make_heatmap_overlay(image, cam)
        disease_id = disease_id_for_class(predicted)
        status = "healthy" if disease_id == "healthy-leaf" and confidence >= 55 else (
            "diseased" if disease_id != "healthy-leaf" and confidence >= 55 else "uncertain"
        )
        severity = severity_from(area_ratio, confidence, status)

        if predicted.lower() == true_label.lower():
            correct += 1
        confusion[(true_label, predicted)] += 1
        confidence_by_class[true_label].append(confidence)
        if status == "diseased":
            area_by_class[true_label].append(area_ratio)
            severity_counts[severity] += 1
        status_counts[status] += 1
        rows.append(
            {
                "file": path.relative_to(TEST_DIR).as_posix(),
                "true": true_label,
                "predicted": predicted,
                "confidence": confidence,
                "area_ratio": round(area_ratio, 2),
                "status": status,
                "severity": severity,
                "quality_ok": quality["ok"],
            }
        )
        if index % 25 == 0:
            print(f"  {index}/{len(samples)} processed")

    accuracy = correct / len(samples)
    confidences = [row["confidence"] for row in rows]
    diseased_areas = [row["area_ratio"] for row in rows if row["status"] == "diseased"]

    print("\nHeld-out results")
    print(f"  top-1 accuracy: {accuracy * 100:.2f}% ({correct}/{len(samples)})")
    print(f"  quality gate pass: {quality_pass / len(samples) * 100:.1f}% ({quality_pass}/{len(samples)})")
    print(f"  confidence: mean={statistics.fmean(confidences):.1f}% median={statistics.median(confidences):.1f}%")
    print("  status counts:", dict(status_counts))
    if diseased_areas:
        print(
            "  diseased Grad-CAM area: "
            + ", ".join(
                f"p{q}={percentile(diseased_areas, q):.1f}%"
                for q in (10, 25, 50, 75, 90)
            )
        )
        print("  severity counts:", dict(severity_counts))

    print("\nPer-class accuracy and confidence")
    for label in CLASS_NAMES:
        total = sum(1 for row in rows if row["true"] == label)
        hit = sum(1 for row in rows if row["true"] == label and row["predicted"] == label)
        values = confidence_by_class.get(label, [])
        mean_conf = statistics.fmean(values) if values else 0.0
        print(f"  {label:<8} {hit}/{total}  mean confidence {mean_conf:.1f}%")

    misclassified = [row for row in rows if row["true"].lower() != row["predicted"].lower()]
    if misclassified:
        print("\nMisclassified samples")
        for row in misclassified[:12]:
            print(
                f"  {row['file']:<30} true={row['true']:<8} pred={row['predicted']:<8} "
                f"conf={row['confidence']:.1f}%"
            )

    report = {
        "checkpoint": str(runtime.checkpoint_path),
        "device": str(runtime.device),
        "images": len(samples),
        "accuracy": round(accuracy, 4),
        "quality_pass_rate": round(quality_pass / len(samples), 4),
        "confidence_mean": round(statistics.fmean(confidences), 2),
        "confidence_median": round(statistics.median(confidences), 2),
        "status_counts": dict(status_counts),
        "severity_counts": dict(severity_counts),
        "diseased_area_percentiles": {
            str(q): round(percentile(diseased_areas, q), 2) for q in (10, 25, 50, 75, 90)
        },
        "per_class": {
            label: {
                "support": sum(1 for row in rows if row["true"] == label),
                "correct": sum(1 for row in rows if row["true"] == label and row["predicted"] == label),
                "mean_confidence": round(
                    statistics.fmean(confidence_by_class.get(label, [0.0])), 2
                ),
            }
            for label in CLASS_NAMES
        },
        "confusion": [
            {"true": true, "predicted": predicted, "count": count}
            for (true, predicted), count in sorted(confusion.items())
        ],
        "samples": rows,
    }
    args.output.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"\nSaved {args.output}")


if __name__ == "__main__":
    main()
