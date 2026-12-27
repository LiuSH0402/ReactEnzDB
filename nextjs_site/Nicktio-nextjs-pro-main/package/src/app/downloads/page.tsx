import ExportDownloadButton from "@/components/ReactEnz/ExportDownloadButton";
import { revisionDate, publicReleaseVersion } from "@/lib/releaseDate";
import type { Metadata } from "next";
import { getReviewedCatalog, type ReviewedArtifact } from "@/lib/reviewedDownloads";
import { reviewedHref } from "@/lib/reviewedDownloadFiles.mjs";
import styles from "./downloads.module.css";
import { publicSnapshotCatalog, publicSnapshotHref } from "@/lib/publicSnapshot";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Downloads", description: "Download the current ReactEnzDB snapshot, SQLite databases, CSV/TSV tables, field dictionaries, and checksums.", alternates: { canonical: "/downloads" } };

function bytes(n: number) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)} GB`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)} MB`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)} KB`;
  return `${n} B`;
}
function Button({ href, children }: { href: string; children: React.ReactNode }) {
  return <a href={href} className="inline-flex items-center justify-center rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white hover:bg-primary/90">{children}</a>;
}
function PackageCard({ kicker, title, description, file, href, action }: {
  kicker: string; title: string; description: string; file: ReviewedArtifact; href: string; action: string;
}) {
  return <article className="reactenz-featured-download">
    <p>{kicker}</p><h3>{title}</h3><div>{description}</div>
    <footer><span>{bytes(file.size)}</span><Button href={href}>{action}</Button></footer>
  </article>;
}
function DisclosureArrow() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function InfoGroup({ title, description, label, id, summaryCount, children }: { title: string; description: string; label: string; id: string; summaryCount?: string; children: React.ReactNode }) {
  return <details className="reactenz-download-disclosure mt-6 scroll-mt-28" id={id}>
    <summary><div><p>{label}</p><h2 className="reactenz-tools-section-title">{title}</h2><div>{description}</div></div><span>{summaryCount}<DisclosureArrow /></span></summary>
    <div className="reactenz-download-disclosure-body">{children}</div>
  </details>;
}
const exports = [
  { title: "Reaction table", type: "reactions", description: "Reaction identifiers, equations, structures, kinetics, and external cross-references." },
  { title: "Enzyme table", type: "enzymes", description: "Protein identity, sequences, source organisms, structures, domains, and kinetics." },
  { title: "Source-organism table", type: "organisms", description: "Organism-level reaction, enzyme, annotation, and structure summaries." },
  { title: "Chassis-annotation table", type: "chassis", description: "Reported biological-context annotations and their linked records." },
];
const exportFormats = [
  { format: "xml", label: "Export Excel XML" },
  { format: "tsv.gz", label: "Export TSV.GZ" },
];
const snapshotFiles = [
  { file: "catalog", label: "Download complete file catalog (JSON)" },
  { file: "citation", label: "Download CITATION.cff" },
];
const commonlyUsedTables = [
  { stem: "web_reactions", label: "Reactions" },
  { stem: "web_enzymes", label: "Enzymes" },
  { stem: "web_reaction_enzymes", label: "Reaction–enzyme associations" },
  { stem: "web_reaction_compounds", label: "Reaction participants" },
  { stem: "web_kinetic_source_annotations", label: "Kinetic source annotations" },
];
const tabularFormats = [
  { suffix: "tsv.gz", label: "TSV.GZ", group: "tsv" },
  { suffix: "csv.gz", label: "CSV.GZ", group: "csv" },
] as const;

export default function DownloadsPage() {
  const edition = publicSnapshotCatalog();
  const catalog = edition ? { ...edition, release_date: edition.data_date } : getReviewedCatalog();
  if (!catalog) return <main className="reactenz-container reactenz-page">
    <section className="reactenz-page-panel"><h1>Downloads</h1><p>The download snapshot is being prepared. Please reload shortly.</p></section>
  </main>;

  const version = publicReleaseVersion(catalog.revision);
  const fileHref = edition ? publicSnapshotHref : reviewedHref;
  const files = new Map(catalog.files.map(file => [file.name, file]));
  const bundle = catalog.files.find(file => file.group === "bundle");
  const index = files.get("association_ids.tsv.gz");
  const citation = files.get("CITATION.cff");
  const core = files.get("reactenzdb_web.db");
  const model = files.get("model_ready_dataset.sqlite");
  const sqliteCount = catalog.files.filter(file => file.group === "sqlite").length;
  const tableCount = catalog.files.filter(file => file.group === "csv" || file.group === "tsv").length;
  const tables = commonlyUsedTables.flatMap(({ stem, label }) => {
    const formats = tabularFormats.flatMap(format => {
      const file = files.get(stem + "." + format.suffix);
      if (file?.group !== format.group || file.rows === 0) return [];
      return [{ file, label: format.label, href: fileHref(file), size: file.size }];
    });
    return formats.length ? [{ stem, label, formats }] : [];
  });
  const supplements = [
    { name: "enzyme_annotations.sqlite", label: "Enzyme annotations (SQLite)" },
    { name: "coding_sequences.fasta.gz", label: "Coding sequences (FASTA.GZ)" },
    { name: "reaction_assay_evidence.sqlite", label: "Reaction assay evidence (SQLite)" },
    { name: "PUBLIC_SCOPE_ALIGNMENT.json", label: "Public data scope (JSON)" },
  ].flatMap(({ name, label }) => {
    const file = files.get(name);
    return file ? [{ file, label }] : [];
  });
  const license = files.get("LICENSE_DATA.txt");

  return <main className={"reactenz-container reactenz-page reactenz-downloads-page " + styles.page}>
    <section id="download-availability" className="reactenz-page-panel overflow-hidden scroll-mt-28">
      <div className="reactenz-downloads-hero-grid grid gap-6 lg:grid-cols-[1fr_380px] lg:items-center">
        <div>
          <p className="reactenz-eyebrow">Data release</p>
          <h1 className="reactenz-downloads-hero-title mb-4">Downloads and reproducibility</h1>
          <p className="reactenz-page-copy">Download reactions, enzymes and their associations as individual tables or together in the full release.</p>
        </div>
        <div className="rounded-2xl border border-border bg-white/90 p-5 dark:border-dark_border dark:bg-darkmode/80">
          <div className="text-sm font-black uppercase tracking-wider text-muted">Current downloads</div>
          <dl className="mt-4 grid grid-cols-[1fr_auto] gap-2 text-sm text-midnight_text dark:text-white/80">
            <dt>{version ? "Version" : "Data revision"}</dt><dd className="font-bold">{version ?? catalog.revision}</dd>
            <dt>Data updated</dt><dd>{revisionDate(catalog.revision, catalog.release_date)}</dd>
            <dt>SQLite databases</dt><dd>{sqliteCount}</dd>
            <dt>CSV / TSV files</dt><dd>{tableCount}</dd>
          </dl>
        </div>
      </div>
    </section>

    <section className="reactenz-recommended-downloads mt-8 scroll-mt-28" id="sqlite-files">
      <h2 className="reactenz-tools-section-title mb-5">Data packages</h2>
      <p className="mb-4 text-sm leading-6 text-muted">{edition ? "Join records using ReactEnzDB reaction and enzyme IDs. Follow source links to the original database records and use the cited publications to review the evidence." : "Release databases and tables for offline analysis."}</p>
      <div className="reactenz-featured-download-grid">
        {bundle ? <PackageCard kicker="All formats" title="Complete download bundle" description="All release files, including SQLite databases, CSV/TSV tables, field dictionaries, and citation metadata." file={bundle} href={edition ? fileHref(bundle) : "/api/reactenzdb/release-file?file=bundle"} action="Download ZIP" /> : null}
        {core ? <PackageCard kicker="Offline analysis" title="ReactEnzDB SQLite" description="Reaction and enzyme records, their associations, and supporting annotations for offline queries." file={core} href={edition ? fileHref(core) : "/api/reactenzdb/release-file?file=db"} action="Download database" /> : null}
        {model ? <PackageCard kicker="Machine learning" title="Model-ready dataset" description="Reaction and enzyme-candidate features for machine learning. See the release catalog for its input snapshot." file={model} href={edition ? fileHref(model) : "/api/reactenzdb/release-file?file=model_ready_db"} action="Download dataset" /> : null}
      </div>
    </section>

    {tables.length ? <section className="mt-8 border-t border-border pt-7 scroll-mt-28" id="bulk-table-files">
      <h2 className="reactenz-tools-section-title" id="tsv-files">Common data tables</h2>
      {index ? <p className="mt-2 text-sm leading-6 text-muted">These tables use the same reaction and enzyme IDs as the website. Source links lead to the original records.
        {" "}<a className="font-semibold text-primary underline" href={fileHref(index)} download>Association ID index (REO, R, E)</a>
        {" · "}<a className="font-semibold text-primary underline" href="/api/reactenzdb/release-file?file=v2:catalog">File checksums</a></p> : null}
      <ul className="mt-4 divide-y divide-border border-y border-border dark:divide-dark_border">
        {tables.map(({ stem, label, formats }) => <li className={styles.fileRow + " scroll-mt-28"} key={stem}
          id={stem === "web_reaction_enzymes" ? "reaction-enzyme-download" : stem === "web_kinetic_source_annotations" ? "kinetic-source-download" : undefined}>
          <div className="min-w-0 flex-1 basis-64">
            <span className="font-semibold text-midnight_text dark:text-white">{label}</span>
            {formats[0].file.rows != null && <span className="ml-2 whitespace-nowrap text-xs text-muted">{formats[0].file.rows.toLocaleString("en-US")} records</span>}
          </div>
          <div className={styles.fileFormats}>
            {formats.map(({ file, label: format, href, size }) => <a key={file.path} href={href} download className={styles.fileFormat} aria-label={"Download " + label + " as " + format + " (" + bytes(size) + ")"}>
              <span>{format}</span><span className="text-xs font-normal text-muted">{bytes(size)}</span>
            </a>)}
          </div>
        </li>)}
      </ul>
    </section> : null}

    <InfoGroup title="Annotations and evidence" label="Supplementary data" id="enzyme-annotation-files"
      description="Coding sequences, enzyme annotations, and reaction assay evidence."
      summaryCount={(supplements.length + 1) + " files"}>
      <p className="mb-4 text-sm leading-6 text-muted" id="public-download-scope">The scope file explains source exclusions and record counts.</p>
      <ul className="divide-y divide-border border-y border-border dark:divide-dark_border">
        {supplements.map(({ file, label }) => <li className={styles.fileRow} key={file.path}>
          <a className="font-semibold text-primary hover:underline" href={fileHref(file)}>{label}</a>
          <span className="text-xs text-muted">{bytes(file.size)}</span>
        </li>)}
        <li className={styles.fileRow} id="literature-notes">
          <a className="font-semibold text-primary hover:underline" href="/data/reaction-enzyme-literature.json" download>Pair-linked literature supplement (JSON)</a>
        </li>
      </ul>
    </InfoGroup>

    <InfoGroup title="Filtered list-page downloads" label="Interactive exports" id="filtered-exports"
      description="Export filtered records from list pages, or download a full table here."
      summaryCount={(exports.length * exportFormats.length) + " export options"}>
      <p className="mb-5 text-sm leading-7 text-muted">Use the export button on each list page to keep its filters, selected rows, and visible columns.</p>
      <div className="divide-y divide-border dark:divide-dark_border">{exports.map(item => (
        <article key={item.type} className="grid gap-4 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div className="min-w-0">
            <h3 className="font-bold text-midnight_text dark:text-white">{item.title}</h3>
            <p className="mt-2 text-sm leading-6 text-muted">{item.description}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {exportFormats.map(({ format, label }) => (
              <ExportDownloadButton key={format} href={"/api/reactenzdb/export?type=" + item.type + "&format=" + format} label={label} />
            ))}
          </div>
        </article>
      ))}</div>
    </InfoGroup>

    <InfoGroup title="Snapshot and citation" label="Release information" id="snapshot-citation"
      description="Complete file catalog with checksums, citation, and data license."
      summaryCount={(snapshotFiles.length + (license ? 1 : 0)) + " files"}>
      <div className="break-words text-sm leading-7 text-muted" id="release-documents">
        {version ? <p>Cite ReactEnzDB version {version}, released <time>{revisionDate(catalog.revision, catalog.release_date)}</time>. Download the citation in CFF format below.</p> : null}
        <p>Data snapshot ID: <code>{catalog.revision}</code>.</p>
        {edition ? <p><a className="font-semibold text-primary underline" href="/api/reactenzdb/release-file?file=bundle">Original 1.0 archive</a>{" · "}<a className="font-semibold text-primary underline" href="/api/reactenzdb/release-file?file=catalog">Original checksums</a></p> : null}
        {catalog.source_snapshot !== catalog.revision ? <p>Source snapshot <code>{catalog.source_snapshot}</code>.</p> : null}
        <div className="mt-4 flex flex-wrap gap-3">
          {snapshotFiles.map(({ file, label }) => (
            <Button key={file} href={edition && file === "catalog" ? "/api/reactenzdb/release-file?file=v2:catalog" : edition && citation && file === "citation" ? fileHref(citation) : "/api/reactenzdb/release-file?file=" + file}>{label}</Button>
          ))}
          {license ? <Button href={fileHref(license)}>Download data license</Button> : null}
          <a className="inline-flex items-center text-sm font-semibold text-primary hover:underline" href="/documentation/api">API documentation</a>
        </div>
      </div>
    </InfoGroup>
  </main>;
}
