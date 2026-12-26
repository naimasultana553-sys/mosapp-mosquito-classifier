"""FastAPI service for the MOSAPP mosquito classification website.

Serves the frontend and exposes /health and /predict. It reads the deployment
config shipped with the model bundle (when available) and replicates the
bundle's reference preprocessing, temperature calibration, and OOD rejection.
"""

from __future__ import annotations

import json
import os
from io import BytesIO
from pathlib import Path

os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")

import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from PIL import Image, UnidentifiedImageError

BASE_DIR = Path(__file__).resolve().parent.parent
BUNDLE_DIR = BASE_DIR / "mosquito_web_deploy_bundle"
CLASSES_PATH = BASE_DIR / "class_names (1).json"
CONFIG_PATH = BASE_DIR / "model_config (1).json"
BUNDLE_CONFIG_PATH = BUNDLE_DIR / "deploy_config.json"
FRONTEND_DIR = BASE_DIR / "public"

MAX_UPLOAD_BYTES = 10 * 1024 * 1024
ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/bmp",
}


def _load_json(path: Path, fallback):
    try:
        with path.open("r", encoding="utf-8") as handle:
            return json.load(handle)
    except (OSError, json.JSONDecodeError):
        return fallback


def _find_model():
    """Pick the model to serve: prefer ONNX, then Keras, from bundle/root."""
    search_dirs = [BUNDLE_DIR, BASE_DIR]
    for ext in ("*.onnx", "*.keras", "*.h5"):
        for directory in search_dirs:
            candidates = sorted(directory.glob(ext))
            if candidates:
                preferred = [
                    p for p in candidates
                    if "mosquito" in p.name.lower() or "model" in p.name.lower()
                ]
                return (preferred or candidates)[0], ext.lstrip("*.")
    return None, None


def _median_border_rgb(pixels: np.ndarray) -> np.ndarray:
    """Median color of the outer 1-pixel border (matches web_inference.js)."""
    top = pixels[0, :, :].reshape(-1, 3)
    bottom = pixels[-1, :, :].reshape(-1, 3)
    left = pixels[:, 0, :].reshape(-1, 3)
    right = pixels[:, -1, :].reshape(-1, 3)
    border = np.concatenate([top, bottom, left, right], axis=0)
    return np.floor(np.median(border, axis=0)).astype(np.uint8)


