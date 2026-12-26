/**
 * MosquitoLiteNet Browser Inference Worker (onnxruntime-web)
 *
 * Replicates Python inference identically without lossy JPEG re-encoding:
 *   1. Median-border square padding + high-quality resize to 224x224 (pad_and_resize_rgb)
 *   2. [0, 1] scaling + ImageNet mean/std normalization (NCHW Float32)
 *   3. Raw-logit ONNX inference (WebGPU preferred, automatic WASM SIMD fallback)
 *   4. Energy (-logsumexp(logits)) + Max-Logit OOD trap-debris rejection
 *   5. Post-export temperature scaling (logits / T) -> calibrated softmax probabilities
 *
 * MAIN THREAD USAGE EXAMPLE (ESM):
 *   const worker = new Worker(new URL('./web_inference.js', import.meta.url), { type: 'module' });
 *   worker.postMessage({ type: 'init', baseUrl: '/models/mosquito' });
 *   const bitmap = await createImageBitmap(fileOrBlob); // Lossless decode, no JPEG re-encoding
 *   worker.postMessage({ type: 'predict', id: 'req-1', bitmap }, [bitmap]);
 *   worker.onmessage = ({ data }) => console.log(data);
 */

import * as ort from 'onnxruntime-web';

let session = null;
let config = null;
let activeProvider = 'wasm';

/** Compute exact median of a Uint8Array matching Python int(np.median(...)). */
function medianUint8(arr) {
  const sorted = Uint8Array.from(arr).sort((a, b) => a - b);
  const n = sorted.length;
  const mid = n >> 1;
  return (n & 1) === 1 ? sorted[mid] : Math.floor((sorted[mid - 1] + sorted[mid]) / 2);
}

/** Exact browser equivalent of Python's compute_median_border_color(). */
function computeMedianBorderRGB(rgba, width, height) {
  const borderCount = 2 * width + 2 * height;
  const rVals = new Uint8Array(borderCount);
  const gVals = new Uint8Array(borderCount);
  const bVals = new Uint8Array(borderCount);
  let k = 0;

  // Top row (y = 0)
  for (let x = 0; x < width; x++) {
    const idx = x * 4;
    rVals[k] = rgba[idx];
    gVals[k] = rgba[idx + 1];
    bVals[k] = rgba[idx + 2];
    k++;
  }
  // Bottom row (y = height - 1)
  const bottomOffset = (height - 1) * width * 4;
  for (let x = 0; x < width; x++) {
    const idx = bottomOffset + x * 4;
    rVals[k] = rgba[idx];
    gVals[k] = rgba[idx + 1];
    bVals[k] = rgba[idx + 2];
    k++;
  }
  // Left column (x = 0)
  for (let y = 0; y < height; y++) {
    const idx = y * width * 4;
    rVals[k] = rgba[idx];
    gVals[k] = rgba[idx + 1];
    bVals[k] = rgba[idx + 2];
    k++;
  }
  // Right column (x = width - 1)
  for (let y = 0; y < height; y++) {
    const idx = (y * width + (width - 1)) * 4;
    rVals[k] = rgba[idx];
    gVals[k] = rgba[idx + 1];
    bVals[k] = rgba[idx + 2];
    k++;
  }

  return [medianUint8(rVals), medianUint8(gVals), medianUint8(bVals)];
}

/**
 * Exact browser equivalent of pad_and_resize_rgb + Normalize -> Float32 NCHW tensor.
 * Uses OffscreenCanvas directly on ImageBitmap (zero lossy JPEG re-encoding).
 */
