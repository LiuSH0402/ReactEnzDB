import { publishedHostMatchSummary } from "@/lib/releaseMetrics";
import KineticsSankey from "./KineticsSankey";
import { getStatisticsSummary } from "@/lib/statisticsSummary";
import AnalysisScope from "@/components/ReactEnz/AnalysisScope";
import type { Metadata } from "next";
import Link from "next/link";
import { DirectionChart, ECChart } from "./InteractiveCharts";
import { getReactionEnzymeDistribution } from "@/lib/reactenzdb";
import styles from "./charts.module.css";
import { getHostRegistryPreview } from "@/lib/hostRegistryPreview";
import type { CSSProperties } from "react";
import { dataReleaseLabel, getLocalReleaseRevision } from "@/lib/localReleaseRevision";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Release statistics",
  description: "ReactEnzDB release-level reaction, enzyme, association, source-organism, chassis-annotation, kinetics, compound, and structure coverage statistics.",
  alternates: { canonical: "/statistics" },
};

type CountRow = {
  label: string;
  count: number;
  percent?: number;
  reaction_count?: number;
  enzyme_count?: number;
  organism_count?: number;
  href?: string;
};

type ClusterLevel = {
  clusters?: number;
  compression_vs_enzyme_records?: number;
};

const FIGURE_SVG = "/statistics/overview.svg";
const SUMMARY_JSON = "/statistics/summary.json";
// Matches SOURCE_DIRECTION_V2 in scripts/data_semantics.py.
const directionLegend: Record<string, { meaning: string; color: string }> = {
  "=": { meaning: "Direction unspecified", color: "#2f7de1" },
  "=>": { meaning: "Left to right", color: "#25aa9b" },
  "<=": { meaning: "Right to left", color: "#e8a746" },
  "<=>": { meaning: "Bidirectional", color: "#76aceb" },
  "<-->": { meaning: "Bidirectional", color: "#72849e" },
};

function directionKey(symbol: string) {
  return directionLegend[symbol] ?? { meaning: "Unclassified notation", color: "#888e96" };
}

function format(value: number | undefined) {
  return Number(value ?? 0).toLocaleString();
}

function percentage(value: number | undefined, total: number | undefined) {
  return total ? Math.min(100, Math.max(0, (Number(value ?? 0) / total) * 100)) : 0;
}

function SectionTitle({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <div className="stats-section-title">
      <div>
        <p className="reactenz-eyebrow">{eyebrow}</p>
        <h2 className="reactenz-tools-section-title">{title}</h2>
      </div>
      <p>{children}</p>
    </div>
  );
}

function BubbleLandscape({ stats, associations }: {
  stats: Record<string, number>;
  associations: ReturnType<typeof getStatisticsSummary>["reaction_enzyme_associations"];
}) {
  const items = [
    { key: "reactions", label: "Reactions", value: stats.reactions, tone: "cyan" },
    { key: "enzymes", label: "Enzymes", value: stats.enzymes, tone: "teal" },
    { key: "associations", label: "Reaction–enzyme associations", value: associations.records, tone: "green" },
    { key: "kinetics", label: "Kinetic source annotations", value: stats.kinetic_source_annotations ?? 0, tone: "violet" },
    { key: "compounds", label: "Compounds", value: stats.compounds, tone: "amber" },
  ];
  const largestCount = Math.max(1, ...items.map((item) => item.value ?? 0));

  return (
    <div>
      <div className="stats-panel-heading">
        <div><span>Entity counts</span><h3>Record scale</h3></div>
        <p>Circle sizes use a compressed scale for readability. Read labels for exact counts.</p>
      </div>
      <div className="stats-bubble-cloud" role="group" aria-label="Database record counts; circle sizes use a compressed scale">
        {items.map((item) => {
          const scale = Math.pow(Math.max(0, item.value ?? 0) / largestCount, 1 / 6);
          return (
            <figure
              className="stats-bubble-item scroll-mt-24"
              id={item.key === "associations" ? "reaction-enzyme-associations" : undefined}
              key={item.label}
              data-count={item.value ?? 0}
              style={{ "--bubble-scale": scale } as CSSProperties}
              title={`${item.label}: ${format(item.value)}`}
            >
              <div className="stats-bubble-measure" aria-hidden="true">
                <div className={`stats-bubble stats-bubble-${item.tone}`} />
              </div>
              <figcaption>
                <strong>{format(item.value)}</strong>
                <span>{item.label}</span>
              </figcaption>
            </figure>
          );
        })}
      </div>
      <p className="text-xs leading-6 text-muted">Kinetic source annotations count entries reported by the source databases.</p>
    </div>
  );
}

