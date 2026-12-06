# CaneGuard AI — Backend

FastAPI + PyTorch service for sugarcane leaf disease classification, Grad-CAM
explanations, scan history, analytics, PDF reports, and optional local accounts.

## Requirements

- Python 3.10–3.12 (the project was developed with Python 3.12)
- Node 18+ for the frontend in `../frontend`
- No Docker, paid APIs, or system-level services are required

## Setup

```powershell
cd caneguard-ai/backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

The pinned `requirements.txt` uses the CPU PyTorch wheels. To train on an
NVIDIA GPU, install the matching CUDA wheels first, for example:

```powershell
pip install -i https://download.pytorch.org/whl/cu128 "torch==2.11.0+cu128" "torchvision==0.26.0+cu128"
pip install -r requirements.txt
```

Copy `.env.example` to `.env` and adjust values if needed. `.env` is ignored by
git; never commit secrets.

## Dataset

The model is trained on the public 5-class sugarcane leaf dataset:

- Hugging Face: `YaswanthReddy23/Sugarcane_leaf`
- Classes: Healthy, Mosaic, RedRot, Rust, Yellow
- Official split sizes: 1,762 train / 504 validation / 255 test
- License: not stated on the dataset card; used here for local research and
  demonstration. See `../ASSET_CREDITS.md`.

Download and extract the images (about 160 MB of Parquet shards):

```powershell
python scripts/download_dataset.py
```

This creates `data/raw/sugarcane-leaf/{train,val,test}/<class>/*.jpg` and a
manifest CSV. Raw data is git-ignored.

## Training

```powershell
python scripts/train.py --epochs 18 --batch-size 32
```

The script fine-tunes an ImageNet-pretrained EfficientNet-B0, selects the best
epoch by validation macro-F1, evaluates once on the held-out test split, and
writes:

- `models/caneguard.pt` — best checkpoint (git-ignored by default)
- `models/metadata.json` — classes, dataset info, and real validation/test metrics
- `models/metrics.json` and `models/training_curve.json` — per-epoch history

Metrics displayed in the UI come from `metadata.json`; they are measured on the
dataset above and are not hand-written.

## Run the API

```powershell
uvicorn app.main:app --reload --port 8000
```

Useful endpoints:

- `GET /api/health` — service and model state
- `GET /api/model-info` — architecture, classes, and measured metrics
- `POST /api/predict` — multipart image prediction with Grad-CAM
- `POST /api/predict/batch` — up to 10 images
- `GET /api/diseases` and `GET /api/diseases/{id}` — knowledge base
- `GET /api/history` — paginated scan history
- `GET /api/analytics` — aggregated charts
- `GET /api/report/{scan_id}` — PDF diagnosis report
- `POST /api/chat` — grounded FAQ/disease assistant

Interactive docs: <http://127.0.0.1:8000/docs>

## Notes and limitations

- The classifier covers the five classes in the dataset above. Other profiles
  in the disease library are reference material and are marked as not
  AI-detectable.
- Grad-CAM is an explanation aid, not proof of disease presence.
- Predictions are decision support only and do not replace an agronomist or
  local extension service.
- Uploaded images and the SQLite database stay on the local machine
  (`backend/uploads`, `backend/caneguard.db`). Both are git-ignored.
