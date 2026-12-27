"use client";

import { useEffect, useRef, useState } from "react";
import { receiveExport, type DownloadProgress } from "@/lib/exportDownload";

export default function ExportDownloadButton({ href, label, disabled = false, className = "rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white disabled:opacity-50" }: {
  href: string | (() => string); label: string; disabled?: boolean; className?: string;
}) {
  const controller = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<DownloadProgress | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  useEffect(() => () => controller.current?.abort(), []);
  async function start() {
    if (controller.current) return;
    const active = new AbortController(); controller.current = active;
    setBusy(true); setProgress(null); setMessage("Preparing export…"); setError(false);
    try {
      const endpoint = new URL(typeof href === "function" ? href() : href, window.location.href);
      if (endpoint.pathname === "/api/reactenzdb/export") endpoint.searchParams.set("idScheme", "public");
      const file = await receiveExport(endpoint.toString(), active.signal, value => { setProgress(value); setMessage("Receiving export…"); });
      const url = URL.createObjectURL(file.blob);
      const link = document.createElement("a"); link.href = url; link.download = file.filename;
      document.body.appendChild(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setMessage(`${file.filename} ready. Browser download started.`);
    } catch (cause) {
      setError(!active.signal.aborted);
      setMessage(active.signal.aborted ? "Export cancelled. You can try again." : cause instanceof Error ? cause.message : "Export failed. Please try again.");
    } finally { controller.current = null; setBusy(false); }
  }
  return <div className="min-w-0 max-w-full">
    <div className="flex flex-wrap items-center gap-3">
      <button className={`${className} min-h-11`} type="button" onClick={() => void start()} disabled={disabled || busy}>{busy ? "Exporting…" : label}</button>
      {busy ? <button type="button" className="min-h-11 px-3 text-sm font-bold underline" onClick={() => controller.current?.abort()}>Cancel export</button> : null}
    </div>
    {message ? <p role={error ? "alert" : "status"} className={`mt-2 max-w-md break-words text-xs leading-5 ${error ? "text-red-700" : "text-muted"}`}>{message}{busy && progress ? ` ${(progress.received / 1e6).toFixed(1)} MB${progress.total ? ` / ${(progress.total / 1e6).toFixed(1)} MB` : " received"}` : ""}</p> : null}
  </div>;
}
