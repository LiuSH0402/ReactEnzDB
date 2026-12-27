import Link from "next/link";
import type { Metadata } from "next";
import HelpFigure, { HelpSectionLink } from "@/components/ReactEnz/HelpFigure";
import { helpFigures } from "./helpFigures";
import { faqs } from "./helpReference";
import Tutorial from "./HelpTutorial";
import styles from "./help.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Help", description: "Illustrated tutorials for searching, reading evidence, using tools, downloading data, and accessing the ReactEnzDB API.", alternates: { canonical: "/help" } };

const Figure = ({ id }: { id: string }) => <HelpFigure figure={helpFigures[id]} />;

export default function HelpPage() {
  return <main className={`reactenz-container reactenz-page ${styles.page}`}>
    <section className="reactenz-page-panel">
      <p className="reactenz-eyebrow">Help</p>
      <h1>How to use ReactEnzDB</h1>
      <p className={`reactenz-page-copy ${styles.introCopy}`}>Open a topic for a screenshot walkthrough. Numbered red boxes match the explanations below each image; select an image to view it at full size.</p>
    </section>

    <div className={styles.guide}>
      <Tutorial id="search-input" number={1} title="Search and input methods" description="Find records, draw a molecule, upload MOL/SDF, or review an image-recognized structure.">
        <p>Use Records for a name or identifier. Select Substrate / product to search by molecular structure. You can fill either side or both.</p>
        <div className={styles.links}><Link href="/search?mode=records">Record search</Link><Link href="/search?mode=structure">Substrate / product search</Link><Link href="/browse">Browse records</Link></div>
        <Figure id="search-records" /><Figure id="search-results" /><Figure id="structure-input" /><Figure id="structure-editor" /><Figure id="structure-results" />
        <p className={styles.note}>For ChemDraw, save as MDL Molfile or copy as SMILES. Image recognition suggests a structure for you to review; images are processed on the ReactEnzDB server and are not retained after processing.</p>
      </Tutorial>

      <Tutorial id="details-evidence" number={2} title="Details and evidence" description="Find the enzyme linked to a reaction, review evidence for the pair, and explore host models.">
        <p>Use the detail navigation to move between associated records, kinetic parameters, and evidence. Open Record details for the source and experimental qualifications, and follow PMID links to the cited papers.</p>
        <div className={styles.links}><Link href="/reactions">Reaction records</Link><Link href="/enzymes">Enzyme records</Link><Link href="/hosts">Host models</Link><Link href="/statistics">Release statistics</Link></div>
        <p id="association-guide">In <Link href="/relations">Reaction–enzyme associations</Link>, filter by reaction or enzyme ID. Open an association such as <Link href="/relations/REO010273">REO010273</Link> to see the reaction, the enzyme and its source organism. Check pair-linked kinetics for measurements assigned to that pair. The publication list also includes papers linked to either record.</p>
        <Figure id="reaction-record" /><Figure id="reaction-candidates" /><Figure id="reaction-kinetics" /><Figure id="reaction-evidence" /><Figure id="reaction-field-evidence" />
        <Figure id="enzyme-associated-reactions" /><Figure id="enzyme-kinetics" /><Figure id="enzyme-structure" />
        <p className={styles.note}>In the enzyme Structure section, choose an entry and select Load 3D viewer. You can also open Mol* in a new tab.</p>
        <Figure id="host-model" />
      </Tutorial>

      <Tutorial id="planning-tools" number={3} title="Planning tools" description="Choose a tool, submit a target, and interpret predictions and database matches.">
        <p>Compare the five tools on <Link href="/tools#comparison">Tools</Link>. GSETRetro, READRetro, BioG2G, and RetroBioCat accept a target structure using the controls in <HelpSectionLink id="search-input">Search and input methods</HelpSectionLink>. MetQuest uses source and target metabolites with their model compartments.</p>
        <div className={styles.links}><Link href="/tools/gsetretro">GSETRetro</Link><Link href="/tools/readretro">READRetro</Link><Link href="/tools/biog2g">BioG2G</Link><Link href="/tools/retrobiocat">RetroBioCat</Link><Link href="/tools/metquest">MetQuest</Link></div>
        <Figure id="tools-guide" /><Figure id="single-step-input" /><Figure id="single-step-result" /><Figure id="reaction-match" /><Figure id="readretro-result" /><Figure id="biog2g-lookup" /><Figure id="retrobiocat" /><Figure id="metquest-result" />
        <p className={styles.note}>Predicted precursor sets, route steps, and model membership require independent review. A database match retrieves reference evidence; it does not validate a new route or establish activity in a new experimental system.</p>
      </Tutorial>

      <Tutorial id="downloads-api" number={4} title="Downloads, exports, and API" description="Choose a release package, export selected records, or retrieve JSON programmatically.">
        <p>Use Downloads for release files, table controls for a filtered subset, and the REST API for programmatic record access.</p>
        <div className={styles.links}><Link href="/downloads">Downloads</Link><Link href="/documentation/api">API documentation and examples</Link></div>
        <Figure id="download-packages" />
        <p>Download the <Link href="/downloads#reaction-enzyme-download">reaction–enzyme association table</Link> for all 249,032 links. For the 120,094 reported kinetic entries, choose <Link href="/downloads#kinetic-source-download">Kinetic source annotations (TSV.GZ)</Link>.</p>
        <Figure id="browse-filters" /><Figure id="table-export" />
        <p>To retrieve the association for reaction <code>R02074</code> and enzyme <code>E103002</code>, query the relations endpoint. The matching record has <code>reo_id</code> <code>REO010273</code>.</p>
        <pre className={styles.code}><code>{'curl "http://reactenzdb.lin-group.cn/api/reactenzdb/relations?reaction=R02074&enzyme=E103002&pageSize=1"'}</code></pre>
        <p className={styles.note}>For reproducibility, record the snapshot identifier, data revision, access date, and file SHA256 from the downloadable catalog or manifest. Read the current release-governance and data-use notices on Downloads.</p>
      </Tutorial>

      <Tutorial id="questions-terms" number={5} title="Common questions" description="Interpret assay evidence, host information, and missing measurements.">
        <div className={styles.reference}>{faqs.map(item => <section key={item.q} className={styles.question}><h3>{item.q}</h3><p>{item.a}</p></section>)}</div>
        <div className={styles.links}><Link href="/downloads#snapshot-citation">How to cite this release</Link><Link href="/methodology">Methodology and QA</Link></div>
      </Tutorial>
    </div>

    <section className={styles.contact}>
      <h2>Contact and feedback</h2>
      <p>For data corrections, collaboration requests, or citation questions, contact <a href="mailto:hlin@uestc.edu.cn">hlin@uestc.edu.cn</a>. Include the record ID, release version, affected page or API route, and supporting PMID/DOI or database identifier.</p>
      <p><Link href="/maintenance">Maintenance and issue-reporting policy</Link></p>
    </section>
  </main>;
}