function preprocessImageBitmap(bitmap, cfg) {
  const targetSize = cfg.input_size;
  const mean = cfg.preprocessing.normalize_mean;
  const std = cfg.preprocessing.normalize_std;

  const w = bitmap.width;
  const h = bitmap.height;

  // 1. Read original RGBA pixels to compute median border color
  const origCanvas = new OffscreenCanvas(w, h);
  const origCtx = origCanvas.getContext('2d', { willReadFrequently: true });
  origCtx.drawImage(bitmap, 0, 0, w, h);

  let squareCanvas = origCanvas;
  if (w !== h) {
    const origData = origCtx.getImageData(0, 0, w, h).data;
    const [pr, pg, pb] = computeMedianBorderRGB(origData, w, h);
    const maxSide = Math.max(w, h);

    squareCanvas = new OffscreenCanvas(maxSide, maxSide);
    const sqCtx = squareCanvas.getContext('2d');
    sqCtx.fillStyle = `rgb(${pr}, ${pg}, ${pb})`;
    sqCtx.fillRect(0, 0, maxSide, maxSide);
    sqCtx.drawImage(origCanvas, Math.floor((maxSide - w) / 2), Math.floor((maxSide - h) / 2));
  }

  // 2. Resize square canvas to targetSize x targetSize
  const outCanvas = new OffscreenCanvas(targetSize, targetSize);
  const outCtx = outCanvas.getContext('2d', { willReadFrequently: true });
  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';
  outCtx.drawImage(squareCanvas, 0, 0, targetSize, targetSize);

  const rgba = outCtx.getImageData(0, 0, targetSize, targetSize).data;

  // 3. Convert RGBA uint8 -> normalized Float32 NCHW [1, 3, H, W]
  const area = targetSize * targetSize;
  const chw = new Float32Array(3 * area);
  for (let i = 0; i < area; i++) {
    const p = i * 4;
    chw[i]            = (rgba[p]     / 255.0 - mean[0]) / std[0];
    chw[area + i]     = (rgba[p + 1] / 255.0 - mean[1]) / std[1];
    chw[2 * area + i] = (rgba[p + 2] / 255.0 - mean[2]) / std[2];
  }
  return new ort.Tensor('float32', chw, [1, 3, targetSize, targetSize]);
}

function logSumExp(arr) {
  let maxVal = -Infinity;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] > maxVal) maxVal = arr[i];
  }
  let sumExp = 0.0;
  for (let i = 0; i < arr.length; i++) {
    sumExp += Math.exp(arr[i] - maxVal);
  }
  return maxVal + Math.log(sumExp);
}

function softmaxWithTemperature(rawLogits, temperature) {
  const scaled = new Float64Array(rawLogits.length);
  let maxVal = -Infinity;
  for (let i = 0; i < rawLogits.length; i++) {
    scaled[i] = rawLogits[i] / temperature;
    if (scaled[i] > maxVal) maxVal = scaled[i];
  }
  const exps = new Float64Array(rawLogits.length);
  let sumExp = 0.0;
  for (let i = 0; i < rawLogits.length; i++) {
    exps[i] = Math.exp(scaled[i] - maxVal);
    sumExp += exps[i];
  }
  const probs = new Array(rawLogits.length);
  for (let i = 0; i < rawLogits.length; i++) {
    probs[i] = exps[i] / sumExp;
  }
  return probs;
}

/** Verify SHA-256 checksum of downloaded ONNX ArrayBuffer when SubtleCrypto is available. */
async function verifySha256(buffer, expectedHex) {
  if (!expectedHex || !self.crypto || !self.crypto.subtle) return true;
  const digest = await self.crypto.subtle.digest('SHA-256', buffer);
  const actualHex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  if (actualHex !== expectedHex.toLowerCase()) {
    throw new Error(`ONNX checksum mismatch: expected ${expectedHex}, got ${actualHex}`);
  }
  return true;
}