def _pad_and_resize(image: Image.Image, size: int) -> Image.Image:
    """Center-pad non-square images with the median border color, then resize."""
    width, height = image.size
    if width != height:
        pixels = np.asarray(image, dtype=np.uint8)
        pad_rgb = _median_border_rgb(pixels)
        side = max(width, height)
        padded = Image.new("RGB", (side, side), tuple(int(v) for v in pad_rgb))
        padded.paste(image, ((side - width) // 2, (side - height) // 2))
        image = padded
    return image.resize((size, size), Image.Resampling.LANCZOS)


def _probabilities(scores: np.ndarray) -> np.ndarray:
    """Turn logits/scores into a normalized probability vector."""
    scores = np.asarray(scores, dtype=np.float64).reshape(-1)
    shifted = scores - scores.max()
    exp = np.exp(shifted)
    total = exp.sum()
    return exp / total if total > 0 else np.full_like(exp, 1.0 / len(exp))


def _logsumexp(scores: np.ndarray) -> float:
    scores = np.asarray(scores, dtype=np.float64).reshape(-1)
    max_val = scores.max()
    return float(max_val + np.log(np.exp(scores - max_val).sum()))


BUNDLE_CONFIG = _load_json(BUNDLE_CONFIG_PATH, None)
LEGACY_CLASSES = _load_json(CLASSES_PATH, ["AEDES", "ANOPHELES", "CULEX"])
LEGACY_CONFIG = _load_json(CONFIG_PATH, {"input_size": [224, 224]})

# Prefer the bundle's deploy_config.json when present; fall back to root JSONs.
CLASS_NAMES = BUNDLE_CONFIG.get("class_names", LEGACY_CLASSES) if BUNDLE_CONFIG else LEGACY_CLASSES
ACTIVE_CONFIG = BUNDLE_CONFIG or LEGACY_CONFIG
PREPROCESSING = ACTIVE_CONFIG.get("preprocessing", {})
POSTPROCESSING = ACTIVE_CONFIG.get("postprocessing", {})
OOD_REJECTION = ACTIVE_CONFIG.get("ood_rejection", {})
INPUT_SIZE = int(ACTIVE_CONFIG.get("input_size", ACTIVE_CONFIG.get("input_shape", [1, 3, 224, 224])[-1]))
PAD_TO_SQUARE = bool(
    PREPROCESSING.get("pad_to_square", False)
    or PREPROCESSING.get("pad_color_mode") == "median_border_rgb"
)
TEMPERATURE = float(POSTPROCESSING.get("temperature", 1.0) or 1.0)
USE_TEMPERATURE = bool(POSTPROCESSING.get("apply_temperature_after_onnx", False))
ENERGY_THRESHOLD = OOD_REJECTION.get("energy_threshold")
MAX_LOGIT_THRESHOLD = OOD_REJECTION.get("max_logit_threshold")
REJECT_LABEL = OOD_REJECTION.get("reject_label", "UNKNOWN / TRAP_DEBRIS")

MEAN = np.asarray(
    PREPROCESSING.get("normalize_mean", ACTIVE_CONFIG.get("mean", [0.485, 0.456, 0.406])),
    dtype=np.float32,
).reshape(1, 3, 1, 1)
STD = np.asarray(
    PREPROCESSING.get("normalize_std", ACTIVE_CONFIG.get("std", [0.229, 0.224, 0.225])),
    dtype=np.float32,
).reshape(1, 3, 1, 1)

MODEL_PATH, MODEL_KIND = _find_model()
ONNX_SESSION = None
ONNX_INPUT_NAME = None
ONNX_OUTPUT_NAME = None
KERAS_MODEL = None

if MODEL_KIND == "onnx":
    import onnxruntime as ort

    ONNX_SESSION = ort.InferenceSession(
        str(MODEL_PATH), providers=["CPUExecutionProvider"]
    )
    ONNX_INPUT_NAME = ONNX_SESSION.get_inputs()[0].name
    ONNX_OUTPUT_NAME = (
        BUNDLE_CONFIG.get("output_name") if BUNDLE_CONFIG else None
    ) or ONNX_SESSION.get_outputs()[0].name
    ONNX_SESSION.run(
        None, {ONNX_INPUT_NAME: np.zeros((1, 3, INPUT_SIZE, INPUT_SIZE), dtype=np.float32)}
    )
elif MODEL_KIND in ("keras", "h5"):
    import tensorflow as tf

    KERAS_MODEL = tf.keras.models.load_model(MODEL_PATH, compile=False)
    KERAS_MODEL.predict(
        np.zeros((1, INPUT_SIZE, INPUT_SIZE, 3), dtype=np.float32),
        verbose=0,
    )
else:
    raise RuntimeError(
        "No model file found. Place a trained .onnx (preferred) or .keras/.h5 model "
        "in mosquito_web_deploy_bundle/ or the project root."
    )


app = FastAPI(title="MOSAPP Mosquito Classifier API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "classes": CLASS_NAMES,
        "input_size": INPUT_SIZE,
        "model_backend": MODEL_KIND,
        "model_file": MODEL_PATH.name if MODEL_PATH else None,
    }


@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    """Accept one image and return the predicted class plus all class scores."""
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=415,
            detail="Please upload a JPG, PNG, WEBP, or BMP image.",
        )

    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Image is larger than 10 MB.")

    try:
        image = Image.open(BytesIO(data)).convert("RGB")
    except (UnidentifiedImageError, OSError):
        raise HTTPException(status_code=400, detail="Could not read this image.")

    if PAD_TO_SQUARE:
        image = _pad_and_resize(image, INPUT_SIZE)
    else:
        image = image.resize((INPUT_SIZE, INPUT_SIZE), Image.Resampling.BILINEAR)
    pixels = np.asarray(image, dtype=np.float32)

    ood_rejected = False
    energy_score = None
    max_logit = None

    if MODEL_KIND == "onnx":
        # Training used torchvision Normalize(mean, std) on [0, 1] RGB images.
        batch = pixels / 255.0
        batch = np.transpose(batch, (2, 0, 1))
        batch = (batch[None, ...] - MEAN) / STD
        raw = ONNX_SESSION.run(
            None, {ONNX_INPUT_NAME: batch.astype(np.float32)}
        )[0]
        raw_scores = np.asarray(raw, dtype=np.float64).reshape(-1)
        if BUNDLE_CONFIG and POSTPROCESSING.get("onnx_outputs_raw_logits", True):
            energy_score = -_logsumexp(raw_scores)
            max_logit = float(raw_scores.max())
            if ENERGY_THRESHOLD is not None or MAX_LOGIT_THRESHOLD is not None:
                ood_rejected = bool(
                    (ENERGY_THRESHOLD is not None and energy_score > float(ENERGY_THRESHOLD))
                    or (MAX_LOGIT_THRESHOLD is not None and max_logit < float(MAX_LOGIT_THRESHOLD))
                )
        scores = _probabilities(raw_scores / TEMPERATURE if USE_TEMPERATURE else raw_scores)
    else:
        # Keras model contains its own Rescaling layer and receives raw 0-255 RGB.
        batch = np.expand_dims(pixels, axis=0)
        output = KERAS_MODEL.predict(batch, verbose=0)[0]
        scores = _probabilities(output)

    index = int(np.argmax(scores))
    species = CLASS_NAMES[index] if index < len(CLASS_NAMES) else str(index)
    label = REJECT_LABEL if ood_rejected else species

    response = {
        "predicted_class": label,
        "top_species": species,
        "confidence": round(float(scores[index]), 4),
        "probabilities": {
            name: round(float(score), 4)
            for name, score in zip(CLASS_NAMES, scores)
        },
        "ood_rejected": ood_rejected,
    }
    if energy_score is not None:
        response["energy_score"] = round(energy_score, 4)
        response["max_logit"] = round(max_logit, 4)
    return response


# On Vercel the public/ directory is served by the platform CDN. Locally,
# mount it after the API routes so /predict stays reachable.
if not os.environ.get("VERCEL"):
    app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
