import Link from "next/link";
import type { Metadata } from "next";
import ActiveBrowseFilters from "@/components/ReactEnz/ActiveBrowseFilters";
import DataListControls, { type ColumnOption } from "@/components/ReactEnz/DataListControls";
import { activeBrowseFilters } from "@/lib/activeBrowseFilters";
import { getStats, searchReoRecordsPage } from "@/lib/reactenzdb";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Reaction–Enzyme Associations",
  description: "Browse source-attributed reaction–enzyme associations in ReactEnzDB.",
  alternates: { canonical: "/relations" },
};

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function single(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function positiveInt(value: string, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

const columns: ColumnOption[] = [
  { id: "association", label: "Association ID", group: "Identity" },
  { id: "reaction", label: "Reaction", group: "Relationships" },
  { id: "enzyme", label: "Enzyme", group: "Relationships" },
  { id: "organism", label: "Source organism", group: "Identity" },
  { id: "kinetics", label: "Kinetics", group: "Evidence" },
  { id: "references", label: "References", group: "Evidence" },
];

export default async function RelationsPage({ searchParams }: PageProps) {
  const raw = await searchParams;
  const q = single(raw.q);
  const reaction = single(raw.reaction);
  const enzyme = single(raw.enzyme);
  const organism = single(raw.organism);
  const hasSequence = single(raw.hasSequence) || "all";
  const sort = single(raw.sort) || "mostPairKinetics";
  const dir = single(raw.dir) || "asc";
  const page = positiveInt(single(raw.page), 1);
  const pageSize = positiveInt(single(raw.pageSize), 20);
  const result = searchReoRecordsPage({ q, reaction, enzyme, organism, hasSequence, sort, dir, page, pageSize });
  const stats = getStats();
  const activeCount = activeBrowseFilters("relations", raw).length;

  return (
    <main className="reactenz-container reactenz-page">
      <section className="reactenz-page-intro reactenz-page-compact-hero">
        <p className="reactenz-eyebrow">Association records</p>
        <h1>Reaction–Enzyme Associations</h1>
        <p className="reactenz-page-copy">
          Browse {Number(stats.reaction_enzyme_pairs ?? result.total).toLocaleString()} source-attributed links between reactions and enzyme records. Source organism is retained as enzyme provenance, not treated as an engineering host.
        </p>
      </section>

      <details className="mb-4 rounded-2xl border border-border bg-white p-4 dark:border-dark_border dark:bg-darkmode">
        <summary className="cursor-pointer list-none text-sm font-semibold uppercase tracking-[0.14em] text-primary">
          ▾ Filter associations{activeCount ? ` · ${activeCount} active` : ""}
        </summary>
        <form action="/relations" method="get" className="mt-4 grid gap-3 md:grid-cols-3">
          <input type="hidden" name="pageSize" value={result.pageSize} />
          <input type="hidden" name="dir" value={dir} />
            <label className="text-sm font-bold text-midnight_text dark:text-white">Association ID<input className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b dark:text-white" defaultValue={q} name="q" placeholder="e.g. REO000001" /></label>
            <label className="text-sm font-bold text-midnight_text dark:text-white">Reaction<input className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b dark:text-white" defaultValue={reaction} name="reaction" placeholder="ID, equation or EC number" /></label>
            <label className="text-sm font-bold text-midnight_text dark:text-white">Enzyme<input className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b dark:text-white" defaultValue={enzyme} name="enzyme" placeholder="ID, name, gene or protein" /></label>
            <label className="text-sm font-bold text-midnight_text dark:text-white">Source organism<input className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b dark:text-white" defaultValue={organism} name="organism" placeholder="ID, name or taxonomy" /></label>
          <label className="text-sm font-bold text-midnight_text dark:text-white">
            Sequence
            <select className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b dark:text-white" defaultValue={hasSequence} name="hasSequence">
              <option value="all">All records</option><option value="yes">Sequence available</option><option value="no">No sequence</option>
            </select>
          </label>
          <label className="text-sm font-bold text-midnight_text dark:text-white">
            Sort by
            <select className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b dark:text-white" defaultValue={sort} name="sort">
              <option value="mostPairKinetics">Most pair-linked kinetic records</option>
              <option value="reaction">Reaction</option><option value="enzyme">Enzyme</option><option value="organism">Source organism</option><option value="sequence">Sequence length</option>
            </select>
          </label>
          <div className="flex items-end justify-end gap-2 md:col-span-3">
            <button type="submit" className="rounded-xl bg-primary px-5 py-3 font-bold text-white">Apply</button>
            <Link className="rounded-xl border border-border px-5 py-3 font-bold dark:border-dark_border" href="/relations">Reset</Link>
          </div>
        </form>
      </details>
      <ActiveBrowseFilters entity="relations" params={raw} />
      <DataListControls tableId="relations-table" columns={columns} total={result.total}
        page={result.page} pageSize={result.pageSize} totalPages={result.totalPages} />

      <div data-table="relations-table" className="reactenz-compact-list-table overflow-hidden rounded-2xl border border-border bg-white dark:border-dark_border dark:bg-darkmode">
        <div className="overflow-x-auto">
        <table className="w-full text-left text-sm" style={{ minWidth: "max(100%, calc(var(--reactenz-visible-columns, 6) * 136px + 56px))" }}>
          <thead className="bg-hero-bg text-sm text-muted dark:bg-dark_b">
            <tr>
              {columns.map(column => <th key={column.id} data-col={column.id} scope="col" className="px-5 py-4">{column.label}</th>)}
              <th scope="col" className="w-14 px-5 py-4"><span className="sr-only">Open association</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border dark:divide-dark_border">
            {result.rows.map((row) => {
              const detailHref = `/relations/${row.reo_id}`;
              return (
                <tr className="transition-colors hover:bg-primary/[0.035]" key={row.reo_id}>
                  <td data-col="association" className="px-5 py-4"><Link className="font-mono font-black text-primary hover:underline" href={detailHref}>{row.reo_id}</Link></td>
                  <td data-col="reaction" className="px-5 py-4"><span className="font-black text-primary">{row.reactenz_reaction_id}</span><div className="mt-1 max-w-[360px] leading-6 text-muted">{row.reaction_equation_display ?? "Equation not reported"}</div>{row.ec_number ? <div className="mt-1 text-xs text-muted">EC {row.ec_number}</div> : null}</td>
                  <td data-col="enzyme" className="px-5 py-4"><span className="font-black text-primary">{row.enzyme_name || row.reactenz_enzyme_id}</span><div className="mt-1 text-muted">{row.gene_name_primary || row.reactenz_enzyme_id}</div></td>
                  <td data-col="organism" className="px-5 py-4">{row.reactenz_organism_id ? <span className="font-bold text-midnight_text dark:text-white">{row.organism}</span> : <span className="text-muted">Not assigned</span>}<div className="mt-1 text-xs text-muted">{row.reactenz_organism_id ?? "No source-organism identifier"}</div></td>
                  <td data-col="kinetics" className="px-5 py-4"><strong className="text-midnight_text dark:text-white">{row.kinetic_count.toLocaleString()}</strong><div className="mt-1 text-xs text-muted">pair-linked records</div></td>
                  <td data-col="references" className="px-5 py-4"><strong className="text-midnight_text dark:text-white">{row.reference_count.toLocaleString()}</strong><div className="mt-1 text-xs text-muted">reaction/enzyme PMIDs</div></td>
                  <td className="px-5 py-4"><Link aria-label={`Open association ${row.reo_id}`} className="reactenz-host-model-arrow" href={detailHref}><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6.5 12h11m-4.25-4.25L17.5 12l-4.25 4.25" /></svg></Link></td>
                </tr>
              );
            })}
            {result.total === 0 && <tr><td colSpan={columns.length + 1} className="px-5 py-6 text-muted">No associations match these filters.</td></tr>}
          </tbody>
        </table>
        </div>
      </div>
    </main>
  );
}
