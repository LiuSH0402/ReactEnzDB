import type { Metadata } from "next";
import ApiExampleTabs from "@/components/ReactEnz/ApiExampleTabs";
import { localMappingPreviewAvailable } from "@/lib/hostMappingLocalPreview";
import { dataReleaseLabel, getLocalReleaseRevision } from "@/lib/localReleaseRevision";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "REST API documentation", description: "Quick start, grouped API reference, and curl, Python and R examples for ReactEnzDB.", alternates: { canonical: "/documentation/api" } };

type EndpointRow = [method: string, route: string, description: string];
const groups: { id: string; title: string; description: string; rows: EndpointRow[] }[] = [
  { id: "core", title: "Core records", description: "Search and retrieve reactions, enzymes and their associations.", rows: [
    ["GET", "/api/reactenzdb/reactions", "Reaction search, identifiers, quality filters and pagination."],
    ["GET", "/api/reactenzdb/reactions/{id}", "One reaction and related compounds, enzymes, kinetics and references."],
    ["GET", "/api/reactenzdb/enzymes", "Enzyme search by name, accession, sequence and annotation filters."],
    ["GET", "/api/reactenzdb/enzymes/{id}", "One enzyme, associated reactions, structures and protein annotations."],
    ["GET", "/api/reactenzdb/relations", "Filter associations by reaction, enzyme or source organism. Each result has a stable reo_id."],
    ["GET", "/api/reactenzdb/relations/{reo_id}", "Use reo_id to retrieve the association, linked reaction and enzyme, and source organism."],
    ["GET", "/api/reactenzdb/organisms", "Search source organisms."],
    ["GET", "/api/reactenzdb/organisms/{id}", "One source organism and its linked records."],
    ["GET", "/api/reactenzdb/chassis", "Search source-retained chassis annotations."],
    ["GET", "/api/reactenzdb/chassis/{id}", "One chassis annotation and its linked records."],
  ] },
  { id: "evidence", title: "Evidence & standardization", description: "Reaction identity, assays, expression records and review state.", rows: [
    ["GET", "/api/reactenzdb/reactions/{id}/standardization", "Normalized identities, balance, mappings and conflicts."],
    ["GET", "/api/reactenzdb/reactions/{id}/evidence", "Ranked enzyme evidence, assays, measurements and citations."],
    ["GET", "/api/reactenzdb/enzymes/{id}/evidence", "Reaction-specific assay evidence for one enzyme."],
    ["GET", "/api/reactenzdb/evidence/status", "Evidence release, included sources and QA counts."],
    ["GET", "/api/reactenzdb/expression-evidence", "Search article-level expression records and reported conditions."],
    ["GET", "/api/reactenzdb/expression-evidence/{pmid}", "One article’s expression candidates, mappings and QC flags."],
  ] },
  { id: "analysis", title: "Families & candidates", description: "Sequence families, candidate sets and conservative model-ready views.", rows: [
    ["GET", "/api/reactenzdb/sequence-clusters", "NR100/90/70/50 families and reaction or enzyme memberships."],
    ["GET", "/api/reactenzdb/candidate-set", "Five reaction-specific candidate selection modes; JSON or TSV."],
    ["GET", "/api/reactenzdb/candidate-diversity", "Redundancy, taxonomy, structure and representative-retention summaries."],
    ["GET", "/api/reactenzdb/model-ready", "Conservative trainable reactions and optional exact kinetic-confirmation filters."],
    ["GET", "/api/reactenzdb/pathway-export", "Reaction-level enzyme candidates as JSON or CSV; legacy host coverage is unavailable."],
  ] },
  { id: "downloads", title: "Exports & release files", description: "Filtered tables, reviewed bulk files and machine-readable schemas.", rows: [
    ["GET", "/api/reactenzdb/export", "Filtered TSV.GZ or Excel XML; record details use separate XML worksheets."],
    ["GET", "/api/reactenzdb/release-file", "Reviewed files, the download catalog, checksums, licenses and citations."],
    ["GET", "/api/reactenzdb/openapi", "OpenAPI 3.1 schema and complete parameter definitions."],
  ] },
];

