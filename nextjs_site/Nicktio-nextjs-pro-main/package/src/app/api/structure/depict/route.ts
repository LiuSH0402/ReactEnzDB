import { NextResponse } from "next/server";
import { depictMolecule, DepictionError } from "@/lib/moleculeDepiction";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

export async function POST(request: Request) {
  try {
    // Bound streamed bodies as well as requests that declare Content-Length.
    const reader = request.body?.getReader();
    if (!reader) throw new DepictionError("Provide molecule SMILES.", 400);
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 16000) { await reader.cancel(); throw new DepictionError("Request is too large.", 413); }
      chunks.push(value);
    }
    let body;
    try { body = JSON.parse(Buffer.concat(chunks).toString("utf8")); }
    catch { throw new DepictionError("Provide valid JSON with molecule SMILES.", 400); }
    const smiles = typeof body?.smiles === "string" ? body.smiles.trim() : "";
    if (!smiles || smiles.length > 2000) throw new DepictionError("Provide molecule SMILES of at most 2,000 characters.", 400);
    return new Response(await depictMolecule(smiles), { headers: { ...headers, "Content-Type": "image/svg+xml; charset=utf-8" } });
  } catch (error) {
    const known = error instanceof DepictionError;
    return NextResponse.json({ error: known ? error.message : "Structure drawing is temporarily unavailable." }, { status: known ? error.status : 503, headers });
  }
}