function RingMetric({ label, value, total, color, children }: { label: string; value: number; total: number; color: string; children?: React.ReactNode }) {
  const pc = percentage(value, total);
  const precision = pc < 100 && pc >= 99.9 ? 2 : pc >= 99 ? 1 : 0;
  const rounded = pc.toFixed(precision);
  const display = value < total && Number(rounded) === 100
    ? (Number(pc.toFixed(3)) === 100 ? "<100" : pc.toFixed(3))
    : rounded;
  return (
    <div className="stats-ring-metric" title={`${format(value)} of ${format(total)}`}>
      <div className="stats-ring" style={{ background: `conic-gradient(${color} ${pc * 3.6}deg, #e6edf6 0deg)` }}>
        <div><strong style={display.length > 5 ? { fontSize: 12 } : undefined}>{display}%</strong></div>
      </div>
      <span>{label}</span>
      <small>{format(value)} of {format(total)}{children}</small>
    </div>
  );
}

function EnzymeLinkDistribution({ groups }: { groups: ReturnType<typeof getReactionEnzymeDistribution> }) {
  const total = groups.reduce((sum, group) => sum + group.reactions, 0);
  const largest = Math.max(1, ...groups.map(group => group.reactions));
  return (
    <section className={styles.linksPanel} aria-labelledby="enzyme-links-title">
      <div className="stats-panel-heading">
        <div><h3 id="enzyme-links-title">Linked enzyme records per reaction</h3></div>
      </div>
      <p className={styles.linksNote}>Each of the {format(total)} reactions is counted once. Select a range to browse its reactions.</p>
      <div className={styles.barHeader} aria-hidden="true"><span>Enzyme records</span><span>Reactions</span><span>Share</span></div>
      <ul className={styles.bars}>
        {groups.map(({ min, max, reactions }) => {
          const range = max === null ? `${min}+` : min === max ? String(min) : `${min}–${max}`;
          const query = new URLSearchParams({ minEnzymes: String(min) });
          if (max !== null) query.set("maxEnzymes", String(max));
          return <li key={min}>
            <Link href={`/reactions?${query}`} prefetch={false}
              aria-label={`Browse ${format(reactions)} reactions with ${range} linked enzyme records`}>
              <span className={styles.range}>{range}</span>
              <span className={styles.track} aria-hidden="true"><i style={{ width: `${100 * reactions / largest}%` }} /></span>
              <strong>{format(reactions)}</strong><span className={styles.share}>{percentage(reactions, total).toFixed(1)}%</span>
            </Link>
          </li>;
        })}
      </ul>
    </section>
  );
}

