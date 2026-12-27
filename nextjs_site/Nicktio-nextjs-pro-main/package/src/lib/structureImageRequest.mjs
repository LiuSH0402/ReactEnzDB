import { createHash } from "node:crypto";

export const MAX_STRUCTURE_IMAGE_BYTES = 4 * 1024 * 1024;
export const STRUCTURE_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

export class StructureImageError extends Error {
  /** @param {string} message @param {number} status */
  constructor(message, status) { super(message); this.status = status; }
}

/** @param {Request} request */
export async function readStructureImage(request) {
  const origin = request.headers.get("origin");
  if (origin) {
    let originHost;
    try { originHost = new URL(origin).host; } catch { throw new StructureImageError("Invalid request origin.", 403); }
    if (originHost !== (request.headers.get("host") || new URL(request.url).host)) {
      throw new StructureImageError("Upload images from this website.", 403);
    }
  }
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
  if (!STRUCTURE_IMAGE_TYPES.has(contentType)) throw new StructureImageError("Use a PNG, JPG or WebP image.", 415);
  const length = request.headers.get("content-length");
  if (length && (!/^\d+$/.test(length) || Number(length) > MAX_STRUCTURE_IMAGE_BYTES)) {
    throw new StructureImageError("The image must be 4 MB or smaller.", 413);
  }
  if (!request.body) throw new StructureImageError("Choose a structure image first.", 400);
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_STRUCTURE_IMAGE_BYTES) {
        await reader.cancel();
        throw new StructureImageError("The image must be 4 MB or smaller.", 413);
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  if (!size) throw new StructureImageError("Choose a structure image first.", 400);
  return { contentType, bytes: Buffer.concat(chunks, size) };
}

export function createStructureImageLimiter() {
  const entries = new Map();
  /** @param {string} address @param {number} [now] */
  return (address, now = Date.now()) => {
    for (const [key, bucket] of entries) if (bucket.until <= now) entries.delete(key);
    const key = createHash("sha256").update(address).digest("hex");
    const bucket = entries.get(key) ?? { count: 0, until: now + 60_000 };
    if (!entries.has(key) && entries.size >= 2048) return false;
    bucket.count++;
    entries.set(key, bucket);
    return bucket.count <= 3;
  };
}
