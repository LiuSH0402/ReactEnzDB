import Link from "next/link";
import type { Metadata } from "next";
import { reactEnzDBBrand } from "@/lib/brand";
import { getLocalReleaseRevision } from "@/lib/localReleaseRevision";
import { publicReleaseVersion } from "@/lib/releaseDate";
import { REACTENZDB_RELEASE } from "@/lib/release";
import styles from "./about.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "About",
  description: "About ReactEnzDB: data sources, methods, evidence interpretation, limitations, citation, and maintenance.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  const revision = getLocalReleaseRevision();
  const version = revision && publicReleaseVersion(revision.revision);
  return (
    <main className={`reactenz-container reactenz-page ${styles.page}`}>
      <header className="reactenz-page-panel">
        <p className="reactenz-eyebrow">About the database</p>
        <h1>About ReactEnzDB</h1>
        <div className={styles.heroCopy}>
          <p className={styles.fullName}>{reactEnzDBBrand.formalName}</p>
          <p className="reactenz-page-copy">
            ReactEnzDB brings reaction and enzyme records together for biosynthetic route planning. Start with an enzyme, search by substrate and product, or match a step proposed by a planning tool to a reference reaction.
          </p>
        </div>
      </header>

      <div className={styles.content}>
        <ul className={styles.features}>
          <li><strong><Link href="/relations">Reaction–enzyme associations</Link></strong><span>Explore 249,032 source-attributed associations. For each pair, check which assays or kinetic measurements are available.</span></li>
          <li><strong><Link href="/hosts">Host metabolic models</Link></strong><span>Browse {REACTENZDB_RELEASE.hostCount} models. For a matched reaction, check which direction the model allows.</span></li>
          <li><strong><Link href="/tools">Planning tool results</Link></strong><span>Start with a target molecule, explore proposed precursors, and look up candidate enzymes for matching reactions.</span></li>
        </ul>
        <nav className={styles.contents} aria-label="On this page">
          <a href="#methodology">Methods</a>
          <a href="#limitations">Limitations</a>
          <a href="#release">Release & citation</a>
          <a href="#maintenance">Team & maintenance</a>
        </nav>

        <section id="methodology" className={styles.section} aria-labelledby="methods-title">
          <h2 id="methods-title">Data sources & methods</h2>
          <p>Source records retain their identifiers and provenance. The summaries below explain how records are
            connected and how to interpret the evidence.</p>
          <div className={styles.details}>
            <details>
              <summary>Sources and record construction</summary>
              <div className={styles.detailBody}>
                <p>Source-labelled records and cross references include RDBSB, BRENDA, SABIO-RK, Rhea, MetaCyc,
                  M-CSA, OED, UniProt, ChEBI, PubChem, MNXref, PDB, AlphaFold, InterPro, and Pfam.
                  KEGG identifiers link to the original website. Source terms continue to apply.</p>
                <ol>
                  <li>Normalize reaction, compound, protein, organism, and literature identifiers while retaining the originals.</li>
                  <li>Connect reactions to enzyme candidates using stable reaction ID + biopart ID + source-organism associations.
                    Biopart consolidation also considers sequence and organism context.</li>
                  <li>Add kinetics, literature, protein annotations, structures, mechanism evidence, and host-model mappings
                    without overwriting source provenance.</li>
                </ol>
                <p>Derived datasets retain source versions and input hashes. Consult the <Link href="/downloads">download
                  manifests and data-layer lineage</Link> before combining snapshots; derived layers may use different input populations.</p>
              </div>
            </details>
            <details>
              <summary>Annotation coverage and mapping confidence</summary>
              <div className={styles.detailBody}>
                <p>Annotation richness scores combine capped contributions from publication and field PMIDs, kinetic PMIDs,
                  independent cross-reference databases, sequence and structure completeness, source-retained chassis annotations,
                  protein annotations, and mechanism evidence. Strong: ≥75; moderate: 45–74; limited: &lt;45.
                  Scores describe annotation coverage, not correctness or experimental success probabilities.
                  A linked reaction alone does not establish host-context evidence.</p>
                <dl className={styles.definitions}>
                  <div><dt>Exact identifier</dt><dd>A shared eligible identifier supports a direct cross-database link.</dd></div>
                  <div><dt>Record-context match</dt><dd>Compatible identifiers and organism, substrate, parameter, or literature context support a link that should be checked at its source.</dd></div>
                  <div><dt>EC-class context</dt><dd>A shared EC class supports candidate exploration; it does not establish reaction or protein equivalence.</dd></div>
                  <div><dt>Unresolved / not mapped</dt><dd>Insufficient evidence is retained explicitly rather than forced into a match.</dd></div>
                </dl>
              </div>
            </details>
            <details>
              <summary>Structure coverage and quality checks</summary>
              <div className={styles.detailBody}>
                <p><strong>ChEBI-complete structure set:</strong> every participant maps to a ChEBI-normalized compound with
                  normalization status <code>complete_structure</code>. <strong>Structure-capable set:</strong> every participant
                  is marked model-structure-capable; the ChEBI-complete set is assigned first and excluded from this second set.</p>
                <p>These sets describe compound-structure availability, not biological correctness. Mass and charge balance
                  distinguish balanced records, detected differences, and records that cannot be assessed from the available data.</p>
                <p>Integrity and mapping checks are automated release checks. They are separate from independent human review.
                  Equation equality means unspecified direction; a source bidirectional arrow is not a thermodynamic reversibility measurement.</p>
              </div>
            </details>
            <details id="expression-evidence">
              <summary>Expression evidence and host context</summary>
              <div className={styles.detailBody}>
                <p>Article-level extraction screens for expression, solubility, activity, purification, construct, and induction
                  information. E1–E4 describe candidate specificity, not calibrated success probabilities. Records retain
                  publication links, reported conditions, and source traceability; machine-extracted candidates require source review.</p>
                <p>Source organisms describe enzyme origins. Chassis annotations retain reported expression hosts, strains,
                  cell lines, or other biological context. Host Context uses genome-scale model identities and reaction × model
                  mapping. These are distinct from curated host recommendations or expression-success predictions.</p>
                <p>Public expression downloads exclude PDFs, local paths, and bulk verbatim source paragraphs.
                  <Link href="/expression-evidence"> Explore expression evidence</Link> or <Link href="/hosts">host models</Link>.</p>
              </div>
            </details>
          </div>
        </section>

        <section id="limitations" className={styles.section} aria-labelledby="limitations-title">
          <h2 id="limitations-title">Known limitations</h2>
          <ul className={styles.limitations}>
            <li>Linked annotations, available structures, and tool predictions do not establish catalytic activity, successful expression, or pathway performance.</li>
            <li>Missing or unmapped values may reflect reporting, mapping, integration, or redistribution limits; they do not establish biological absence.</li>
            <li>The release does not report completed blinded manual-review results or an empirical error rate. Automated acceptance is separate from independent review.</li>
            <li>Host-model matches provide metabolic context, not host recommendations, FBA results, substrate-supply scores, or expression-success scores. External planning tools are not performance-ranked by ReactEnzDB.</li>
          </ul>
        </section>

        <section id="release" className={styles.section} aria-labelledby="release-title">
          <h2 id="release-title">Release & citation</h2>
          <dl className={styles.release}>
            <div><dt>{version ? "Version" : revision ? "Data revision" : "Base release"}</dt><dd>{version ?? revision?.revision ?? REACTENZDB_RELEASE.version}</dd></div>
            <div><dt>{revision?.published ? "Data updated" : revision ? "Local data updated" : "Base freeze date"}</dt>
              <dd><time dateTime={revision?.date || REACTENZDB_RELEASE.date}>{revision?.date || REACTENZDB_RELEASE.date}</time></dd></div>
          </dl>
          <p>For reproducibility, cite ReactEnzDB, the exact release and data revision, your access date, and the original
            databases supporting the records used. <Link href="/downloads">Download datasets and release documentation</Link>.</p>
          <details className={styles.releaseDetails}>
            <summary>Exact revision and use of the data</summary>
            <div className={styles.detailBody}>
              {revision ? <p>Snapshot ID: <code>{revision.revision}</code>.</p> : null}
              <p>Base release {REACTENZDB_RELEASE.version} was frozen on <time dateTime={REACTENZDB_RELEASE.date}>{REACTENZDB_RELEASE.date}</time>.
                Manifests, schemas, checksums, and source terms accompany the downloads.</p>
              <p>Intended for academic and non-commercial research. Original source-database terms remain applicable.</p>
            </div>
          </details>
        </section>

        <section id="maintenance" className={styles.section} aria-labelledby="maintenance-title">
          <h2 id="maintenance-title">Team & maintenance</h2>
          <p>Maintained by the LinDing Group at the University of Electronic Science and Technology of China (UESTC).</p>
          <p>Questions and corrections: <a href="mailto:hlin@uestc.edu.cn">hlin@uestc.edu.cn</a>.
            Include the record ID, page or filename, release version, access date, and supporting identifiers or literature.</p>
          <details className={styles.releaseDetails}>
            <summary>Maintenance and version policy</summary>
            <div className={styles.detailBody}>
              <p>The maintainers commit to keeping the resource accessible and maintained for at least five years after
                publication, subject to institutional server availability and source-database licensing constraints.</p>
              <p>Verified corrections may be issued as patches. Larger source or schema refreshes are planned annually or
                semi-annually, depending on source availability and curation workload. Corrections affecting interpretation
                should be versioned and documented rather than silently replacing an earlier release.</p>
              <p>Public releases are assigned versions, dates, manifests, schema documentation, and SHA256 checksums.
                Previous downloads are to be retained or archived for reproducibility. Deprecated fields should remain
                documented for at least one major release cycle when feasible. Server backups are separate from an independent repository archive or DOI.</p>
            </div>
          </details>
        </section>
      </div>
    </main>
  );
}
