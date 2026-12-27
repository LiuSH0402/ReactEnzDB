import Link from "next/link";
import type { Metadata } from "next";
import { getHostRegistryPreview } from "@/lib/hostRegistryPreview";
import { getStats } from "@/lib/reactenzdb";
import { browseDataLinks } from "@/lib/siteNavigation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Browse data",
  description: "Browse ReactEnzDB reactions, enzymes, and host models.",
  alternates: { canonical: "/browse" },
};

const primary = [
  {
    ...browseDataLinks[0],
    countKey: "reactions" as const,
    text: "Open transformation records, participant structures, and the enzyme candidates linked to each reaction.",
    action: "Open reactions",
  },
  {
    ...browseDataLinks[1],
    countKey: "enzymes" as const,
    text: "Open enzyme candidates with sequence, kinetics, UniProt mapping, and source-organism provenance.",
    action: "Open enzymes",
  },
  {
    ...browseDataLinks[3],
    countKey: "reaction_enzyme_pairs" as const,
    text: "Inspect the source and supporting records for one reaction linked to one enzyme.",
    action: "Browse associations",
  },
];

export default function BrowsePage() {
  const stats = getStats();
  const hostCount = getHostRegistryPreview()?.length ?? 0;

  return (
    <main className="reactenz-container reactenz-page reactenz-browse-page">
      <section className="reactenz-page-intro reactenz-page-compact-hero">
        <p className="reactenz-eyebrow">Browse ReactEnzDB</p>
        <h1>Browse database records and host models</h1>
        <p className="reactenz-page-copy">
          Look up a reaction, an enzyme, their association or a host metabolic model.
        </p>
      </section>

      <nav aria-label="Browse data resources" className="reactenz-browse-board">
        {primary.map((item) => (
          <Link className="reactenz-browse-entry" href={item.href} key={item.href}>
            <div className="reactenz-browse-entry-top">
              <strong>{item.label}</strong>
              <span>{Number(stats[item.countKey] ?? 0).toLocaleString()}</span>
            </div>
            <p>{item.text}</p>
            <em>{item.action} →</em>
          </Link>
        ))}
        <Link className="reactenz-browse-entry is-host" href={browseDataLinks[2].href}>
          <div className="reactenz-browse-entry-top">
            <strong>{browseDataLinks[2].label}</strong>
            <span>{hostCount.toLocaleString()}</span>
          </div>
          <p>Genome-scale model identities and published Host Context reaction matches. Not source organisms, chassis annotations, or curated hosts.</p>
          <em>Open hosts →</em>
        </Link>
      </nav>
    </main>
  );
}
