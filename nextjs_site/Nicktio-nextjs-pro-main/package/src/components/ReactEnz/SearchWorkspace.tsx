"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { StructureSearchField } from "@/components/ReactEnz/StructureSearchField";
import type { SearchMode } from "@/lib/transformationSearch";
import { looksLikeSmilesRecordInput } from "@/lib/searchExperience";

const inputClass = "w-full rounded-xl border border-border bg-hero-bg px-4 py-3 text-sm text-dark outline-none transition focus:border-primary dark:border-dark_border dark:bg-dark_b dark:text-white";
const labelClass = "mb-2 block text-xs font-black uppercase tracking-[0.16em] text-dark/60 dark:text-white/55";

export function SearchWorkspace({ initialMode, query, substrates, products, initialError = null }: {
  initialMode: SearchMode; query: string; substrates: string; products: string; initialError?: string | null;
}) {
  const router = useRouter();
  const [mode, setMode] = useState(initialMode);
  const [q, setQ] = useState(query);
  const [left, setLeft] = useState(substrates);
  const [right, setRight] = useState(products);
  const [error, setError] = useState(initialError);

  function focusError() {
    requestAnimationFrame(() => {
      const element = document.getElementById("search-validation");
      element?.focus({ preventScroll: true });
      element?.scrollIntoView({ block: "center", behavior: "instant" });
    });
  }

  useEffect(() => {
    const useLegacyAnchor = () => {
      if (!new URLSearchParams(window.location.search).has("mode") && window.location.hash === "#transformation-search" && !query && !substrates && !products) setMode("structure");
    };
    useLegacyAnchor();
    window.addEventListener("hashchange", useLegacyAnchor);
    return () => window.removeEventListener("hashchange", useLegacyAnchor);
  }, [query, substrates, products]);

  return (
    <div className="order-1 lg:order-2 flex h-full flex-col gap-4 rounded-[24px] border border-border bg-white p-5 shadow-sm dark:border-dark_border dark:bg-darkmode">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Search type">
        {([['records', 'Records'], ['structure', 'Substrate / product']] as const).map(([value, label]) => (
          <button key={value} type="button" aria-pressed={mode === value} aria-controls="active-search-form"
            onClick={() => { setMode(value); setError(null); }}
            className={`min-h-11 rounded-xl border px-4 py-2 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${mode === value ? "border-primary bg-primary text-white" : "border-border bg-white text-primary hover:border-primary dark:border-dark_border dark:bg-darkmode"}`}>
            {label}
          </button>
        ))}
      </div>
      {error ? <p id="search-validation" role="alert" tabIndex={-1} style={{ overflowWrap: "anywhere" }} className="scroll-mt-28 rounded-lg border border-red-200 bg-red-50 p-3 text-sm leading-6 text-red-700">{error}</p> : null}
      <form id="active-search-form" action="/search" method="get" className="flex flex-col gap-4" aria-label={mode === "records" ? "Record search" : "Substrate and product search"}
        onSubmit={event => {
          if (mode === "records" ? !q.trim() : !left.trim() && !right.trim()) {
            event.preventDefault();
            setError(mode === "records" ? "Enter an association ID, reaction ID, EC number, enzyme name, UniProt accession, or host-model name." : "Enter at least one substrate or product, or use a structure example.");
            focusError();
          }
        }}>
        <input type="hidden" name="mode" value={mode} />
        <input type="hidden" name="submitted" value="1" />
        {mode === "records" ? (
          <>
            <label className="block">
              <span className={labelClass}>Association, reaction, enzyme, or host</span>
              <input className={inputClass} name="q" value={q} onChange={event => { setQ(event.target.value); setError(null); }}
                placeholder="Association ID, reaction ID, enzyme, or host model"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "search-validation" : "record-search-help"} />
            </label>
            <p id="record-search-help" className="text-xs leading-6 text-muted">Search by association ID (e.g. REO010273), reaction ID, EC number, enzyme name, UniProt accession, or host-model name.</p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" aria-label="Record search examples">
              <span className="text-muted">Examples:</span>
              {['R00001', 'EC:1.1.1.1', 'alcohol dehydrogenase', 'O49482', 'iML1515'].map(value => (
                <button key={value} className="min-h-8 py-1 font-semibold text-primary underline-offset-4 hover:underline pointer-coarse:min-h-11" type="button" onClick={() => {
                  setQ(value); setError(null);
                  document.querySelector<HTMLInputElement>('#active-search-form [name="q"]')?.focus();
                }}>{value}</button>
              ))}
            </div>
            {looksLikeSmilesRecordInput(q) ? <p className="text-sm leading-6 text-muted" role="status">
              This looks like SMILES. Records searches text and identifiers.
              {" "}<button type="button" className="min-h-8 py-1 font-bold text-primary underline pointer-coarse:min-h-11" onClick={() => {
                setLeft(q.trim()); setRight(""); setMode("structure"); setError(null);
                requestAnimationFrame(() => document.querySelector<HTMLTextAreaElement>('[name="substrates"]')?.focus());
              }}>Use as substrate</button>
            </p> : null}
          </>
        ) : (
          <>
            <p className="text-xs leading-6 text-muted">Enter one compound per line using a name, ChEBI ID, PubChem ID, or SMILES.</p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" aria-label="Structure search examples">
              <span className="text-muted">Examples:</span>
              {[['ethanol', 'acetaldehyde'], ['CCO', 'CC=O']].map(([a, b]) => <button key={a} type="button" className="min-h-8 py-1 font-semibold text-primary underline-offset-4 hover:underline pointer-coarse:min-h-11" onClick={() => { setLeft(a); setRight(b); setError(null); }}>{a} → {b}</button>)}
            </div>
            <div className="grid min-h-0 gap-4 md:grid-cols-2">
              <StructureSearchField name="substrates" allowImageRecognition label="Substrate(s)" value={left} onChange={value => { setLeft(value); setError(null); }} placeholder="Name, ChEBI, PubChem, SMILES, or draw / upload a structure" />
              <StructureSearchField name="products" allowImageRecognition label="Product(s)" value={right} onChange={value => { setRight(value); setError(null); }} placeholder="Name, ChEBI, PubChem, SMILES, or draw / upload a structure" />
            </div>
          </>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 dark:border-dark_border">
          <button type="button" className="text-sm font-black text-muted hover:text-primary" onClick={() => {
            setQ(""); setLeft(""); setRight(""); setError(null);
            router.push(`/search?mode=${mode}`); router.refresh();
          }}>Clear</button>
          <button className="rounded-xl bg-primary px-6 py-3 text-sm font-extrabold text-white transition hover:bg-primary/90" type="submit">{mode === "records" ? "Search records" : "Search substrate / product"}</button>
        </div>
      </form>
    </div>
  );
}
