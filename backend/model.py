
from pathlib import Path
import time

import numpy as np
from PIL import Image

import torch
import torch.nn as nn
from torchvision import models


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

        self.device = torch.device(
            "cuda" if torch.cuda.is_available() else "cpu"
        )

        self.files = {
            "Seed 42": "best_auditor_seed42.pt",
            "Seed 123": "best_auditor_seed123.pt",
            "Seed 2024": "best_auditor_seed2024.pt"
        }

        self.cache = {}

    def available(self):

        return {
            key: (self.folder / filename).exists()
            for key, filename in self.files.items()
        }

    def load(self, seed):

        if seed not in self.files:
            raise ValueError("Unknown checkpoint seed.")

        if seed not in self.cache:

            path = self.folder / self.files[seed]

            if not path.exists():
                raise FileNotFoundError(
                    f"Checkpoint missing: {path}"
                )

            try:
                state = torch.load(
                    path,
                    map_location=self.device,
                    weights_only=True
                )

            except TypeError:
                state = torch.load(
                    path,
                    map_location=self.device
                )

            model = QualityAuditor().to(self.device)

            model.load_state_dict(
                state,
                strict=True
            )

            model.eval()

            self.cache[seed] = model

        return self.cache[seed]

    def preprocess(self, image):

        image = image.convert("RGB")

        if image.size != (224, 224):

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

        return tensor.unsqueeze(0).to(self.device)

    def predict(self, image, seed, threshold=0.5):

        model = self.load(seed)

        x = self.preprocess(image)

        if self.device.type == "cuda":
            torch.cuda.synchronize()

        start = time.perf_counter()

        with torch.inference_mode():

            quality_output, synthetic_logit = model(x)

            raw_logit = synthetic_logit.reshape(-1)[0]

            # Convert the original logit to float64 before sigmoid.
            # This preserves very small non-zero probabilities.
            probability_tensor = torch.sigmoid(
                raw_logit.to(torch.float64)
            )

            probability = float(
                probability_tensor.cpu().item()
            )

            quality_score = float(
                quality_output.reshape(-1)[0].cpu().item()
            )

            raw = float(raw_logit.cpu().item())

        if self.device.type == "cuda":
            torch.cuda.synchronize()

        latency = (
            time.perf_counter() - start
        ) * 1000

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
