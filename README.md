# Histopath AI Auditor — Full-stack research application

**Stack:** React + Vite frontend, FastAPI backend, PyTorch ResNet18 inference.

## Features
- Single-image analysis with preview
- Authenticity prediction, actual sigmoid probability, raw logit, quality-head output and latency
- Brightness, contrast and sharpness-proxy diagnostics
- Batch inference with CSV export
- Generator A vs Generator B inference-only score comparison
- Checkpoint selection and exploratory threshold slider
- Responsive dark dashboard UI

## Add your trained checkpoints
Copy the following existing files into `backend/model_weights/`:
- `best_auditor_seed42.pt`
- `best_auditor_seed123.pt`
- `best_auditor_seed2024.pt`

The code expects the exact architecture shown in your supplied Streamlit app. Keep `strict=True` when loading weights; if loading fails, verify the checkpoint architecture against the training notebook instead of silently ignoring missing keys.

## Run on Windows
### Terminal 1 — backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```
API health: http://127.0.0.1:8000/api/health  
API docs: http://127.0.0.1:8000/docs

### Terminal 2 — frontend
```powershell
cd frontend
npm install
npm run dev
```
Open the local Vite URL (normally http://localhost:5173).

## Important scientific limitations
- Your current checkpoint has **two heads only**: quality output and real-vs-synthetic logit. It does not produce the 9 NCT-CRC tissue classes. Add a separately trained and validated 9-class classifier before showing tissue-class predictions.
- Probabilities are shown as the actual sigmoid of the checkpoint's raw logit. Do not artificially soften probabilities just to avoid values near 0 or 1.
- The quality head was not trained with synthetic quality targets; its output on synthetic images is experimental, not a validated synthetic-image quality measurement.
- Generator A-vs-B AUC describes separation between those uploaded sets. It is not real-vs-synthetic AUC. Keep Generator B out of training, validation, threshold tuning and threshold selection.
- This is a research prototype, not a clinical diagnostic system.

## Deployment
Deploy frontend and backend as separate services. Set frontend build variable `VITE_API_URL` to the backend URL and add the deployed frontend origin to `allow_origins` in `backend/main.py`. Keep model weights and any private/patient images out of public Git repositories. Ensure the backend host has enough RAM/disk and supports your PyTorch runtime.
