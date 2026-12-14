from pathlib import Path
from io import BytesIO
from typing import List

import numpy as np
from PIL import Image
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sklearn.metrics import roc_auc_score

from model import ModelRegistry


BASE_DIR = Path(__file__).resolve().parent
WEIGHTS_DIR = BASE_DIR / "model_weights"

registry = ModelRegistry(WEIGHTS_DIR)

app = FastAPI(
    title="Histopath AI Auditor API",
    version="1.2.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://histopath-ai-frontend.onrender.com"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


def decode(raw: bytes):
    try:
        image = Image.open(BytesIO(raw))
        image.load()
        return image.convert("RGB")

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Unsupported or corrupted image file."
        )


def diagnostics(image):
    gray = np.asarray(
        image.convert("L"),
        dtype=np.float32
    )

    sharpness = (
        np.var(np.diff(gray, axis=0)) +
        np.var(np.diff(gray, axis=1))
    ) / 2

    return {
        "width": image.width,
        "height": image.height,
        "brightness_0_255": round(float(gray.mean()), 2),
        "contrast_std": round(float(gray.std()), 2),
        "sharpness_proxy": round(float(sharpness), 2)
    }


def validate_threshold(threshold):
    if not 0.01 <= threshold <= 0.99:
        raise HTTPException(
            status_code=400,
            detail="Threshold must be between 0.01 and 0.99."
        )


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "device": str(registry.device),
        "checkpoints": registry.available()
    }


@app.post("/api/predict")
async def predict(
    file: UploadFile = File(...),
    seed: str = Form("Seed 42"),
    threshold: float = Form(0.5)
):
    validate_threshold(threshold)

    image = decode(await file.read())

    try:
        result = registry.predict(
            image,
            seed,
            threshold
        )

        return {
            "filename": file.filename,
            **result,
            "diagnostics": diagnostics(image)
        }

    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


@app.post("/api/batch")
async def batch(
    files: List[UploadFile] = File(...),
    seed: str = Form("Seed 42"),
    threshold: float = Form(0.5)
):
    validate_threshold(threshold)

    if not files:
        raise HTTPException(
            status_code=400,
            detail="Upload at least one image."
        )

    rows = []

    for upload in files:
        try:
            image = decode(await upload.read())

            output = registry.predict(
                image,
                seed,
                threshold
            )

            rows.append({
                "filename": upload.filename,
                **output,
                "diagnostics": diagnostics(image),
                "status": "success"
            })

        except Exception as error:
            rows.append({
                "filename": upload.filename,
                "status": "failed",
                "error": str(error)
            })

    successful = [
        row for row in rows
        if row["status"] == "success"
    ]

    qualities = [
        row["quality_score"]
        for row in successful
    ]

    return {
        "results": rows,
        "summary": {
            "total": len(rows),
            "processed": len(successful),
            "successful": len(successful),
            "failed": len(rows) - len(successful),

            "real": sum(
                row["predicted_label"] == "Real"
                for row in successful
            ),

            "synthetic": sum(
                row["predicted_label"] == "Synthetic"
                for row in successful
            ),

            "mean_quality": (
                round(float(np.mean(qualities)), 4)
                if qualities else None
            )
        }
    }


@app.post("/api/compare")
async def compare(
    generator_a: List[UploadFile] = File(...),
    generator_b: List[UploadFile] = File(...),
    seed: str = Form("Seed 42"),
    threshold: float = Form(0.5)
):
    validate_threshold(threshold)

    if not generator_a or not generator_b:
        raise HTTPException(
            status_code=400,
            detail="Upload at least one image for both generator sets."
        )

    results_a = []
    results_b = []

    # Evaluate Generator A images
    for upload in generator_a:
        try:
            image = decode(await upload.read())

            output = registry.predict(
                image,
                seed,
                threshold
            )

            results_a.append({
                "filename": upload.filename,
                "generator": "A",
                **output,
                "status": "success"
            })

        except Exception as error:
            results_a.append({
                "filename": upload.filename,
                "generator": "A",
                "status": "failed",
                "error": str(error)
            })

    # Evaluate Generator B images
    for upload in generator_b:
        try:
            image = decode(await upload.read())

            output = registry.predict(
                image,
                seed,
                threshold
            )

            results_b.append({
                "filename": upload.filename,
                "generator": "B",
                **output,
                "status": "success"
            })

        except Exception as error:
            results_b.append({
                "filename": upload.filename,
                "generator": "B",
                "status": "failed",
                "error": str(error)
            })

    good_a = [
        row for row in results_a
        if row["status"] == "success"
    ]

    good_b = [
        row for row in results_b
        if row["status"] == "success"
    ]

    if not good_a or not good_b:
        raise HTTPException(
            status_code=400,
            detail=(
                "At least one valid image from each "
                "generator set is required for comparison."
            )
        )

    scores_a = np.asarray(
        [row["synthetic_probability"] for row in good_a],
        dtype=float
    )

    scores_b = np.asarray(
        [row["synthetic_probability"] for row in good_b],
        dtype=float
    )

    # AUC measures score separation between uploaded A and B sets.
    labels = np.concatenate([
        np.zeros(len(scores_a)),
        np.ones(len(scores_b))
    ])

    scores = np.concatenate([
        scores_a,
        scores_b
    ])

    auc = (
        float(roc_auc_score(labels, scores))
        if len(np.unique(scores)) > 1
        else 0.5
    )

    # 0 = predicted Real
    # 1 = predicted Synthetic

    a_real = int(
        np.sum(scores_a < threshold)
    )

    a_synthetic = int(
        np.sum(scores_a >= threshold)
    )

    b_real = int(
        np.sum(scores_b < threshold)
    )

    b_synthetic = int(
        np.sum(scores_b >= threshold)
    )

    total = len(scores_a) + len(scores_b)

    # Descriptive agreement only.
    # A and B are generator groups, not ground-truth labels.
    group_agreement = (
        (a_real + b_synthetic) / total
    )

    all_results = results_a + results_b

    return {
        "generator_a_count": len(scores_a),
        "generator_b_count": len(scores_b),

        "generator_a_uploaded": len(results_a),
        "generator_b_uploaded": len(results_b),

        "generator_a_mean_probability": float(
            np.mean(scores_a)
        ),

        "generator_b_mean_probability": float(
            np.mean(scores_b)
        ),

        "a_vs_b_auc": auc,

        "accuracy_at_threshold": float(
            group_agreement
        ),

        "threshold": threshold,

        "images_evaluated": total,

        "failed_images": sum(
            row["status"] == "failed"
            for row in all_results
        ),

        "confusion_matrix": {
            "generator_a": {
                "predicted_real": a_real,
                "predicted_synthetic": a_synthetic
            },

            "generator_b": {
                "predicted_real": b_real,
                "predicted_synthetic": b_synthetic
            }
        },

        "results": all_results,

        "note": (
            "A-vs-B AUC measures score separation between "
            "the uploaded generator sets. The matrix is a "
            "descriptive cross-tabulation of generator "
            "membership and model predictions, not a "
            "real-vs-synthetic ground-truth confusion matrix. "
            "Do not use Generator B for training, validation, "
            "threshold selection or tuning."
        )
    }