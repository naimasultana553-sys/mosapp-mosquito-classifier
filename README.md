# MOSAPP — Mosquito Vector Identification System

A responsive mobile-style website that uploads one or more mosquito images and
returns the predicted class plus per-class confidence for each image. The UI is based on the provided
`stitch_mosquito_species_classification_web_app.zip` design (source kept in
`ui_design/`), with the static demo screens wired to the real trained model.

## Classes

- `AEDES`
- `ANOPHELES`
- `CULEX`

## Run

```bash
pip install -r requirements.txt
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

Open `http://localhost:8000` on this PC. To test from a phone on the same Wi-Fi,
open `http://<your-pc-ip>:8000`.

The same server serves the frontend (`public/`) and the API. The prediction
endpoint is `POST /predict`.

## Deploy on Vercel

The repo includes `app.py`, `vercel.json` (FastAPI preset), and `.vercelignore`.
Import `naimasultana553-sys/mosapp-mosquito-classifier` in Vercel, or run
`vercel` after logging in. Vercel serves `public/` from its CDN and runs the
FastAPI `/health` and `/predict` endpoints as a Python function.

## Files used

- `mosquito_web_deploy_bundle/mosquito_litenet_fp32.onnx` — active trained ONNX model (with `deploy_config.json`, `verification_report.json`, and `web_inference.js` reference)
- `class_names (1).json` / `model_config (1).json` — fallback class order and input/normalization metadata when no bundle config is present

## Note

On startup the backend loads `mosquito_web_deploy_bundle/deploy_config.json`
(if present) and auto-detects the model file from `mosquito_web_deploy_bundle/`
or the project root (prefers ONNX, falls back to Keras). For the current bundle
it replicates the reference inference: median-border square padding, Lanczos
resize to 224x224, RGB normalization, temperature-scaled calibrated
probabilities (`T = 0.374437`), and energy/max-logit out-of-distribution
rejection (`UNKNOWN / TRAP_DEBRIS`). When swapping in another model, make sure
the config and preprocessing match how it was trained.

The frontend uses plain CSS (no Tailwind CDN) and local specimen images in
`public/assets/`, so it works offline. There is no fake phone status bar
(clock, Wi-Fi, or battery icons) — the header only shows the real engine state.
On screens **640px and wider** it fills the browser like a normal website;
below that it keeps the phone-shaped frame and bottom tab bar for mobile.
The **EN / বা** switch translates every screen, including results, issues,
stats, and status messages, and remembers the choice in `localStorage`.
The header also has a **dark/light theme** toggle; the selected theme is saved
in `localStorage` as `mosapp-theme` and applies to every screen.
Choosing a new image or batch clears the previous results/issues before the new
prediction, so each selected image is shown only once.

The four design screens are:

- **Input** — Image Capture / Single Image / Multiple Image / Upload Folder.
  **Image Capture** opens a live camera view with a shutter button; on devices
  or insecure origins where browser camera access is unavailable, it falls
  back to the device's native camera file input. **Multiple Image** opens a
  multi-select picker. **Upload Folder** opens a folder picker and loads every
  image inside it, ignoring non-image files and reporting oversized files in
  Issues. Selected images appear as thumbnails and the button becomes
  **Identify N Images**.
- **Confidence** — shows the real predicted species, confidence, and a
  probability bar for each of `AEDES`, `ANOPHELES`, and `CULEX`, for every
  selected image.
- **Issues** — real session problems: invalid or oversized files, dark,
  overexposed, or blurry captures, out-of-distribution rejections
  (`UNKNOWN / TRAP_DEBRIS`), low confidence below 60%, and failed API
  calls. Each entry includes actionable guidance.
- **Species & Stats** — species composition, donut chart, and vector
  information computed only from the images identified in the current page
  session. The header status and banner come from the real `GET /health`
  response.