const examples = [
  { id: "curl", label: "curl", code: `base="http://reactenzdb.lin-group.cn"

# Retrieve the association, its reaction, enzyme and source organism.
curl "$base/api/reactenzdb/relations/REO010273"

# Download a reviewed table. Checksums are listed in file=catalog.
curl -L -o web_reaction_enzymes.tsv.gz \\
  "$base/api/reactenzdb/release-file?file=reviewed:download_bundle/tables/web_reaction_enzymes.tsv.gz"` },
  { id: "python", label: "Python", code: `import hashlib
import json
import urllib.parse
import urllib.request

base = "http://reactenzdb.lin-group.cn"
def get_json(path):
    with urllib.request.urlopen(base + path, timeout=60) as response:
        return json.load(response)

record = get_json("/api/reactenzdb/relations/REO010273")["data"]
print(record["relation"]["reo_id"], record["reaction"]["reactenz_reaction_id"],
      record["enzyme"]["reactenz_enzyme_id"])

catalog = get_json("/api/reactenzdb/release-file?file=catalog")
item = next(row for row in catalog["files"]
            if row["path"] == "download_bundle/tables/web_reaction_enzymes.tsv.gz")
query = urllib.parse.urlencode({"file": "reviewed:" + item["path"]})
with urllib.request.urlopen(base + "/api/reactenzdb/release-file?" + query, timeout=60) as response:
    content = response.read()
assert len(content) == item["size"]
assert hashlib.sha256(content).hexdigest() == item["sha256"]
with open("web_reaction_enzymes.tsv.gz", "wb") as output:
    output.write(content)
print(catalog["revision"], item["sha256"])` },
  { id: "r", label: "R", code: `library(jsonlite)

base <- "http://reactenzdb.lin-group.cn"
result <- fromJSON(paste0(base,
  "/api/reactenzdb/relations?reaction=R02074&enzyme=E103002&pageSize=1"))
print(result$meta)
print(result$data$reo_id)

download.file(paste0(base,
  "/api/reactenzdb/release-file?file=reviewed:download_bundle/tables/web_reaction_enzymes.tsv.gz"),
  destfile = "web_reaction_enzymes.tsv.gz", mode = "wb")` },
];

const compatibilityTerms = [
  ["Reaction–Enzyme Association", "/relations · reo_id · relation", "Stable identifiers and response keys from the original R-E-O data model."],
  ["Source Organism", "/organisms · organism · reactenz_organism_id", "Enzyme provenance, not a curated metabolic host."],
  ["Chassis Annotation", "/chassis · chassis · reactenz_chassis_id", "Source-retained context, not automatically expression-validated."],
  ["Annotation Richness", "evidence_score · minEvidenceScore", "Annotation coverage, not activity probability or correctness."],
];

function EndpointList({ rows }: { rows: EndpointRow[] }) {
  return <ul className="divide-y divide-border/70 dark:divide-dark_border">
    {rows.map(([method, route, description]) => <li key={route} className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] sm:gap-5">
      <div className="flex min-w-0 items-start gap-3"><span className="mt-0.5 w-10 shrink-0 text-[11px] font-black text-primary">{method}</span><code className="min-w-0 break-all text-xs font-semibold leading-5 text-midnight_text dark:text-white">{route}</code></div>
      <p className="pl-[52px] text-sm leading-5 text-muted sm:pl-0 dark:text-white/65">{description}</p>
    </li>)}
  </ul>;
}

const summaryClass = "flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 text-midnight_text transition-colors hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary dark:text-white [&::-webkit-details-marker]:hidden";
const arrow = <span aria-hidden="true" className="text-xl transition-transform duration-150 group-open:rotate-90 motion-reduce:transition-none">›</span>;