function QualitySplit({ stats }: { stats: Record<string, number> }) {
  const total = stats.reactions || 1;
  const gold = percentage(stats.gold_reactions, total);
  const silver = percentage(stats.silver_reactions, total);
  return (
    <div className={styles.structureCoverage}>
      <div className="stats-panel-heading"><div><span>Structure coverage tiers</span><h3>Reaction structure availability</h3></div></div>
      <div className="stats-segmented-track" aria-label="Structure coverage proportions">
        <i style={{ width: `${gold}%` }} /><i style={{ width: `${silver}%` }} />
      </div>
      <div className="stats-quality-values">
        <div><i /><span>ChEBI-complete structure set</span><strong>{format(stats.gold_reactions)}</strong><small>{gold.toFixed(1)}%</small></div>
        <div><i /><span>Structure-capable set</span><strong>{format(stats.silver_reactions)}</strong><small>{silver.toFixed(1)}%</small></div>
      </div>
      <p className="mt-4 text-xs leading-6 text-muted">These sets describe compound-structure availability, not completed manual review or verified catalytic activity. The structure-capable set excludes the ChEBI-complete overlap.</p>
    </div>
  );
}

function ClusterLineChart({ levels }: { levels: Record<string, ClusterLevel> }) {
  const rows = ["NR100", "NR90", "NR70", "NR50"].map((label) => ({ label, value: Number(levels[label]?.clusters ?? 0) }));
  const max = Math.max(...rows.map((row) => row.value), 1);
  const points = rows.map((row, index) => ({ ...row, x: 72 + index * 154, y: 188 - (row.value / max) * 128 }));
  const line = points.map((point) => `${point.x},${point.y}`).join(" ");
  const area = `72,188 ${line} ${points.at(-1)?.x ?? 534},188`;

  return (
    <div className="stats-line-chart">
      <svg viewBox="0 0 610 235" role="img" aria-label="Sequence cluster count across identity thresholds">
        <defs>
          <linearGradient id="clusterArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2f7de1" stopOpacity="0.22" />
            <stop offset="1" stopColor="#2f7de1" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1="44" y1="188" x2="566" y2="188" className="stats-axis" />
        <polygon points={area} fill="url(#clusterArea)" />
        <polyline points={line} className="stats-cluster-line" />
        {points.map((point) => (
          <g key={point.label}>
            <circle cx={point.x} cy={point.y} r="7" />
            <text x={point.x} y={point.y - 15} textAnchor="middle">{format(point.value)}</text>
            <text x={point.x} y="215" textAnchor="middle">{point.label}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function RankingList({ title, rows }: { title: string; rows: CountRow[] }) {
  return (
    <div className="stats-ranking-list">
      <h3>{title}</h3>
      <ol>
        {rows.slice(0, 8).map((row, index) => (
          <li key={row.label}>
            <span>{String(index + 1).padStart(2, "0")}</span>
            <strong>{row.href ? <Link href={row.href} prefetch={false}>{row.label}</Link> : row.label}</strong>
            <em>{format(row.count)}</em>
          </li>
        ))}
      </ol>
    </div>
  );
}

function ChassisChart({ rows }: { rows: CountRow[] }) {
  const shown = rows.slice(0, 8);
  const largest = Math.max(1, ...shown.map((row) => row.count));
  return (
    <div className={"stats-chart-panel " + styles.chassisChart} data-chart="chassis-annotations" aria-labelledby="chassis-chart-title">
      <div className="stats-panel-heading">
        <h3 id="chassis-chart-title">Top chassis annotations</h3>
        <p>Association records per source label</p>
      </div>
      <ol className={styles.chassisBars}>
        {shown.map(({ label, count, href }) => {
          const bar = (
            <>
              <span className={styles.chassisLabel}>{label}</span>
              <svg className={styles.chassisTrack} viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <rect width={percentage(count, largest)} height="1" />
              </svg>
              <strong>{format(count)}</strong>
            </>
          );
          return <li key={label}>
            {href ? <Link className={styles.chassisRow} href={href} prefetch={false}
              aria-label={`Browse ${label}: ${format(count)} association records`}>{bar}</Link>
              : <div className={styles.chassisRow}>{bar}</div>}
          </li>;
        })}
      </ol>
    </div>
  );
}

export default function StatisticsPage() {
  const summary = getStatisticsSummary();
  const enzymeAnnotations = summary.enzyme_annotations;
  const revision = getLocalReleaseRevision();
  const stats = summary.overall;
  const associations = summary.reaction_enzyme_associations;
  const hosts = getHostRegistryPreview();
  const supplements = summary.supplemental ?? {};
  const clusterLevels = supplements.sequence_clusters?.cluster_summary ?? {};
  const exportVersion = encodeURIComponent(summary.release.snapshot_id ?? summary.release.date);

  return (
    <main className="reactenz-container reactenz-page stats-page">
      <section className="reactenz-page-intro reactenz-page-compact-hero overflow-hidden lg:p-8">
        <div>
          <p className="reactenz-eyebrow">Statistics · {dataReleaseLabel(revision)}</p>
          <h1 className="reactenz-wide-title">Data statistics</h1>
          <p className="reactenz-page-copy stats-hero-copy">Current release scale, annotation coverage, evidence composition, and 30 host models.</p>
        </div>
      </section>

      <section className="stats-section stats-overview-section" id="release-overview">
        <SectionTitle eyebrow="Current release" title="Release overview">
          Explore reaction–enzyme associations, annotation coverage and published host-model matches.
        </SectionTitle>
        <div className={`stats-chart-panel ${styles.overviewPanel}`}>
          <div className={styles.overviewCharts}>
            <BubbleLandscape stats={stats} associations={associations} />
            <div className={styles.coverageCharts}>
              <div className="stats-panel-heading">
                <div><span>Coverage</span><h3>Data completeness</h3></div>
                <p>Share of each corresponding entity layer.</p>
              </div>
              <div className="stats-rings-grid">
                <RingMetric label="Complete reaction structures" value={stats.structure_complete_reactions} total={stats.reactions} color="#2f7de1" />
                <RingMetric label="Enzyme sequences" value={stats.enzymes_with_sequence} total={stats.enzymes} color="#28aa9b" />
                <RingMetric label="UniProt mapping" value={stats.uniprot_mapped_enzymes} total={stats.enzymes} color="#538bd1" />
                <RingMetric label="AlphaFold mapping" value={stats.alphafold_mapped_enzymes} total={stats.enzymes} color="#8c7bd6">
                  <Link href="/enzymes?hasPdb=yes" prefetch={false} className={styles.pdb}
                    aria-label={`Browse ${format(stats.pdb_mapped_enzymes)} enzyme records mapped to PDB`}>
                    PDB mapping <b>{format(stats.pdb_mapped_enzymes)}</b>
                  </Link>
                </RingMetric>
                <RingMetric label="Compound SMILES" value={stats.compounds_with_smiles} total={stats.compounds} color="#e6a84a" />
                <RingMetric label="Compound images" value={stats.compound_images} total={stats.compounds} color="#46b878" />
              </div>
            </div>
          </div>
          {hosts?.length ? (
            <div className="stats-host-summary">
              <strong>{format(hosts.length)}</strong>
              <div><span>Host models</span><p>{publishedHostMatchSummary}</p></div>
              <Link href="/hosts">Open host registry →</Link>
            </div>
          ) : (
            <p className="stats-host-missing">Host-model records are unavailable in this environment.</p>
          )}
        </div>
      </section>

      <section className="stats-section" id="reaction-statistics">
        <SectionTitle eyebrow="Direction, classification, and coverage" title="Reactions">
          Explore reaction direction, EC classification and compound-structure coverage.
        </SectionTitle>
        <div className={`stats-chart-panel ${styles.reactionCharts}`} data-chart="reaction-composition">
          <div className={styles.directionChart}>
            <div className="stats-panel-heading"><div><span>Direction</span><h3>Reaction direction</h3></div></div>
            <DirectionChart rows={summary.reaction.direction.map((row: CountRow) => ({
              label: directionKey(row.label).meaning, symbol: row.label, color: directionKey(row.label).color, value: row.count,
            }))} total={stats.reactions} />
          </div>
          <div>
            <div className="stats-panel-heading"><div><span>Classification</span><h3>EC class distribution</h3></div></div>
            <ECChart rows={summary.reaction.ec_class.map((row: CountRow) => ({ label: row.label, value: row.count }))} />
          </div>
          <QualitySplit stats={stats} />
        </div>
      </section>

      <section className="stats-section" id="enzyme-statistics">
        <SectionTitle eyebrow="Source organisms and sequence families" title="Enzymes">
          Source-organism counts use the same assignments as Browse. An enzyme record can contribute to more than one organism category.
        </SectionTitle>
        <div className="stats-supplement-grid">
          <RankingList title="Top source organisms · enzyme records" rows={summary.enzyme.top_organisms} />
          <div className="stats-chart-panel stats-cluster-panel">
            <div className="stats-panel-heading">
              <div><span>Sequence families</span><h3>Clusters across identity thresholds</h3></div>
              <p>Historical input: {format(supplements.sequence_clusters?.input_audit?.enzyme_records_with_sequence)} sequence-bearing enzymes. Lower thresholds merge related sequences into broader families.</p>
            </div>
            <ClusterLineChart levels={clusterLevels} />
            <AnalysisScope kind="sequence_clusters" />
          </div>
        </div>
      </section>

      <section className="stats-section scroll-mt-24" id="association-statistics">
        <SectionTitle eyebrow="Coverage and distribution" title="Reaction–enzyme associations">
          Each of the {format(associations.records)} associations links a reaction record to an enzyme record.
        </SectionTitle>
        <div className={`stats-chart-panel ${styles.associationCharts}`}>
          <div>
            <div className="stats-panel-heading"><h3>Records with at least one association</h3></div>
            <div className={styles.associationMetrics}>
              <RingMetric label="Reactions" value={associations.linked_reactions} total={stats.reactions} color="#2f7de1" />
              <RingMetric label="Enzyme records" value={associations.linked_enzymes} total={stats.enzymes} color="#28aa9b" />
            </div>
            <Link className="mt-5 inline-block text-sm font-semibold text-primary hover:underline" href="/relations" prefetch={false}>Browse associations →</Link>
          </div>
          <EnzymeLinkDistribution groups={summary.reaction.linked_enzyme_record_distribution} />
        </div>
      </section>

      <section className="stats-section" id="evidence-statistics">
        <SectionTitle eyebrow="Kinetics and reported outcomes" title="Evidence and annotations">
          Explore published kinetic parameters, supplemental enzyme annotations, and reported chassis associations.
        </SectionTitle>
        <div className="scroll-mt-28" id="kinetics-statistics">
          <KineticsSankey data={summary.kinetics} />
        </div>
        {enzymeAnnotations ? (
          <div className="mt-6 flex scroll-mt-28 flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-border pb-4" id="enzyme-annotation-statistics">
            <div>
              <h3 className="text-base font-semibold">Enzyme annotation coverage</h3>
              <p className="mt-1 text-sm text-muted">{format(enzymeAnnotations.enzymes_with_annotations)} enzyme records with supplemental annotations.</p>
            </div>
            <Link className="text-sm font-semibold text-primary" href="/downloads#enzyme-annotation-files">Download annotation data</Link>
          </div>
        ) : null}
        <div className="mt-6">
          <ChassisChart rows={summary.chassis.top_labels} />
        </div>
      </section>

      <section className="stats-export-strip">
        <div>
          <p className="reactenz-eyebrow">Reusable outputs</p>
          <h2 className="reactenz-tools-section-title">Use the same current-release data elsewhere</h2>
        </div>
        <div>
          <a href={`${SUMMARY_JSON}?v=${exportVersion}`} download>Download source JSON</a>
          <a href={`${FIGURE_SVG}?v=${exportVersion}`} download>Download editable SVG</a>
        </div>
      </section>
    </main>
  );
}
