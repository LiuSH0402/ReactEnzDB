export type DownloadProgress = { received: number; total: number | null };

export async function receiveExport(url: string, signal: AbortSignal, progress: (value: DownloadProgress) => void) {
  const target = new URL(url, window.location.origin);
  const postSelection = target.pathname === "/api/reactenzdb/export" && target.searchParams.has("ids");
  const response = postSelection
    ? await fetch(target.pathname, { method: "POST", body: target.searchParams, signal })
    : await fetch(url, { signal });
  if (!response.ok || response.headers.get("content-type")?.includes("application/json")) {
    const data = await response.json().catch(() => null);
    throw new Error(typeof data?.error === "string" ? data.error : data?.error?.message || `Export failed (${response.status}). Please try again.`);
  }
  const length = Number(response.headers.get("content-length"));
  const total = length > 0 && Number.isFinite(length) ? length : null;
  let received = 0;
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  if (!response.body) throw new Error("The export response was empty. Please try again.");
  const reader = response.body.getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(new Uint8Array(value)); received += value.byteLength;
      progress({ received, total });
    }
  } finally { reader.releaseLock(); }
  if (!received) throw new Error("The export file was empty. Please try again.");
  const disposition = response.headers.get("content-disposition") || "";
  const filename = (disposition.match(/filename="([^"]+)"/)?.[1] || "reactenzdb_export.tsv.gz").replace(/[\\/\r\n]/g, "_");
  return { blob: new Blob(chunks, { type: response.headers.get("content-type") || "application/octet-stream" }), filename };
}
