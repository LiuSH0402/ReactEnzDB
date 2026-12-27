import { NextResponse } from "next/server";
import { setTimeout as delay } from "node:timers/promises";
import { acquireModelQueueSlot, ModelQueueAbortedError, type ModelQueueSlot } from "@/lib/modelQueue";
import { createStructureImageLimiter, readStructureImage, StructureImageError } from "@/lib/structureImageRequest.mjs";
import { rateLimitClientKey } from "@/lib/rateLimitClientKey.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const serviceUrl = process.env.STRUCTURE_RECOGNITION_SERVICE_URL?.replace(/\/$/, "") ?? "";
const mayRecognize = createStructureImageLimiter();
const replyError = (error: string, status: number) => NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  if (!serviceUrl) return replyError("Image recognition is unavailable here. You can draw the structure or load a MOL/SDF file.", 503);
  let slot: ModelQueueSlot | null = null;
  try {
    const { bytes, contentType } = await readStructureImage(request);
    const address = rateLimitClientKey(request);
    if (!mayRecognize(address)) return replyError("Image recognition limit reached. Please wait a minute and try again.", 429);
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(180_000)]);
    slot = await acquireModelQueueSlot("reactenzdb:image-recognition", signal);
    const body = new Uint8Array(bytes);
    const recognize = () => fetch(`${serviceUrl}/recognize`, {
      method: "POST", headers: { "Content-Type": contentType }, body, signal, cache: "no-store",
    });
    let response = await recognize();
    for (const backoff of [1_000, 2_500, 4_500]) {
      if (response.status !== 429) break;
      await response.body?.cancel();
      await delay(backoff, undefined, { signal });
      response = await recognize();
    }
    const payload = await response.json() as { smiles?: string; molblock?: string; error?: string; engine?: string; needs_review?: boolean };
    if (!response.ok) return replyError(payload.error || "The image could not be recognized. Try another crop or draw it manually.", response.status);
    if (!payload.smiles || payload.smiles.length > 2000 || !payload.molblock || payload.molblock.length > 100_000 || payload.needs_review !== true) {
      return replyError("No usable structure was returned. Try another crop or draw it manually.", 422);
    }
    return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof StructureImageError) return replyError(error.message, error.status);
    if (error instanceof ModelQueueAbortedError || (error instanceof Error && ["AbortError", "TimeoutError"].includes(error.name))) {
      return replyError("The request was cancelled or took too long. Please try again shortly.", 504);
    }
    return replyError("Image recognition is temporarily unavailable. You can draw the structure or load a MOL/SDF file.", 503);
  } finally { await slot?.release(); }
}
