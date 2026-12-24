/**
 * Prepares a receipt photo or payment screenshot for the receipt task:
 * checks the type, shrinks big images to at most 1600 px as JPEG, and returns
 * base64 that fits the server's limit (2,000,000 base64 characters, ~1.5 MB).
 */
export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_SIDE = 1600;
export const MAX_BASE64_CHARS = 2_000_000;
const MAX_INPUT_BYTES = 20 * 1024 * 1024;
const SHRINK_OVER_BYTES = 1.2 * 1024 * 1024;

export class ReceiptImageError extends Error {}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new ReceiptImageError("That file could not be opened as an image."));
    };
    img.src = url;
  });
}

function readAsDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new ReceiptImageError("That file could not be read. Try another image."));
    reader.readAsDataURL(blob);
  });
}

function toJpeg(img, quality) {
  const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext("2d");
  // JPEG has no transparency; paint white behind PNG screenshots.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new ReceiptImageError("That image could not be resized."))), "image/jpeg", quality),
  );
}

/** Returns { base64, mimeType, previewUrl, width, height, resized }. */
export async function prepareReceiptImage(file) {
  if (!file) throw new ReceiptImageError("Choose an image first.");
  if (!ACCEPTED_TYPES.includes(file.type)) {
    throw new ReceiptImageError("Use a JPG, PNG or WebP image. Other file types can't be read.");
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new ReceiptImageError("That image is over 20 MB. Use a screenshot or a smaller photo.");
  }

  const img = await loadImage(file);
  const tooBig = Math.max(img.naturalWidth, img.naturalHeight) > MAX_SIDE || file.size > SHRINK_OVER_BYTES;

  let blob = file;
  let mimeType = file.type;
  if (tooBig) {
    blob = await toJpeg(img, 0.85);
    if (blob.size > SHRINK_OVER_BYTES) blob = await toJpeg(img, 0.7);
    mimeType = "image/jpeg";
  }

  const dataUrl = await readAsDataUrl(blob);
  const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  if (base64.length > MAX_BASE64_CHARS) {
    throw new ReceiptImageError("That image is too large to send, even after shrinking it (limit about 1.5 MB). Try a cropped screenshot.");
  }

  const scale = tooBig ? Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight)) : 1;
  return {
    base64,
    mimeType,
    previewUrl: dataUrl,
    width: Math.round(img.naturalWidth * scale),
    height: Math.round(img.naturalHeight * scale),
    sizeBytes: blob.size,
    resized: tooBig,
  };
}
