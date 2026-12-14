
from pathlib import Path
import time
import gc
import os

os.environ["OMP_NUM_THREADS"] = "1"
os.environ["MKL_NUM_THREADS"] = "1"

import numpy as np
from PIL import Image

import torch
import torch.nn as nn
from torchvision import models


torch.set_num_threads(1)

try:
    torch.set_num_interop_threads(1)
except RuntimeError:
    pass


MEAN = np.array(
    [0.485, 0.456, 0.406],
    dtype=np.float32
).reshape(3, 1, 1)

STD = np.array(
    [0.229, 0.224, 0.225],
    dtype=np.float32
).reshape(3, 1, 1)


class QualityAuditor(nn.Module):

    def __init__(self):
        super().__init__()

        backbone = models.resnet18(weights=None)
        backbone.fc = nn.Identity()

        self.backbone = backbone

        self.quality_head = nn.Sequential(
            nn.Linear(512, 128),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(128, 1),
            nn.Sigmoid()
        )

        self.synth_head = nn.Sequential(
            nn.Linear(512, 128),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(128, 1)
        )

    def forward(self, x):
        features = self.backbone(x)

        quality = self.quality_head(features)
        synthetic_logit = self.synth_head(features)

        return quality, synthetic_logit


class ModelRegistry:

    def __init__(self, folder):

        self.folder = Path(folder)

        # Render deployment uses CPU.
        self.device = torch.device("cpu")

        self.files = {
            "Seed 42": "best_auditor_seed42.pt",
            "Seed 123": "best_auditor_seed123.pt",
            "Seed 2024": "best_auditor_seed2024.pt"
        }

        # Keep only one model in memory.
        self.model = None
        self.loaded_seed = None

    def available(self):

        return {
            key: (self.folder / filename).exists()
            for key, filename in self.files.items()
        }

    def load(self, seed):

        if seed not in self.files:
            raise ValueError("Unknown checkpoint seed.")

        # Reuse model if the same seed is selected.
        if self.model is not None and self.loaded_seed == seed:
            return self.model

        # Release previously loaded model.
        if self.model is not None:
            del self.model
            self.model = None
            self.loaded_seed = None
            gc.collect()

        path = self.folder / self.files[seed]

        if not path.exists():
            raise FileNotFoundError(
                f"Checkpoint missing: {path}"
            )

        model = QualityAuditor()

        try:
            state = torch.load(
                path,
                map_location="cpu",
                weights_only=True,
                mmap=True
            )
        except TypeError:
            state = torch.load(
                path,
                map_location="cpu",
                weights_only=True
            )

        model.load_state_dict(state, strict=True)

        del state
        gc.collect()

        model.eval()

        self.model = model
        self.loaded_seed = seed

        return self.model

    def preprocess(self, image):

        image = image.convert("RGB")

        image = image.resize(
            (224, 224),
            Image.Resampling.BILINEAR
        )

        array = np.asarray(
            image,
            dtype=np.float32
        ).transpose(2, 0, 1) / 255.0

        array = (array - MEAN) / STD

        tensor = torch.from_numpy(
            np.ascontiguousarray(array)
        )

        return tensor.unsqueeze(0)

    def predict(self, image, seed, threshold=0.5):

        model = self.load(seed)

        x = self.preprocess(image)

        start = time.perf_counter()

        with torch.inference_mode():

            quality_output, synthetic_logit = model(x)

            raw_logit = synthetic_logit.reshape(-1)[0]

            probability = float(
                torch.sigmoid(
                    raw_logit.to(torch.float64)
                ).item()
            )

            quality_score = float(
                quality_output.reshape(-1)[0].item()
            )

            raw = float(raw_logit.item())

        latency = (
            time.perf_counter() - start
        ) * 1000

        del x
        gc.collect()

        return {
            "quality_score": quality_score,
            "synthetic_logit": raw,
            "synthetic_probability": probability,
            "predicted_label": (
                "Synthetic"
                if probability >= threshold
                else "Real"
            ),
            "threshold": float(threshold),
            "latency_ms": float(latency)
        }
