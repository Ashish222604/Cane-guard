"""Download and extract the public sugarcane leaf dataset from Hugging Face.

Dataset: YaswanthReddy23/Sugarcane_leaf
Classes: Healthy, Mosaic, RedRot, Rust, Yellow
Splits: train (1,762), validation (504), test (255)
Provenance: public Hugging Face mirror of a sugarcane leaf image collection.
The dataset card does not state a license; it is used here for local research
and demonstration only. See ASSET_CREDITS.md at the repository root.

The dataset is distributed as Parquet shards with an `image` struct and a
`label` class column. We extract JPEG bytes into split/class folders and write
a manifest so the training pipeline does not need the `datasets` dependency.
"""

from __future__ import annotations

import argparse
import csv
import io
import sys
import time
import urllib.request
from pathlib import Path

import pyarrow.parquet as pq
from PIL import Image, ImageOps

REPO = "YaswanthReddy23/Sugarcane_leaf"
FILES = {
    "train": ["data/train-00000-of-00001.parquet"],
    "validation": ["data/validation-00000-of-00001.parquet"],
    "test": ["data/test-00000-of-00001.parquet"],
}
BASE_URL = f"https://huggingface.co/datasets/{REPO}/resolve/main"

BACKEND_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = BACKEND_DIR / "data"
DOWNLOAD_DIR = DATA_DIR / "downloads" / "sugarcane-leaf"
RAW_DIR = DATA_DIR / "raw" / "sugarcane-leaf"

CLASS_NAMES = ["Healthy", "Mosaic", "RedRot", "Rust", "Yellow"]


def _human(size: float) -> str:
    for unit in ("B", "KB", "MB", "GB"):
        if size < 1024:
            return f"{size:.1f} {unit}"
        size /= 1024
    return f"{size:.1f} TB"


def download(url: str, target: Path, attempts: int = 50) -> Path:
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.exists() and target.stat().st_size > 0:
        print(f"  already downloaded: {target.name} ({_human(target.stat().st_size)})")
        return target

    tmp = target.with_suffix(target.suffix + ".part")
    if not tmp.exists():
        tmp.touch()
    print(f"  downloading {target.name}")

    for attempt in range(1, attempts + 1):
        offset = tmp.stat().st_size
        headers = {"User-Agent": "caneguard-ai-dataset/1.0"}
        if offset:
            headers["Range"] = f"bytes={offset}-"
        request = urllib.request.Request(url, headers=headers)
        try:
            with urllib.request.urlopen(request, timeout=90) as response:
                length = response.headers.get("Content-Length")
                length = int(length) if length else None
                # A 200 response means the server ignored Range; start over.
                if offset and response.status != 206:
                    offset = 0
                    length = int(response.headers.get("Content-Length") or 0) or None
                    tmp.unlink(missing_ok=True)
                    tmp.touch()
                    mode = "wb"
                else:
                    mode = "ab" if offset else "wb"
                total_bytes = (length + offset) if length else None
                start = time.time()
                written = offset
                with open(tmp, mode) as handle:
                    while True:
                        chunk = response.read(1024 * 1024)
                        if not chunk:
                            break
                        handle.write(chunk)
                        written += len(chunk)
                        if total_bytes:
                            pct = written / total_bytes * 100
                            sys.stdout.write(
                                f"\r  {pct:5.1f}%  {_human(written)} / {_human(total_bytes)}"
                                f"  {_human((written - offset) / max(time.time() - start, 1e-6))}/s"
                            )
                            sys.stdout.flush()
            print()
            if total_bytes and tmp.stat().st_size < total_bytes:
                raise IOError(f"incomplete download ({tmp.stat().st_size}/{total_bytes} bytes)")
            tmp.replace(target)
            return target
        except Exception as exc:  # network stalls are common on long downloads
            print(f"\n  attempt {attempt} interrupted at {_human(tmp.stat().st_size)}: {exc}")
            if attempt == attempts:
                raise
            time.sleep(min(2 * attempt, 15))

    raise RuntimeError(f"Could not download {url}")


def extract(parquet_path: Path, split: str, raw_dir: Path, manifest_writer: csv.writer, start_index: int) -> int:
    parquet = pq.ParquetFile(parquet_path)
    schema = parquet.schema_arrow
    if "image" not in schema.names or "label" not in schema.names:
        raise RuntimeError(f"Unexpected schema in {parquet_path.name}: {schema}")

    index = start_index
    extracted = 0
    skipped = 0
    for batch in parquet.iter_batches(batch_size=128, columns=["image", "label"]):
        images = batch.column(0).to_pylist()
        labels = batch.column(1).to_pylist()
        for image_record, raw_label in zip(images, labels):
            index += 1
            if isinstance(raw_label, str):
                label = raw_label
            else:
                label = CLASS_NAMES[int(raw_label)]
            safe_label = label.replace(" ", "-").replace("/", "-").lower()
            folder = raw_dir / split / safe_label
            folder.mkdir(parents=True, exist_ok=True)

            payload = image_record.get("bytes") if isinstance(image_record, dict) else None
            if not payload:
                skipped += 1
                continue
            try:
                image = Image.open(io.BytesIO(payload))
                image = ImageOps.exif_transpose(image).convert("RGB")
                if max(image.size) > 1600:
                    image.thumbnail((1600, 1600), Image.LANCZOS)
            except Exception:
                skipped += 1
                continue

            filename = f"{safe_label}_{extracted:05d}.jpg"
            path = folder / filename
            image.save(path, format="JPEG", quality=92, optimize=True)
            manifest_writer.writerow([path.relative_to(raw_dir).as_posix(), label, split, index])
            extracted += 1
            if extracted % 250 == 0:
                print(f"  extracted {extracted} images...")
    print(f"  extracted {extracted}, skipped {skipped}")
    return index


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--force", action="store_true", help="Re-download parquet shards")
    args = parser.parse_args()

    DOWNLOAD_DIR.mkdir(parents=True, exist_ok=True)
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    if args.force:
        for names in FILES.values():
            for name in names:
                target = DOWNLOAD_DIR / Path(name).name
                if target.exists():
                    target.unlink()

    downloaded: list[tuple[str, Path]] = []
    for split, names in FILES.items():
        for name in names:
            url = f"{BASE_URL}/{name}"
            target = DOWNLOAD_DIR / Path(name).name
            print(f"Downloading {split}: {name}")
            downloaded.append((split, download(url, target)))

    manifest_path = RAW_DIR / "manifest.csv"
    with open(manifest_path, "w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(["relative_path", "label", "split", "source_index"])
        index = 0
        for split, path in downloaded:
            print(f"Extracting {split}: {path.name}")
            if split == "validation":
                split = "val"
            index = extract(path, split, RAW_DIR, writer, index)

    print(f"Manifest: {manifest_path}")
    print(f"Raw images: {RAW_DIR}")


if __name__ == "__main__":
    main()
