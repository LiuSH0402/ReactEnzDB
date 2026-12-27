import ActiveBrowseFilters from "@/components/ReactEnz/ActiveBrowseFilters";
import { activeBrowseFilters } from "@/lib/activeBrowseFilters";
import BrowseFilterError from "@/components/ReactEnz/BrowseFilterError";
import { browseNumericFilterError } from "@/lib/browseNumericFilters";
import { balanceLabel, balanceTone, standardizationFilterError } from "@/lib/balance-display";
import type { Metadata } from "next";
import BrowseNumberRange from "@/components/ReactEnz/BrowseNumberField";
import DataListControls from "@/components/ReactEnz/DataListControls";
import ReactionTable from "@/components/ReactEnz/ReactionTable";
import { reactionListColumns } from "@/components/ReactEnz/listColumnOptions";
import { browseNumberRange } from "@/lib/browseNumericFilters";
import { browseDefaultSort, getReactionBrowseMaxima, searchReactionsPage } from "@/lib/reactenzdb";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Reactions", description: "Browse biochemical reactions with enzyme candidates, compound structures, kinetics, host context, and evidence.", alternates: { canonical: "/reactions" } };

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

function triState(value: string): boolean | undefined {
  return value === "true" ? true : value === "false" ? false : undefined;
}

