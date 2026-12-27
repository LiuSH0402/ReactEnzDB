import type { KineticRow } from "@/lib/reactenzdb";
function array<T>(value?: string | null): T[] { try { const v = JSON.parse(value || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } }
export default function KineticContext({ item }: { item: KineticRow }) {
  const forms = array<unknown>(item.assay_forms_json);
  const sources = array<{ source_record_id: string; url: string }>(item.source_record_urls_json);
  return <div className="space-y-2 text-xs leading-5">
    <p>{item.reaction_id ? "Reaction-linked parameter" : "Enzyme-level parameter; reaction not assigned"}</p>
    {item.assay_construct_status ? <p><strong>{item.assay_construct_status.replaceAll("_", " ")}</strong>{forms.length ? ` · ${forms.map(form => Array.isArray(form) ? form.join(": ") : typeof form === "string" ? form : JSON.stringify(form)).join(" | ")}` : ""}</p> : null}
    {item.value_relation === "range" ? <p>Reported range; no single-point value assigned.</p> : null}
    {item.annotation_scope === "enzyme_source_parameter" || item.source_statement_count ? <p className="text-muted">Sequence shown is the parent protein; the assayed construct sequence has not been independently verified.</p> : null}
    {sources.length ? <details><summary className="cursor-pointer text-primary">{sources.length.toLocaleString()} source annotation{sources.length === 1 ? "" : "s"}</summary><ul className="mt-2 space-y-1">{sources.slice(0,10).map(source => <li key={source.source_record_id}><a href={source.url} target="_blank" rel="noreferrer" className="text-primary underline">{source.source_record_id}</a></li>)}</ul>{sources.length > 10 ? <p>All source records are included in the download.</p> : null}</details> : null}
  </div>;
}
