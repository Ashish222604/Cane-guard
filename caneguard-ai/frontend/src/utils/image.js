import { ACCEPTED_IMAGE_TYPES, MAX_UPLOAD_MB } from '../config';

export function validateImageFile(file) {
  if (!file) return 'No file selected.';
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    return 'Only JPG, PNG, and WebP images are supported.';
  }
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
    return `Image is larger than ${MAX_UPLOAD_MB} MB.`;
  }
  return null;
}

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read this image.'));
    img.src = src;
  });
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read this file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Render user edits (rotate, brightness, zoom, center-crop) into a new JPEG.
 * The backend therefore analyses exactly what the user sees in the preview.
 */
export async function renderEditedImage(file, edits = {}) {
  const { rotation = 0, brightness = 100, zoom = 1, crop = false } = edits;
  const dataUrl = await fileToDataUrl(file);
  const img = await loadImage(dataUrl);

  const cropInset = crop ? 0.1 : 0;
  const sx = img.width * cropInset;
  const sy = img.height * cropInset;
  const sw = img.width - sx * 2;
  const sh = img.height - sy * 2;

  const rotated = rotation % 180 !== 0;
  const baseW = rotated ? sh : sw;
  const baseH = rotated ? sw : sh;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(baseW);
  canvas.height = Math.round(baseH);
  const ctx = canvas.getContext('2d');
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.filter = `brightness(${brightness}%)`;
  const drawW = rotated ? canvas.height : canvas.width;
  const drawH = rotated ? canvas.width : canvas.height;
  const scaledW = drawW * zoom;
  const scaledH = drawH * zoom;
  ctx.drawImage(img, sx, sy, sw, sh, -scaledW / 2, -scaledH / 2, scaledW, scaledH);

  const blob = await new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.92),
  );
  if (!blob) throw new Error('Could not prepare the edited image.');
  const name = file.name.replace(/\.[^.]+$/, '') || 'leaf';
  return new File([blob], `${name}-edited.jpg`, { type: 'image/jpeg' });
}

/**
 * Lightweight client-side quality estimate. The authoritative quality check
 * runs in OpenCV on the backend; this gives immediate feedback while editing.
 */
export async function estimateImageQuality(file) {
  const dataUrl = await fileToDataUrl(file);
  const img = await loadImage(dataUrl);
  const size = 320;
  const scale = Math.min(1, size / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  let lumaSum = 0;
  let greenPixels = 0;
  const gray = new Float32Array(w * h);
  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    gray[p] = luma;
    lumaSum += luma;
    if (g > 55 && g > r * 1.06 && g > b * 1.12) greenPixels += 1;
  }
  const brightness = lumaSum / (w * h);

  // 4-neighbour Laplacian variance as a focus proxy.
  let lapSum = 0;
  let lapSqSum = 0;
  let count = 0;
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const idx = y * w + x;
      const lap =
        -4 * gray[idx] + gray[idx - 1] + gray[idx + 1] + gray[idx - w] + gray[idx + w];
      lapSum += lap;
      lapSqSum += lap * lap;
      count += 1;
    }
  }
  const mean = count ? lapSum / count : 0;
  const sharpness = count ? lapSqSum / count - mean * mean : 0;
  const greenRatio = greenPixels / (w * h);

  return {
    brightness: Math.round(brightness),
    sharpness: Number(sharpness.toFixed(1)),
    greenRatio: Number(greenRatio.toFixed(3)),
    lighting: brightness >= 55 && brightness <= 225,
    focus: sharpness >= 60,
    leafDetected: greenRatio >= 0.12,
  };
}
