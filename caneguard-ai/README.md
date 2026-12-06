# CaneGuard AI

CaneGuard AI is a local-first sugarcane leaf disease detector. It combines a
FastAPI + PyTorch backend with a React/Vite dashboard styled after the Stitch
design export in the repository root.

Upload or capture a leaf photo, review client- and server-side quality checks,
run the classifier, inspect Grad-CAM explanations, and read a grounded disease
profile with symptoms, treatment, prevention, and a downloadable PDF report.

> Decision support only. CaneGuard is not a substitute for an agronomist, lab
> testing, or local extension advice.

## Screens

- **Home** — product overview, workflow, disease highlights, testimonials
  (marketing content is explicitly labelled), and live model statistics.
- **Detect** — drag/drop or webcam capture, crop/rotate/zoom, quality indicators,
  single scans, and batches of up to 10 leaves.
- **Result** — confidence gauge, severity meter, Grad-CAM overlay with opacity
  control, top-3 predictions, treatment/prevention tabs, and PDF export.
- **Diseases** — searchable knowledge library, with AI-detectable classes clearly
  marked. Non-model conditions are reference material only.
- **History** — saved scans, search/filter, CSV/PDF export, deletion, and
  two-scan comparison.
- **Analytics** — scan trends, disease distribution, regional risk map, and CSV
  export, all derived from saved scans.
- **About/Help** — model provenance, FAQ, measured metrics, licensing, and
  contact form.
- **Profile/Admin** — optional local accounts; admin telemetry is guarded by an
  admin account and reads real scan statistics.

Global features include a command palette (`Ctrl/Cmd+K`), dark mode, English and
Hindi UI strings (other languages fall back to English), an AI assistant panel
grounded in the backend knowledge base, keyboard shortcuts, and accessible
focus states and labels.

## Stack

- Backend: Python 3.10–3.12, FastAPI, SQLAlchemy + SQLite, PyTorch, torchvision,
  OpenCV (headless), Pillow, reportlab.
- Frontend: React, Vite, Tailwind CSS, React Router, Recharts, Framer Motion,
  Lucide, react-hot-toast, cmdk.
- No Docker, paid APIs, cloud inference, or system-level services.

## Quick start

### Backend

```powershell
cd caneguard-ai/backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```

`requirements.txt` pins CPU PyTorch wheels. For GPU training, see
`backend/README.md` for the CUDA wheel index.

### Frontend

```powershell
cd caneguard-ai/frontend
npm install
npm run dev
```

Open <http://127.0.0.1:5173>. The dev server proxies `/api` and `/static` to
`http://127.0.0.1:8000`.

### Train the model (optional)

The repository ships with a trained checkpoint when present in
`backend/models/caneguard.pt`. To reproduce training from scratch:

```powershell
cd caneguard-ai/backend
.\.venv\Scripts\python.exe scripts\download_dataset.py
.\.venv\Scripts\python.exe scripts\train.py --epochs 18 --batch-size 32
.\.venv\Scripts\python.exe scripts\evaluate.py --limit 200
.\.venv\Scripts\python.exe scripts\smoke_test.py
```

The training script uses the dataset's official train/validation/test splits,
selects the best checkpoint by validation macro-F1, and evaluates once on the
held-out test split. All UI metrics are read from the generated
`backend/models/metadata.json`; none are hand-written.

## Measured model results

<!-- METRICS:START -->
Measured on the held-out official test split (255 images, never used for training or checkpoint selection):

- **Top-1 accuracy:** 95.29% (243/255)
- **Macro precision / recall / F1:** 95.34% / 95.30% / 95.28%
- **Weighted F1:** 95.27%
- **Best checkpoint:** epoch 16 by validation macro-F1 (validation accuracy 97.42%, val macro-F1 97.39%)
- **Per-class (test):** Healthy 92.4% recall / 100% precision (n=53); Mosaic 95.7% / 91.8% (n=47); Red Rot 94.2% / 98.0% (n=52); Rust 98.1% / 96.2% (n=52); Yellow 96.1% / 90.7% (n=51)
- **Inference device used for training:** NVIDIA GeForce RTX 3050 A Laptop GPU (4 GB). CPU forward-pass benchmark on this machine was ~6.7 s per batch-16 step (not used for training).
- **Quality gate (held-out test, full pipeline):** 96.9% pass rate (247/255). Mean confidence 87.6%, median 91.2%.

Full machine-readable details: `backend/models/metadata.json`, `backend/models/metrics.json`, `backend/models/eval_report.json`.
<!-- METRICS:END -->

## Dataset and licensing

Training images come from the public Hugging Face dataset
[`YaswanthReddy23/Sugarcane_leaf`](https://huggingface.co/datasets/YaswanthReddy23/Sugarcane_leaf)
with five classes: Healthy, Mosaic, RedRot, Rust, Yellow, and official splits of
1,762 / 504 / 255 images. The dataset card does not state a license, so the data
is used here for local research and demonstration only. Raw images are
git-ignored.

Marketing/reference photography in `frontend/src/assets/stitch/` is illustrative
only and is not training data. Credits and licenses are listed in
[`ASSET_CREDITS.md`](ASSET_CREDITS.md) and on the About page.

## Project layout

```
caneguard-ai/
  backend/
    app/            FastAPI app, routers, services, models
    scripts/        dataset downloader, training, evaluation, smoke test
    models/         checkpoint, metadata, metrics, eval report
    data/           raw dataset (git-ignored)
  frontend/
    src/pages/      Home, Detect, Result, Diseases, History, Analytics, ...
    src/components/ layout, UI, visuals, chat, media
    src/api/        typed-ish API client and payload normalizers
  ASSET_CREDITS.md
```

## Verification

```powershell
cd caneguard-ai/frontend
npm run test:run
npm run build

cd ../backend
.\.venv\Scripts\python.exe scripts\smoke_test.py
```

## Known limitations

- The classifier supports five classes. The other disease-library profiles are
  reference material and are marked as not AI-detectable.
- Grad-CAM highlights influential regions; it is not proof of disease presence.
- Severity is a heuristic derived from Grad-CAM activation area and confidence.
- The app is desktop-first; it is not optimised for small phone screens.
- Accounts, chat, and analytics are local to this machine. No external services
  receive images or scan history.
