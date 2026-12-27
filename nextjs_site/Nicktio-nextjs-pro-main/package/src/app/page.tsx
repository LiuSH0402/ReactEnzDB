import Link from "next/link";
import { Metadata } from "next";
import DatabaseMap from "@/components/ReactEnz/DatabaseMap";
import { HomeSearch } from "@/components/ReactEnz/HomeSearch";
import { reactEnzDBBrand } from "@/lib/brand";
import { getStats } from "@/lib/reactenzdb";
import { dataReleaseLabel, getLocalReleaseRevision } from "@/lib/localReleaseRevision";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: reactEnzDBBrand.name,
  description: reactEnzDBBrand.description,
};

export default function Home() {
  const stats = getStats();
  const revision = getLocalReleaseRevision();
  const entries = [
    {
      title: "Explore reaction–enzyme associations",
      text: "Find reactions linked to an enzyme and review the evidence available for each reaction–enzyme pair.",
      href: "/relations",
      link: "Browse associations",
    },
    {
      title: "Check reactions in host models",
      text: "Look up a reaction in selected host models and compare the direction each model allows with your proposed route.",
      href: "/tools/pathway-host-context",
      link: "Check a route",
    },
    {
      title: "Match predictions to database reactions",
      text: "Explore possible precursors for a target molecule, then match a predicted step to a reference reaction to find candidate enzymes.",
      href: "/tools",
      link: "Choose a planning tool",
    },
  ];

  return (
    <main className="reactenz-home">
      <section className="reactenz-home-hero">
        <div className="reactenz-container reactenz-home-hero-grid">
          <div className="reactenz-hero-copy">
            <div className="reactenz-hero-kicker">
              <span className="reactenz-live-dot" />
              {reactEnzDBBrand.formalName}
            </div>
            <h1 className="reactenz-hero-title">{reactEnzDBBrand.name}</h1>
            <p className="reactenz-hero-lead">
              {reactEnzDBBrand.subtitle}
            </p>
            <p className="reactenz-hero-body">
              Predict possible precursors, match proposed steps to reference reactions, and inspect linked enzymes and reaction direction in host metabolic models.
            </p>

            <HomeSearch />
          </div>

          <div className="reactenz-model-panel-wrap">
            <div className="reactenz-model-panel-heading">
              <span>Reaction, enzyme and host-model records</span>
              <span>{dataReleaseLabel(revision)}</span>
            </div>
            <DatabaseMap stats={stats} />
          </div>
        </div>
      </section>

      <section className="reactenz-workflows" aria-labelledby="explore">
        <div className="reactenz-container">
          <h2 id="explore" className="reactenz-explore-title">Explore ReactEnzDB</h2>
          <div className="reactenz-workflow-grid">
            {entries.map((entry) => (
              <article key={entry.href}>
                <h3>{entry.title}</h3>
                <p>{entry.text}</p>
                <Link href={entry.href}>{entry.link} <span aria-hidden="true">→</span></Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="reactenz-home-cta">
        <div className="reactenz-container">
          <div>
            <p>Open research infrastructure</p>
            <h2>Use the release in your own workflow.</h2>
          </div>
          <div className="reactenz-home-cta-actions">
            <Link href="/downloads">Download datasets</Link>
            <Link href="/documentation/api">View API documentation</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
