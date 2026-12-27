import Link from "next/link";
import type { ToolHostContext as HostContext, ToolModelAssociation } from "@/lib/toolHostContextPolicy";

function ModelRow({ row, reactionId }: { row: ToolModelAssociation; reactionId: string }) {
  const direction = row.direction_status === "SUPPORTED_IN_MODEL_RECORD" ? "Direction agrees"
    : row.direction_status === "CONFLICTS_WITH_MODEL_RECORD" ? "Direction conflicts" : "Direction needs review";
  return <li className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2 text-sm">
    <span><Link className="font-semibold text-primary hover:underline" href={`/hosts/${encodeURIComponent(row.host_id)}`}>{row.scientific_name}{row.strain ? ` · ${row.strain}` : ""}</Link><span className="ml-2 text-xs text-muted">{row.model_name}</span></span>
    <Link className={`text-xs hover:underline ${row.direction_status === "CONFLICTS_WITH_MODEL_RECORD" ? "font-semibold text-amber-800" : "text-muted"}`} href={`/tools/pathway-host-context/evidence?reactionId=${encodeURIComponent(reactionId)}&releaseId=${encodeURIComponent(row.release_id)}`}>{direction} · Evidence ↗</Link>
  </li>;
}

export default function ToolHostContext({ context, reactionId }: { context?: HostContext; reactionId: string }) {
  const models = context?.models;
  const expression = context?.expression;
  const records = expression?.records ?? [];
  return <section className="mt-5 border-t border-border pt-4 dark:border-dark_border" aria-label="Host information">
    <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="text-lg font-bold">Host information</h3><Link className="text-xs font-semibold text-primary hover:underline" href={`/tools/pathway-host-context?reactionId=${encodeURIComponent(reactionId)}`}>Inspect host context →</Link></div>
    <p className="mt-2 text-sm font-semibold">Host-model associations</p>
    {!models?.available ? <p className="mt-1 text-sm text-muted">Host-model data unavailable.</p>
      : models.associations.length ? <><ul className="divide-y divide-border">{models.associations.slice(0, 3).map((row) => <ModelRow key={row.release_id} row={row} reactionId={reactionId} />)}</ul><p className="text-xs text-muted">Model records; host suitability is not validated.</p></>
      : <p className="mt-1 text-sm text-muted">{models.checked ? `No exact reaction mapping in the ${models.checked} collected host models.` : "No host-model mapping records for this reaction."}</p>}
    {models?.available ? <details className="mt-2 text-xs leading-5 text-muted"><summary className="cursor-pointer font-semibold text-primary">Model details{models.associations.length > 3 ? ` · ${models.associations.length} associations` : ""}</summary>
      {models.associations.length > 3 ? <ul className="mt-1 divide-y divide-border">{models.associations.slice(3).map((row) => <ModelRow key={row.release_id} row={row} reactionId={reactionId} />)}</ul> : null}
      <p className="mt-2">{models.checked} models checked · {models.associations.length} exact/directional associations · {models.context_only} context only · {models.not_mapped} not mapped · {models.unresolved} unresolved.</p><p>Mappings remain unreviewed. Not mapped does not mean biological absence; model records do not establish expression or pathway feasibility.</p>
    </details> : null}
    <p className="mt-4 text-sm font-semibold">Expression literature</p>
    {!expression?.available ? <p className="mt-1 text-sm text-muted">Expression records unavailable.</p>
      : !records.length ? <p className="mt-1 text-sm text-muted">No gene/name-linked expression records for these enzyme candidates.</p>
      : <><p className="mt-1 text-xs text-muted">Gene/name-linked literature leads · not proof of this reaction in the host.</p>
        <ul className="mt-1 divide-y divide-border">{records.slice(0, 3).map((row) => <li className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2 text-sm" key={`${row.reactenz_enzyme_id}:${row.candidate_id}`}>
          <Link className="font-semibold text-primary hover:underline" href={`/enzymes/${row.reactenz_enzyme_id}`}>{row.reactenz_enzyme_id}</Link><span>{row.host_name}{row.strain_or_cell_line && !row.host_name.toLowerCase().includes(row.strain_or_cell_line.toLowerCase()) ? ` · ${row.strain_or_cell_line}` : ""}</span>
          <span className={`text-xs ${row.activity === "inactive" ? "font-semibold text-amber-800" : "text-muted"}`}>{row.activity === "active" ? "Activity reported" : row.activity === "inactive" ? "Inactive reported" : "Activity not reported"}</span>
          <Link className="text-xs font-semibold text-primary hover:underline" href={`/expression-evidence/record/${encodeURIComponent(row.candidate_id)}`}>View evidence ↗</Link>
        </li>)}</ul>
        {records.length > 3 ? <details className="mt-2 text-xs text-muted"><summary className="cursor-pointer font-semibold text-primary">More expression leads ({records.length - 3})</summary><ul>{records.slice(3).map((row) => <li className="mt-2" key={`${row.reactenz_enzyme_id}:${row.candidate_id}`}><Link className="text-primary hover:underline" href={`/expression-evidence/record/${encodeURIComponent(row.candidate_id)}`}>{row.reactenz_enzyme_id} · {row.host_name} · {row.activity === "inactive" ? "Inactive reported · " : ""}Evidence ↗</Link></li>)}</ul></details> : null}
        <p className="mt-2 text-xs text-muted">Up to 3 leads per returned enzyme; gene/name links do not confirm protein identity.</p>
      </>}
  </section>;
}