async function initModel(baseUrl = '.', wasmPaths = undefined) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const cfgResp = await fetch(`${cleanBase}/deploy_config.json`);
  if (!cfgResp.ok) throw new Error(`Failed to fetch deploy_config.json (${cfgResp.status})`);
  config = await cfgResp.json();

  if (wasmPaths) ort.env.wasm.wasmPaths = wasmPaths;
  ort.env.wasm.simd = Boolean(config.onnxruntime_web?.wasm?.simd ?? true);
  ort.env.wasm.proxy = false; // Already running inside a dedicated Web Worker
  ort.env.wasm.numThreads = self.crossOriginIsolated
    ? (config.onnxruntime_web?.wasm?.num_threads ?? 2)
    : 1;

  const modelResp = await fetch(`${cleanBase}/${config.model_filename}`);
  if (!modelResp.ok) throw new Error(`Failed to fetch ${config.model_filename} (${modelResp.status})`);
  const modelBytes = await modelResp.arrayBuffer();
  await verifySha256(modelBytes, config.sha256_checksum);

  const providers = config.onnxruntime_web?.recommended_execution_providers ?? ['webgpu', 'wasm'];
  const graphOpt = config.onnxruntime_web?.graph_optimization_level ?? 'all';

  // Try WebGPU first if available, then fall back cleanly to WASM
  for (const ep of providers) {
    if (ep === 'webgpu' && !('gpu' in self.navigator)) continue;
    try {
      session = await ort.InferenceSession.create(modelBytes, {
        executionProviders: [ep],
        graphOptimizationLevel: graphOpt,
      });
      activeProvider = ep;
      break;
    } catch (_err) {
      session = null;
    }
  }
  if (!session) {
    session = await ort.InferenceSession.create(modelBytes, {
      executionProviders: ['wasm'],
      graphOptimizationLevel: graphOpt,
    });
    activeProvider = 'wasm';
  }

  return {
    provider: activeProvider,
    model: config.model_filename,
    variant: config.model_variant,
    classes: config.class_names,
  };
}

async function predictBitmap(bitmap) {
  if (!session || !config) throw new Error('Model not initialized. Call init first.');

  const t0 = performance.now();
  const inputTensor = preprocessImageBitmap(bitmap, config);
  const feeds = { [config.input_name]: inputTensor };
  const results = await session.run(feeds);
  const rawLogits = Array.from(results[config.output_name].data);
  const latencyMs = performance.now() - t0;

  // OOD Rejection on raw logits (Energy + Max-Logit)
  const energy = -logSumExp(rawLogits);
  const maxLogit = Math.max(...rawLogits);
  const oodCfg = config.ood_rejection;
  const isOod = (energy > oodCfg.energy_threshold) || (maxLogit < oodCfg.max_logit_threshold);

  // Calibrated probabilities via post-export temperature scaling
  const probs = softmaxWithTemperature(rawLogits, config.postprocessing.temperature);
  let topIdx = 0;
  for (let i = 1; i < probs.length; i++) {
    if (probs[i] > probs[topIdx]) topIdx = i;
  }

  const probabilities = {};
  config.class_names.forEach((cls, i) => {
    probabilities[cls] = Number(probs[i].toFixed(4));
  });

  return {
    prediction: isOod ? oodCfg.reject_label : config.class_names[topIdx],
    topSpecies: config.class_names[topIdx],
    confidence: Number(probs[topIdx].toFixed(4)),
    oodRejected: isOod,
    energyScore: Number(energy.toFixed(4)),
    maxLogit: Number(maxLogit.toFixed(4)),
    probabilities,
    latencyMs: Number(latencyMs.toFixed(2)),
    provider: activeProvider,
  };
}

// Web Worker message interface
self.onmessage = async (event) => {
  const { type, id, baseUrl, wasmPaths, bitmap } = event.data;
  try {
    if (type === 'init') {
      const info = await initModel(baseUrl, wasmPaths);
      self.postMessage({ type: 'init_done', id, ok: true, info });
    } else if (type === 'predict') {
      const result = await predictBitmap(bitmap);
      if (bitmap && typeof bitmap.close === 'function') bitmap.close();
      self.postMessage({ type: 'predict_done', id, ok: true, result });
    }
  } catch (err) {
    if (bitmap && typeof bitmap.close === 'function') bitmap.close();
    self.postMessage({ type: 'error', id, ok: false, error: err?.message || String(err) });
  }
};
