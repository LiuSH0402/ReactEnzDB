import { getKineticSelectionCounts, kineticFilterError } from "@/lib/kineticsSankey";
import { kineticSourceLabel, kineticTypeLabel } from "@/lib/kineticsSankeyModel";
import ActiveBrowseFilters from "@/components/ReactEnz/ActiveBrowseFilters";
import { activeBrowseFilters } from "@/lib/activeBrowseFilters";
import BrowseFilterError from "@/components/ReactEnz/BrowseFilterError";
import { browseNumericFilterError } from "@/lib/browseNumericFilters";
import Link from "next/link";
import type { Metadata } from "next";
import BrowseNumberRange from "@/components/ReactEnz/BrowseNumberField";
import DataListControls from "@/components/ReactEnz/DataListControls";
import EnzymeTable from "@/components/ReactEnz/EnzymeTable";
import { enzymeListColumns } from "@/components/ReactEnz/listColumnOptions";
import { browseNumberRange } from "@/lib/browseNumericFilters";
import { browseDefaultSort, getEnzymeBrowseMaxima, searchEnzymesPage } from "@/lib/reactenzdb";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Enzymes", description: "Browse enzyme candidates with source organisms, sequences, kinetics, domains, active sites, and structures.", alternates: { canonical: "/enzymes" } };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function intParam(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export default async function EnzymesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const activeFilterCount = activeBrowseFilters("enzymes", params).length;
  const q = single(params.q) ?? "";
  const sequence = single(params.sequence) ?? "all";
  const sequenceOnly = single(params.sequence) === "true";
  const organismId = single(params.organismId);
  const chassisId = single(params.chassisId);
  const organism = single(params.organism) ?? "";
  const reactionId = single(params.reactionId) ?? "";
  const chassis = single(params.chassis) ?? "";
  const sort = single(params.sort) || browseDefaultSort.enzymes;
  const dir = sort === "kinetics_pdb" ? "desc" : single(params.dir) ?? "desc";
  const page = intParam(single(params.page), 1);
  const pageSize = intParam(single(params.pageSize), 20);
  const gene = single(params.gene) ?? "";
  const taxonomy = single(params.taxonomy) ?? "";
  const hasPdb = single(params.hasPdb) ?? "all";
  const hasAlphaFold = single(params.hasAlphaFold) ?? "all";
  const hasStructure = single(params.hasStructure) ?? "all";
  const hasKinetics = single(params.hasKinetics) ?? "all";
  const hasInterPro = single(params.hasInterPro) ?? "all";
  const hasHighConfidenceStructure = single(params.hasHighConfidenceStructure) ?? "all";
  const hasCatalyticSiteSupport = single(params.hasCatalyticSiteSupport) ?? "all";
  const kineticType = single(params.kineticType);
  const kineticSource = single(params.kineticSource);
  const kineticError = kineticFilterError(kineticType, kineticSource);
  if (kineticError) return <BrowseFilterError message={kineticError} resetHref="/enzymes" />;
  const kineticSelection = kineticType || kineticSource ? getKineticSelectionCounts(kineticType, kineticSource) : null;
  const maxima = getEnzymeBrowseMaxima();
  const numericRanges = [
    { label: "Sequence length (aa)", ...browseNumberRange(params, "Length", maxima.length) },
    { label: "Linked reactions", ...browseNumberRange(params, "Reactions", maxima.reactions) },
    { label: "Annotation richness (0–100)", ...browseNumberRange(params, "EvidenceScore", 100) },
    { label: "Structure confidence (0–100)", ...browseNumberRange(params, "StructureConfidenceScore", 100) },
  ];
  const numericFilters = Object.fromEntries(numericRanges.flatMap(({ min, max }) => [[min.name, min.value], [max.name, max.value]]));
  const invalidNumbers = numericRanges.some(({ min, max }) => min.error || max.error);
  const numericError = browseNumericFilterError(params, { Length: maxima.length, Reactions: maxima.reactions });
  if (numericError && !invalidNumbers) return <BrowseFilterError message={numericError} resetHref="/enzymes" />;
  const queryFilters = {
    kineticType, kineticSource,
    proteinId: single(params.proteinId),
    uniprot: single(params.uniprot),
    minPdb: single(params.minPdb),
    maxPdb: single(params.maxPdb),
    minAlphaFold: single(params.minAlphaFold),
    maxAlphaFold: single(params.maxAlphaFold),
    minChassis: single(params.minChassis),
    maxChassis: single(params.maxChassis),
    minKinetics: single(params.minKinetics),
    maxKinetics: single(params.maxKinetics),
  };
  const result = invalidNumbers ? null : searchEnzymesPage({
    organismId, chassisId,
    q,
    sequenceOnly,
    sequence,
    organism,
    reactionId,
    chassis,
    sort,
    dir,
    page,
    pageSize,
    gene,
    taxonomy,
    hasPdb,
    hasAlphaFold,
    hasStructure,
    hasKinetics,
    hasInterPro,
    hasHighConfidenceStructure,
    hasCatalyticSiteSupport,
    ...queryFilters,
    ...numericFilters,
  });
  const sortConfig = { pathname: "/enzymes", searchParams: params, currentSort: sort, currentDir: dir };

  return (
    <main className="reactenz-container reactenz-page">
      <section className="reactenz-page-intro reactenz-page-compact-hero">
        <p className="reactenz-eyebrow">Enzyme records</p>
        <h1>Enzymes</h1>
        <p className="reactenz-page-copy">
          Browse enzyme and biopart records with sequence availability, source organisms, protein identifiers, and linked reactions.
        </p>
      </section>

      {(organismId || chassisId) && (
        <p className="mb-4 text-sm font-semibold">
          {organismId && <span className="mr-4">Source organism record: {organismId}</span>}
          {chassisId && <span>Chassis annotation record: {chassisId}</span>}
        </p>
      )}
      <details className="mb-4 rounded-2xl border border-border bg-white p-4 dark:border-dark_border dark:bg-darkmode" open={invalidNumbers || undefined}>
        <summary className="cursor-pointer list-none text-sm font-semibold uppercase tracking-[0.14em] text-primary">▾ Filter enzymes{activeFilterCount ? ` · ${activeFilterCount} active` : ""}</summary>
        <form action="/enzymes" className="mt-4 grid gap-3 md:grid-cols-3">
          {q ? <input type="hidden" name="q" value={q} /> : null}
          {reactionId ? <input type="hidden" name="reactionId" value={reactionId} /> : null}
          {organismId && <input type="hidden" name="organismId" value={organismId} />}
          {chassisId && <input type="hidden" name="chassisId" value={chassisId} />}
          {Object.entries(queryFilters).filter(([, value]) => value).map(([key, value]) => <input type="hidden" key={key} name={key} value={value} />)}
          <input type="hidden" name="sort" value={sort} />
          <input type="hidden" name="dir" value={dir} />
          <input type="hidden" name="pageSize" value={result?.pageSize ?? pageSize} />
          {invalidNumbers ? <p role="alert" className="text-sm font-semibold text-red-700 dark:text-red-300 md:col-span-3">Check the marked numeric filters and apply again.</p> : null}
          <label className="text-sm font-bold">Sequence
            <select name="sequence" defaultValue={sequence} className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b dark:text-white">
              <option value="all">All</option>
              <option value="yes">Available</option>
              <option value="no">Missing</option>
            </select>
          </label>
          <label className="text-sm font-bold">Any structure
            <select name="hasStructure" defaultValue={hasStructure} className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b dark:text-white">
              <option value="all">All</option>
              <option value="yes">Has PDB or AlphaFold</option>
              <option value="no">No mapped structure</option>
            </select>
          </label>
          <label className="text-sm font-bold">PDB
            <select name="hasPdb" defaultValue={hasPdb} className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b dark:text-white">
              <option value="all">All</option>
              <option value="yes">Has PDB mapping</option>
              <option value="no">No PDB mapping</option>
            </select>
          </label>
          <label className="text-sm font-bold">AlphaFold
            <select name="hasAlphaFold" defaultValue={hasAlphaFold} className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b dark:text-white">
              <option value="all">All</option>
              <option value="yes">Has AlphaFold model</option>
              <option value="no">No AlphaFold model</option>
            </select>
          </label>
          <label className="text-sm font-bold">Kinetics
            <select name="hasKinetics" defaultValue={hasKinetics} className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b dark:text-white">
              <option value="all">All</option>
              <option value="yes">Has kinetic parameters</option>
              <option value="no">No kinetic parameters</option>
            </select>
          </label>
          <label className="text-sm font-bold">InterPro annotation
            <select name="hasInterPro" defaultValue={hasInterPro} className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b dark:text-white">
              <option value="all">All</option>
              <option value="yes">Has InterPro/Pfam</option>
              <option value="no">No InterPro annotation</option>
            </select>
          </label>
          <label className="text-sm font-bold">High-confidence structure
            <select name="hasHighConfidenceStructure" defaultValue={hasHighConfidenceStructure} className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b dark:text-white">
              <option value="all">All</option>
              <option value="yes">High-confidence structure</option>
              <option value="no">No high-confidence structure</option>
            </select>
          </label>
          <label className="text-sm font-bold">Catalytic-site support
            <select name="hasCatalyticSiteSupport" defaultValue={hasCatalyticSiteSupport} className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b dark:text-white">
              <option value="all">All</option>
              <option value="yes">Has structural site support</option>
              <option value="no">No structural site support</option>
            </select>
          </label>
          <label className="text-sm font-bold">Source organism
            <input name="organism" defaultValue={organism} placeholder="e.g. Escherichia coli" className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b" />
          </label>
          <label className="text-sm font-bold">Gene
            <input name="gene" defaultValue={gene} placeholder="e.g. adh" className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b" />
          </label>
          <label className="text-sm font-bold">Taxonomy
            <input name="taxonomy" defaultValue={taxonomy} placeholder="NCBI taxonomy ID" className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b" />
          </label>
          <label className="text-sm font-bold">Chassis annotation
            <input name="chassis" defaultValue={chassis} placeholder="e.g. BL21(DE3)" className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b" />
          </label>
          <div className="mt-1 md:col-span-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {numericRanges.map(range => <BrowseNumberRange key={range.min.name} {...range} />)}
            </div>
            <p className="mt-2 text-xs text-muted dark:text-white/60">Leave either limit blank to keep that end open.</p>
          </div>
          <div className="flex items-end justify-end gap-2 md:col-span-3">
            <button className="rounded-xl bg-primary px-5 py-3 font-bold text-white">Apply</button>
            <a href="/enzymes" className="rounded-xl border border-border px-5 py-3 font-bold dark:border-dark_border">Reset</a>
          </div>
        </form>
      </details>
      {kineticSelection ? <p className="mb-4 border-l-4 border-primary bg-primary/5 px-4 py-3 text-sm leading-6" data-kinetic-browse-scope>
        <strong>{kineticTypeLabel(kineticType)} · {kineticSourceLabel(kineticSource)}</strong><br />
        Kinetic chart selection: {kineticSelection.records.toLocaleString()} parameter records across {kineticSelection.enzymes.toLocaleString()} enzyme records, before additional enzyme filters. Sources use each enzyme record&apos;s recorded organism.
        {" "}<Link className="font-bold text-primary hover:underline" href="/statistics#kinetics-statistics">Back to kinetic statistics →</Link>
      </p> : null}
      <ActiveBrowseFilters entity="enzymes" params={params} />

      {result ? (
        <>
          <DataListControls
            tableId="enzymes-table"
            exportType="enzymes"
            total={result.total}
            page={result.page}
            pageSize={result.pageSize}
            totalPages={result.totalPages}
            columns={enzymeListColumns}
            exportOrder={{ sort, dir }}
            storageVersion="compact-core-v3"
          />

          <div>
            {sort === "kinetics_pdb" ? (
              <p className="mb-2 text-xs text-muted dark:text-white/60">Kinetics and PDB first, then annotation richness.</p>
            ) : (
              <Link
                href={{ pathname: "/enzymes", query: { ...params, sort: "kinetics_pdb", dir: "desc", page: "1" } }}
                className="mb-2 inline-block text-xs font-semibold text-primary hover:underline"
              >
                Sort with kinetics and PDB first
              </Link>
            )}
            <EnzymeTable enzymes={result.rows} tableId="enzymes-table" sort={sortConfig} />
          </div>
        </>
      ) : null}
    </main>
  );
}