export default function ApiDocumentationPage() {
  const hostLookup = localMappingPreviewAvailable();
  return <main className="reactenz-container reactenz-page">
    <header className="reactenz-page-panel flex flex-wrap items-end justify-between gap-6">
      <div className="max-w-2xl"><p className="reactenz-eyebrow">Programmatic access · {dataReleaseLabel(getLocalReleaseRevision())}</p><h1>ReactEnzDB REST API</h1><p className="reactenz-page-copy">Find reaction–enzyme associations, retrieve kinetic source annotations, and download release tables.</p></div>
      <div className="flex flex-wrap gap-3 text-sm font-bold"><a className="rounded-lg bg-primary px-4 py-2.5 text-white transition-colors hover:bg-primary/90" href="/api/reactenzdb/openapi">OpenAPI JSON ↗</a><a className="rounded-lg border border-border px-4 py-2.5 hover:border-primary hover:text-primary dark:border-dark_border" href="/downloads">Downloads</a></div>
    </header>
    <div className={styles.content}>
    <section id="quick-start" className="mb-8 scroll-mt-40">
      <h2>Public identifiers API (v2)</h2>
      <p className="my-3 text-sm leading-7">Use <a className="font-semibold text-primary underline" href="/api/reactenzdb/v2">API v2</a> to retrieve reactions, enzymes and associations by their website IDs. For example, <a className="font-semibold text-primary underline" href="/api/reactenzdb/v2/relations/REO010273">REO010273</a> identifies the association between R02074 and E103002. The response includes the snapshot ID used by the downloadable SQLite and tables. The detailed record endpoints below also use public identifiers.</p>
      <h2 className="reactenz-tools-section-title font-bold text-midnight_text dark:text-white">Quick start</h2><p className="mb-3 mt-2 text-sm text-muted dark:text-white/65">Find the association between reaction R02074 and enzyme E103002. JSON responses use <code>{"{ meta, data }"}</code>.</p>
      <pre className="overflow-x-auto rounded-xl bg-[#0b1526] p-4 text-[13px] leading-6 text-white"><code>{`curl "http://reactenzdb.lin-group.cn/api/reactenzdb/relations?reaction=R02074&enzyme=E103002&pageSize=1"`}</code></pre>
      <p className="mt-3 text-sm text-muted">The first result has <code>reo_id</code> <a className="font-semibold text-primary hover:underline" href="/api/reactenzdb/relations/REO010273">REO010273</a>. Open it to inspect the linked records.</p>
      <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm leading-6 sm:grid-cols-2">
        <div><dt className="inline font-bold text-midnight_text dark:text-white">Pagination. </dt><dd className="inline text-muted dark:text-white/65"><code>page</code> and <code>pageSize</code>; maximum 100 rows per page.</dd></div>
        <div><dt className="inline font-bold text-midnight_text dark:text-white">Related data. </dt><dd className="inline text-muted dark:text-white/65"><code>include=...</code> or <code>include=all</code>; <code>limit</code> caps each section.</dd></div>
        <div><dt className="inline font-bold text-midnight_text dark:text-white">Limits. </dt><dd className="inline text-muted dark:text-white/65">Interactive routes: best-effort 120 requests/client/minute with <code>X-RateLimit-*</code> headers. Tool limits may be lower.</dd></div>
        <div><dt className="inline font-bold text-midnight_text dark:text-white">Bulk access. </dt><dd className="inline text-muted dark:text-white/65">Use <a className="font-semibold text-primary hover:underline" href="/downloads">release files</a> for bulk data; downloads are excluded from the interactive limit.</dd></div>
      </dl>
    </section>
    <section id="kinetic-source-api" className="mb-8 scroll-mt-40">
      <h2 className="reactenz-tools-section-title font-bold text-midnight_text dark:text-white">Kinetic source annotations</h2>
      <p className="mt-2 text-sm leading-6 text-muted">On an enzyme or reaction detail request, use <code>include=kinetic_sources</code> for individual source entries. The response contains <code>data.kinetic_source_annotations</code> and <code>data.kinetic_source_paging</code>. Use <code>limit</code> and <code>offset</code> to page through that record’s annotations.</p>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-primary">
        <a className="hover:underline" href="/api/reactenzdb/enzymes/E103002?include=kinetic_sources&amp;limit=1">View one source annotation for E103002 →</a>
        <a className="hover:underline" href="/downloads#kinetic-source-download">Download all kinetic source annotations →</a>
      </div>
    </section>
    <section id="endpoints" className="mb-8 scroll-mt-40">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2"><h2 className="reactenz-tools-section-title font-bold text-midnight_text dark:text-white">Endpoint reference</h2><a className="text-sm font-semibold text-primary hover:underline" href="/api/reactenzdb/openapi">Full parameters & schemas ↗</a></div>
      {groups.map((group, index) => <details key={group.id} open={index === 0} className="group border-b border-border dark:border-dark_border">
        <summary className={summaryClass}><span><span className="block font-bold">{group.title}</span><span className="mt-1 block text-xs font-normal leading-5 text-muted dark:text-white/60">{group.description}</span></span><span className="flex shrink-0 items-center gap-4 text-xs text-muted"><span>{group.rows.length} routes</span>{arrow}</span></summary>
        <div className="pb-3"><EndpointList rows={group.rows} />{group.id === "analysis" ? <p className="mt-2 text-xs leading-5 text-muted">Sequence similarity and model coverage do not establish catalytic activity or host performance.</p> : null}</div>
      </details>)}
    </section>
    <section id="examples" className="mb-8 scroll-mt-40"><h2 className="reactenz-tools-section-title font-bold text-midnight_text dark:text-white">Code examples</h2><p className="mb-4 mt-2 text-sm text-muted dark:text-white/65">Retrieve an association and download the reaction–enzyme association table. The Python example also verifies size and SHA256 against the current catalog.</p><ApiExampleTabs examples={examples} /></section>
    {hostLookup ? <section id="host-context" className="mb-5 scroll-mt-40 border-y border-border dark:border-dark_border"><details className="group"><summary className={summaryClass}><span className="font-bold">Host Context API <span className="ml-2 text-xs font-normal text-muted">Separate model-lookup contract</span></span>{arrow}</summary>
      <div className="pb-5 text-sm leading-6 text-muted dark:text-white/65"><p>Look up 1–30 ordered reaction steps across 1–30 fixed <code>release_ids</code>. Model matches do not establish flux, growth or experimental implementation.</p><EndpointList rows={[
        ["GET", "/api/reactenzdb/hosts/preview", "Fixed host-model registry."],
        ["GET", "/api/reactenzdb/hosts/preview/{hostId}", "One host-model release."],
        ["GET", "/api/reactenzdb/reactions/{reactionId}/hosts/preview", "Published model matches for one reaction."],
        ["POST", "/api/reactenzdb/pathway/host-context/validate", "Validate ordered reaction IDs and selected releases."],
        ["POST", "/api/reactenzdb/pathway/host-context/preview", "Model lookup, direction checks and request-scoped JSON/TSV exports."],
      ]} /><p className="mt-3 flex flex-wrap gap-x-5 gap-y-2"><a className="font-bold text-primary hover:underline" href="/api/reactenzdb/host-context-preview/openapi">Host Context OpenAPI ↗</a><a className="font-bold text-primary hover:underline" href="/api/reactenzdb/host-context-preview/manifest">Manifest & field dictionary ↗</a></p><p className="mt-2 text-xs">A missing model match is not evidence of biological absence.</p></div>
    </details></section> : null}
    <section id="notes" className="scroll-mt-40"><h2 className="sr-only">Compatibility and citation notes</h2>
      <details className="group border-b border-border dark:border-dark_border"><summary className={summaryClass}><span className="font-bold">Terminology & compatibility</span>{arrow}</summary><div className="pb-5 text-sm leading-6 text-muted dark:text-white/65"><p className="mb-3 font-semibold text-midnight_text dark:text-white">Current and historical identifiers</p><dl className="space-y-3">{compatibilityTerms.map(([term, names, meaning]) => <div key={term}><dt className="font-bold text-midnight_text dark:text-white">{term}</dt><dd><code className="break-words text-xs text-primary">{names}</code><p>{meaning}</p></dd></div>)}</dl><p className="mt-4">Default endpoints and page exports use public ReactEnzDB identifiers. For the earlier identifier values, insert <code>/historical</code> after <code>/api/reactenzdb</code>, for example <a className="text-primary underline" href="/api/reactenzdb/historical/relations/REO010273">the historical response for REO010273</a>. <code>format=xls</code> still returns correctly named Excel XML. The retired <code>/api/reactenzdb/host-pathway-coverage</code> route returns HTTP 410; files outside the reviewed release may also be withheld.</p></div></details>
      <details className="group border-b border-border dark:border-dark_border"><summary className={summaryClass}><span className="font-bold">Citing API results</span>{arrow}</summary><p className="pb-5 text-sm leading-6 text-muted dark:text-white/65">Report the base release, data revision, access date and endpoint or artifact. Record SHA256 for bulk files and cite the original data providers where applicable.</p></details>
    </section>
    </div>
  </main>;
}