export default async function ReactionsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const activeFilterCount = activeBrowseFilters("reactions", params).length;
  const invalid = standardizationFilterError(Object.fromEntries(["massBalance", "chargeBalance", "stereoStatus", "structureStatus"].map(key => [key, single(params[key])])));
  if (invalid) return <main className="reactenz-container reactenz-page"><h1>Check reaction filters</h1><p role="alert" className="my-5">{invalid}</p><a className="font-bold text-primary underline" href="/reactions">Reset reaction filters</a></main>;

  const q = single(params.q) ?? "";
  const direction = single(params.direction) ?? "all";
  const completeValue = single(params.complete) ?? "all";
  const complete = completeValue === "true" ? true : completeValue === "false" ? false : undefined;
  const organismId = single(params.organismId);
  const chassisId = single(params.chassisId);
  const organism = single(params.organism) ?? "";
  const chassis = single(params.chassis) ?? "";
  const sort = single(params.sort) || browseDefaultSort.reactions;
  const dir = single(params.dir) ?? "desc";
  const page = intParam(single(params.page), 1);
  const pageSize = intParam(single(params.pageSize), 20);
  const ec = single(params.ec) ?? "";
  const rhea = single(params.rhea) ?? "";
  const kegg = single(params.kegg) ?? "";
  const metacyc = single(params.metacyc) ?? "";
  const mnx = single(params.mnx) ?? "";
  const externalIdentifiers = [
    { name: "rhea", label: "Rhea", value: rhea },
    { name: "kegg", label: "KEGG", value: kegg },
    { name: "metacyc", label: "MetaCyc", value: metacyc },
    { name: "mnx", label: "MNXref", value: mnx },
  ].filter(({ value }) => value);
  const maxima = getReactionBrowseMaxima();
  const numericRanges = [
    { label: "Linked enzyme records", ...browseNumberRange(params, "Enzymes", maxima.enzymes) },
    { label: "Kinetic records", ...browseNumberRange(params, "Kinetics", maxima.kinetics) },
    { label: "Annotation richness (0–100)", ...browseNumberRange(params, "EvidenceScore", 100) },
  ];
  const numericFilters = Object.fromEntries(numericRanges.flatMap(({ min, max }) => [[min.name, min.value], [max.name, max.value]]));
  const invalidNumbers = numericRanges.some(({ min, max }) => min.error || max.error);
  const numericError = browseNumericFilterError(params, { Enzymes: maxima.enzymes, Kinetics: maxima.kinetics });
  if (numericError && !invalidNumbers) return <BrowseFilterError message={numericError} resetHref="/reactions" />;
  const massBalance = single(params.massBalance) ?? "all";
  const chargeBalance = single(params.chargeBalance) ?? "all";
  const stereoStatus = single(params.stereoStatus) ?? "all";
  const structureStatus = single(params.structureStatus) ?? "all";
  const exactRheaValue = single(params.exactRhea) ?? "all";
  const atomMappedValue = single(params.atomMapped) ?? "all";
  const conflictFreeValue = single(params.conflictFree) ?? "all";
  const queryFilters = {
    dataset: single(params.dataset),
    minParticipants: single(params.minParticipants),
    maxParticipants: single(params.maxParticipants),
    minPairs: single(params.minPairs),
    maxPairs: single(params.maxPairs),
  };
  const result = invalidNumbers ? null : searchReactionsPage({
    organismId, chassisId,
    q, direction, complete, organism, chassis, sort, dir, page, pageSize, ec, rhea, kegg, metacyc, mnx,
    ...queryFilters,
    ...numericFilters,
    massBalance: massBalance === "all" ? undefined : massBalance,
    chargeBalance: chargeBalance === "all" ? undefined : chargeBalance,
    stereoStatus: stereoStatus === "all" ? undefined : stereoStatus,
    structureStatus: structureStatus === "all" ? undefined : structureStatus,
    exactRhea: triState(exactRheaValue), atomMapped: triState(atomMappedValue), conflictFree: triState(conflictFreeValue),
  });
  const sortConfig = { pathname: "/reactions", searchParams: params, currentSort: sort, currentDir: dir };


  return (
    <main className="reactenz-container reactenz-page">
      <section className="reactenz-page-intro reactenz-page-compact-hero">
        <p className="reactenz-eyebrow">Reaction records</p>
        <h1>Reactions</h1>
        <p className="reactenz-page-copy">
          Browse ReactEnzDB reaction records and connect each reaction to enzyme candidates, source-organism provenance, chassis annotations, structures, and evidence links.
        </p>
      </section>

      {(organismId || chassisId) && (
        <p className="mb-4 text-sm font-semibold">
          {organismId && <span className="mr-4">Source organism record: {organismId}</span>}
          {chassisId && <span>Chassis annotation record: {chassisId}</span>}
        </p>
      )}
      <details className="mb-4 rounded-2xl border border-border bg-white p-4 dark:border-dark_border dark:bg-darkmode" open={invalidNumbers || undefined}>
        <summary className="cursor-pointer list-none text-sm font-semibold uppercase tracking-[0.14em] text-primary">▾ Filter reactions{activeFilterCount ? ` · ${activeFilterCount} active` : ""}</summary>
        <form action="/reactions" className="mt-4 grid gap-3 md:grid-cols-3">
          {q ? <input type="hidden" name="q" value={q} /> : null}
          {organismId && <input type="hidden" name="organismId" value={organismId} />}
          {chassisId && <input type="hidden" name="chassisId" value={chassisId} />}
          {Object.entries(queryFilters).filter(([, value]) => value).map(([key, value]) => <input type="hidden" key={key} name={key} value={value} />)}
          <input type="hidden" name="sort" value={sort} />
          <input type="hidden" name="dir" value={dir} />
          <input type="hidden" name="pageSize" value={result?.pageSize ?? pageSize} />
          {externalIdentifiers.map(({ name, value }) => <input key={name} type="hidden" name={name} value={value} />)}
          {invalidNumbers ? <p role="alert" className="text-sm font-semibold text-red-700 dark:text-red-300 md:col-span-3">Check the marked numeric filters and apply again.</p> : null}
          <label className="text-sm font-bold">Direction
            <select name="direction" defaultValue={direction} className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b dark:text-white">
              <option value="all">All</option>
              <option value="=&gt;">=&gt;</option>
              <option value="=">=</option>
              <option value="&lt;=&gt;">&lt;=&gt;</option>
              <option value="&lt;=">&lt;=</option>
              <option value="&lt;--&gt;">&lt;--&gt;</option>
            </select>
          </label>
          <label className="text-sm font-bold">Structure
            <select name="complete" defaultValue={completeValue} className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b dark:text-white">
              <option value="all">All</option>
              <option value="true">SMILES-complete</option>
              <option value="false">Unresolved participants</option>
            </select>
          </label>
          <label className="text-sm font-bold">Source organism
            <input name="organism" defaultValue={organism} placeholder="e.g. Escherichia coli" className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b" />
          </label>
          <label className="text-sm font-bold">Chassis annotation
            <input name="chassis" defaultValue={chassis} placeholder="e.g. BL21(DE3)" className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b" />
          </label>
          <label className="text-sm font-bold">EC number
            <input name="ec" defaultValue={ec} placeholder="e.g. 1.1.1.1" className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b" />
          </label>
          <div className="mt-1 md:col-span-3">
            <div className="grid gap-3 md:grid-cols-3">
              {numericRanges.map(range => <BrowseNumberRange key={range.min.name} {...range} />)}
            </div>
            <p className="mt-2 text-xs text-muted dark:text-white/60">Leave either limit blank to keep that end open.</p>
          </div>
          <div className="md:col-span-3 mt-2 border-t border-border pt-5 dark:border-dark_border">
            <div className="reactenz-section-label text-xs font-black uppercase tracking-[0.16em]">Standardization quality</div>
            <p className="mt-2 text-sm leading-6 text-muted dark:text-white/60">Filter by the normalized reaction identity layer. These controls select existing evidence; they do not create new mappings or infer missing chemistry. Balanced means the represented equation was checked. Difference detected means a calculated difference; not assessable means the available structures or participant scope prevent a conclusion.</p>
          </div>
          <label className="text-sm font-bold">Full mass balance
            <select name="massBalance" defaultValue={massBalance} className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b dark:text-white">
              <option value="all">Any status</option><option value="balanced">Balanced</option><option value="difference">Difference detected</option><option value="hydrogen_only_imbalance">Difference: hydrogen only</option><option value="unbalanced">Difference: non-hydrogen elements</option><option value="not_assessable">Not assessable</option><option value="unknown_missing_structure">Not assessable: missing structures</option><option value="not_computable_variable_scope">Not assessable: generic participants</option><option value="not_computable_unresolved_participant_scope">Not assessable: participant scope</option>{massBalance === "not_balanced" ? <option value="not_balanced">Not confirmed balanced</option> : null}
            </select>
          </label>
          <label className="text-sm font-bold">Full charge balance
            <select name="chargeBalance" defaultValue={chargeBalance} className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b dark:text-white">
              <option value="all">Any status</option><option value="balanced">Balanced</option><option value="difference">Difference detected</option><option value="not_assessable">Not assessable</option><option value="unknown_missing_structure">Not assessable: missing structures</option><option value="not_computable_variable_scope">Not assessable: generic participants</option><option value="not_computable_unresolved_participant_scope">Not assessable: participant scope</option>{chargeBalance === "not_balanced" ? <option value="not_balanced">Not confirmed balanced</option> : null}
            </select>
          </label>
          <label className="text-sm font-bold">Stereo completeness
            <select name="stereoStatus" defaultValue={stereoStatus} className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b dark:text-white">
              <option value="all">Any status</option><option value="complete_or_not_applicable">Complete or not applicable</option><option value="incomplete_unspecified">Incomplete / unspecified</option><option value="unknown_missing_structure">Unknown: missing structure</option>
            </select>
          </label>
          <label className="text-sm font-bold">Standardized structure
            <select name="structureStatus" defaultValue={structureStatus} className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b dark:text-white">
              <option value="all">Any status</option><option value="complete">Complete concrete structures</option><option value="partial_generic_structure">Contains generic/R-group structures</option><option value="partial_missing_structure">Missing participant structures</option>
            </select>
          </label>
          <label className="text-sm font-bold">Exact Rhea identity
            <select name="exactRhea" defaultValue={exactRheaValue} className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b dark:text-white">
              <option value="all">Any status</option><option value="true">Required</option><option value="false">Not available</option>
            </select>
          </label>
          <label className="text-sm font-bold">Atom mapping
            <select name="atomMapped" defaultValue={atomMappedValue} className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b dark:text-white">
              <option value="all">Any status</option><option value="true">Mapping available</option><option value="false">No validated mapping</option>
            </select>
          </label>
          <label className="text-sm font-bold">Cross-database conflicts
            <select name="conflictFree" defaultValue={conflictFreeValue} className="mt-2 block w-full border border-border bg-hero-bg px-4 py-3 dark:border-dark_border dark:bg-dark_b dark:text-white">
              <option value="all">Any status</option><option value="true">No recorded conflicts</option><option value="false">Has recorded conflicts</option>
            </select>
          </label>
          <div className="flex items-end justify-end gap-2 md:col-span-2">
            <button className="rounded-xl bg-primary px-5 py-3 font-bold text-white">Apply</button>
            <a href="/reactions" className="rounded-xl border border-border px-5 py-3 font-bold dark:border-dark_border">Reset</a>
          </div>
        </form>
      </details>
      <ActiveBrowseFilters entity="reactions" params={params} />

      {result ? (
        <>
          <DataListControls
            tableId="reactions-table"
            exportType="reactions"
            total={result.total}
            page={result.page}
            pageSize={result.pageSize}
            totalPages={result.totalPages}
            columns={reactionListColumns}
            exportOrder={{ sort, dir }}
            storageVersion="compact-core-v3"
          />

          <div>
            <ReactionTable reactions={result.rows} tableId="reactions-table" sort={sortConfig} />
          </div>
        </>
      ) : null}
    </main>
  );
}
