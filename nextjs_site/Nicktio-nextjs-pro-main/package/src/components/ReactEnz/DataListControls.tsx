"use client";

import ExportDownloadButton from "./ExportDownloadButton";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export type ColumnOption = {
  id: string;
  label: string;
  group?: "Identity" | "Relationships" | "Evidence" | "Sequence & annotation" | "Structure" | "Standardization";
  defaultVisible?: boolean;
};

const pageSizeOptions = [20, 50, 100];

export default function DataListControls({
  tableId,
  exportType,
  columns,
  total,
  page,
  pageSize,
  totalPages,
  exportOrder,
  storageVersion = "v1",
}: {
  tableId: string;
  exportType?: "reactions" | "enzymes" | "organisms" | "chassis";
  columns: ColumnOption[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  exportOrder?: { sort: string; dir: string };
  storageVersion?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const storageKey = `reactenzdb:${tableId}:columns:${storageVersion}`;
  const columnMenuRef = useRef<HTMLDivElement>(null);
  const [columnMenuOpen, setColumnMenuOpen] = useState(false);
  const selection = useRef({ scope: "", ids: new Set<string>() });
  const syncSelection = useRef<() => void>(() => {});
  const [selectedCount, setSelectedCount] = useState(0);
  const [exportFormat, setExportFormat] = useState("tsv.gz");
  const [jumpPage, setJumpPage] = useState(String(page));
  useEffect(() => setJumpPage(String(page)), [page]);
  const [visible, setVisible] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(columns.map((column) => [column.id, column.defaultVisible !== false])),
  );

  useEffect(() => {
    const saved = window.localStorage.getItem(storageKey);
    if (!saved) return;
    try {
      setVisible((current) => ({ ...current, ...JSON.parse(saved) }));
    } catch {
      window.localStorage.removeItem(storageKey);
    }
  }, [storageKey]);

  useEffect(() => {
    window.localStorage.setItem(storageKey, JSON.stringify(visible));
    const visibleCount = columns.filter((column) => visible[column.id] ?? true).length;
    document
      .querySelector<HTMLElement>(`[data-table="${tableId}"]`)
      ?.style.setProperty("--reactenz-visible-columns", String(Math.max(1, visibleCount)));
    for (const column of columns) {
      document
        .querySelectorAll(`[data-table="${tableId}"] [data-col="${column.id}"]`)
        .forEach((element) => element.classList.toggle("hidden", !visible[column.id]));
    }
  }, [columns, storageKey, tableId, visible, searchParams]);

  useEffect(() => {
    if (!columnMenuOpen) return;

    function onPointerDown(event: PointerEvent) {
      if (!columnMenuRef.current?.contains(event.target as Node)) {
        setColumnMenuOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setColumnMenuOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [columnMenuOpen]);

  useEffect(() => {
    const filters = new URLSearchParams(searchParams.toString());
    for (const key of ["page", "pageSize", "sort", "dir"]) filters.delete(key);
    filters.sort();
    const scope = `${pathname}?${filters}`;
    const key = `reactenzdb:${tableId}:selection`;
    if (selection.current.scope !== scope) {
      let ids: string[] = [];
      try {
        const saved = JSON.parse(sessionStorage.getItem(key) || "null");
        if (saved?.scope === scope && Array.isArray(saved.ids)) ids = saved.ids;
      } catch { /* Selection still works in memory when storage is unavailable. */ }
      selection.current = { scope, ids: new Set(ids) };
    }
    const ids = selection.current.ids;
    const table = document.querySelector(`[data-table="${tableId}"]`);
    const rows = Array.from(table?.querySelectorAll<HTMLInputElement>("input[data-row-select]") ?? []);
    const header = table?.querySelector<HTMLInputElement>("input[data-select-page]");
    function sync() {
      let checked = 0;
      for (const row of rows) {
        row.checked = ids.has(row.value);
        if (row.checked) checked++;
      }
      if (header) {
        header.checked = checked > 0 && checked === rows.length;
        header.indeterminate = checked > 0 && checked < rows.length;
      }
      setSelectedCount(ids.size);
      try { sessionStorage.setItem(key, JSON.stringify({ scope, ids: [...ids] })); } catch {}
    }
    function change(event: Event) {
      const input = event.target;
      if (!(input instanceof HTMLInputElement)) return;
      const changed = input === header ? rows : input.hasAttribute("data-row-select") ? [input] : [];
      for (const row of changed) {
        if (input.checked) ids.add(row.value);
        else ids.delete(row.value);
      }
      if (changed.length) sync();
    }
    syncSelection.current = sync;
    sync();
    table?.addEventListener("change", change);
    return () => table?.removeEventListener("change", change);
  }, [pathname, tableId, page, pageSize, searchParams]);

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams.toString());
    next.set(key, value);
    if (key !== "page") next.set("page", "1");
    router.push(`${pathname}?${next.toString()}`);
  }

  function goToPage(nextPage: number) {
    updateParam("page", String(Math.max(1, Math.min(totalPages, nextPage))));
  }

  function downloadUrl(type: NonNullable<typeof exportType>) {
    const next = new URLSearchParams(searchParams.toString());
    const ids = [...selection.current.ids];
    next.set("type", type);
    next.set("format", exportFormat);
    if (exportOrder) {
      next.set("sort", exportOrder.sort);
      next.set("dir", exportOrder.dir);
    }
    next.set(
      "columns",
      columns
        .filter((column) => visible[column.id] ?? true)
        .map((column) => column.id)
        .join(","),
    );
    if (ids.length) next.set("ids", ids.join(","));
    else next.delete("ids");
    next.delete("page");
    next.delete("pageSize");
    return `/api/reactenzdb/export?${next.toString()}`;
  }

  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(total, page * pageSize);
  const visibleCount = columns.filter((column) => visible[column.id] ?? true).length;
  const columnGroups = Array.from(new Set(columns.map((column) => column.group ?? "Identity"))).map((group) => ({
    group,
    columns: columns.filter((column) => (column.group ?? "Identity") === group),
  }));

  return (
    <div className="reactenz-list-controls mb-3 flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3 dark:border-dark_border">
      <div className="flex max-w-full flex-wrap items-start gap-2">
        <div className="reactenz-list-status reactenz-list-control-offset flex flex-col justify-center gap-0.5">
          <div className="text-sm font-bold leading-tight text-midnight_text dark:text-white">
            Showing {first.toLocaleString()}-{last.toLocaleString()} of {total.toLocaleString()} records
          </div>
          <div className="text-sm leading-tight text-muted">
            Page {Math.min(page, totalPages).toLocaleString()} of {totalPages.toLocaleString()}
          </div>
        </div>
        <div className="reactenz-list-control-offset flex gap-1.5">
          <button type="button" className="reactenz-list-control rounded-lg border border-border px-2.5 text-sm font-bold disabled:opacity-40 dark:border-dark_border" disabled={page <= 1} onClick={() => goToPage(page - 1)}>
            Prev
          </button>
          <button type="button" className="reactenz-list-control rounded-lg border border-border px-2.5 text-sm font-bold disabled:opacity-40 dark:border-dark_border" disabled={page >= totalPages} onClick={() => goToPage(page + 1)}>
            Next
          </button>
        </div>
        <form className="flex items-end gap-1.5" onSubmit={event => { event.preventDefault(); const target = Number(jumpPage); if (Number.isInteger(target) && target >= 1 && target <= totalPages) goToPage(target); }}>
          <label className="reactenz-list-field text-sm font-bold">
            Go to page
            <input className="reactenz-list-control w-16 rounded-lg border border-border bg-white px-2 dark:bg-dark_b" type="number" min="1" max={totalPages} step="1" required value={jumpPage} onChange={event => setJumpPage(event.target.value)} />
          </label>
          <button className="reactenz-list-control rounded-lg border border-border px-2.5 text-sm font-bold dark:border-dark_border" type="submit">Go</button>
        </form>
      </div>

      <div className="flex min-w-0 max-w-full flex-wrap items-start gap-2 lg:ml-auto">
        {exportType && <>
          <label className="reactenz-list-field text-sm font-bold">Export format
            <select className="reactenz-list-control w-36 rounded-lg border border-border bg-white px-2 dark:bg-dark_b" value={exportFormat} onChange={event => setExportFormat(event.target.value)}>
              <option value="tsv.gz">TSV (.gz)</option><option value="xml">Excel XML (.xml)</option>
            </select>
          </label>
          <div className="reactenz-list-control-offset min-w-0 max-w-full">
            {selectedCount > 0 && <button type="button" className="mr-2 text-sm font-bold text-primary" onClick={() => {
              selection.current.ids.clear();
              syncSelection.current();
            }}>Clear selection</button>}
            <ExportDownloadButton
              href={() => downloadUrl(exportType)}
              disabled={total === 0 || visibleCount === 0}
              label={selectedCount ? `Export ${selectedCount} selected rows` : `Export ${total.toLocaleString()} filtered rows`}
              className="reactenz-list-control rounded-lg bg-primary px-2.5 text-sm font-bold text-white disabled:opacity-50"
            />
          </div>
        </>}

        <div className="reactenz-list-control-offset relative max-w-full" ref={columnMenuRef}>
          <button
            type="button"
            aria-expanded={columnMenuOpen}
            onClick={() => setColumnMenuOpen((open) => !open)}
            className="reactenz-list-control inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 text-sm font-semibold text-primary hover:bg-hero-bg dark:border-dark_border dark:hover:bg-dark_b"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M4 5h16" />
              <path d="M4 12h16" />
              <path d="M4 19h16" />
              <path d="M8 5v14" />
              <path d="M16 5v14" />
            </svg>
            Select columns · {visibleCount}/{columns.length}
          </button>
          {columnMenuOpen ? (
            <div role="group" aria-label="Choose table columns" className="fixed left-4 right-4 top-24 z-50 mt-3 max-h-[70vh] w-auto lg:absolute lg:left-auto lg:right-0 lg:top-auto lg:w-[min(760px,92vw)] overflow-y-auto rounded-2xl border border-border bg-white p-5 shadow-xl dark:border-dark_border dark:bg-darkmode">
              <div className="mb-1 text-sm font-black uppercase tracking-[0.14em] text-midnight_text dark:text-white">Choose table columns</div>
              <p className="mb-4 text-sm leading-5 text-muted">Columns are grouped to match the information architecture used on each record detail page.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                {columnGroups.map(({ group, columns: groupedColumns }) => (
                  <section key={group} className="rounded-xl border border-border/80 bg-hero-bg/45 p-3 dark:border-dark_border dark:bg-dark_b/60">
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <h3 className="reactenz-column-group-title font-bold uppercase text-primary">{group}</h3>
                      <button
                        type="button"
                        className="text-xs font-bold text-muted hover:text-primary"
                        onClick={() => setVisible((current) => ({
                          ...current,
                          ...Object.fromEntries(groupedColumns.map((column) => [column.id, true])),
                        }))}
                      >
                        Show group
                      </button>
                    </div>
                    <div className="grid gap-1">
                      {groupedColumns.map((column) => (
                        <label key={column.id} className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-semibold hover:bg-white dark:hover:bg-darkmode">
                          <input
                            type="checkbox"
                            checked={visible[column.id] ?? true}
                            onChange={(event) => setVisible((current) => ({ ...current, [column.id]: event.target.checked }))}
                          />
                          {column.label}
                        </label>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" className="min-h-11 rounded-lg border border-primary px-4 font-bold text-primary" onClick={() => setColumnMenuOpen(false)}>Done</button>
                <button type="button" className="rounded-lg bg-primary px-3 py-2 text-sm font-bold text-white" onClick={() => setVisible(Object.fromEntries(columns.map((column) => [column.id, true])))}>
                  Select all
                </button>
                <button type="button" className="rounded-lg border border-border px-3 py-2 text-sm font-bold dark:border-dark_border" onClick={() => setVisible(Object.fromEntries(columns.map((column) => [column.id, column.defaultVisible !== false])))}>
                  Default
                </button>
              </div>
            </div>
          ) : null}
        </div>

        <label className="reactenz-list-field text-sm font-bold text-midnight_text dark:text-white">
          Rows
          <select
            value={pageSize}
            onChange={(event) => updateParam("pageSize", event.target.value)}
            className="reactenz-list-control w-[4.5rem] border border-border bg-hero-bg px-2 font-semibold dark:border-dark_border dark:bg-dark_b"
          >
            {pageSizeOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
