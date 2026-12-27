import fs from "node:fs";
import { getKineticsOverview } from "./kineticsSankey";
import path from "node:path";
import { annotationLabels, getAnnotationReleaseSummary } from "./enzymeAnnotations";
import { getStats, getReactionEnzymeDistribution } from "./reactenzdb";
import { getLocalReleaseRevision } from "./localReleaseRevision";
import { publicReleaseVersion } from "./releaseDate";
import { getHostRegistryPreview } from "./hostRegistryPreview";
import { querySqliteStable } from "./sqlite";
import { analysisProvenance, readAnalysisSummary, type AnalysisKind } from "./analysisProvenance";

export type StatisticRow = { label: string; count: number; href?: string };
export function getStatisticsSummary() {
  const legacy = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public/reactenzdb/statistics/statistics_summary.json"), "utf8"));
  const revision = getLocalReleaseRevision();
  const version = publicReleaseVersion(revision?.revision ?? legacy.release.snapshot_id);
  const overall: Record<string, number> = { ...legacy.overall, ...getStats() };
  const db = path.resolve(process.cwd(), "../../../web_release/reactenzdb_web.db");
  const [associationCoverage] = querySqliteStable<{ linked_reactions: number; linked_enzymes: number }>(db,
    `SELECT COUNT(DISTINCT reaction_id) AS linked_reactions, COUNT(DISTINCT biopart_id) AS linked_enzymes FROM web_reaction_enzymes`);
  const coverage = (label: string, count: number, total: number) => ({ label, count, percent: total ? 100 * count / total : 0 });
  const directions = querySqliteStable<StatisticRow>(db, `SELECT COALESCE(reaction_direction, 'not curated') AS label, COUNT(*) AS count FROM web_reactions GROUP BY reaction_direction ORDER BY count DESC, label ASC`);
  const ecClasses = querySqliteStable<StatisticRow>(db, `SELECT 'EC ' || substr(ec_number_clean,1,1) AS label, COUNT(DISTINCT reaction_id) AS count FROM web_reaction_ec_numbers WHERE ec_number_clean GLOB '[1-7].*' GROUP BY substr(ec_number_clean,1,1) ORDER BY substr(ec_number_clean,1,1)`);
  const organisms = querySqliteStable<{ organism: string; enzyme_count: number; reactenz_organism_id: string }>(db,
    `SELECT org.organism, org.enzyme_count, oid.reactenz_organism_id FROM web_organism_browse_summary org JOIN web_organism_ids oid ON oid.organism=org.organism ORDER BY org.enzyme_count DESC, org.organism ASC LIMIT 8`)
    .map(row => ({ label: row.organism, count: row.enzyme_count, href: `/enzymes?organismId=${row.reactenz_organism_id}` }));
  const chassis = querySqliteStable<{ label: string; record_count: number; reactenz_chassis_id: string }>(db,
    `SELECT cl.label, cl.record_count, cid.reactenz_chassis_id FROM web_chassis_labels cl JOIN web_chassis_ids cid ON cid.label=cl.label ORDER BY cl.record_count DESC, cl.label ASC LIMIT 8`)
    .map(row => ({ label: row.label, count: row.record_count, href: `/chassis/${row.reactenz_chassis_id}` }));
  const annotations = getAnnotationReleaseSummary();
  const annotation_rows = annotations ? [
    { key: "coding_dna", label: "Coding DNA", count: Number(annotations.counts.coding_sequences), enzymes: Number(annotations.dna_enzymes) },
    ...Object.entries(annotations.protein_properties as Record<string, number>).map(([key,count]) => ({ key, label: annotationLabels[key], count, enzymes: annotations.property_enzymes?.[key] as number | undefined })),
    ...Object.entries(annotations.traits as Record<string, number>).map(([key,count]) => ({ key, label: annotationLabels[key], count, enzymes: annotations.trait_enzymes?.[key] as number | undefined })),
  ] : [];
  const kinds: AnalysisKind[] = ["sequence_clusters", "model_ready", "advanced_selection", "candidate_diversity"];
  const analysis_scope = Object.fromEntries(kinds.map(kind => [kind, analysisProvenance(kind)]));
  const supplemental = { ...legacy.supplemental };
  for (const kind of kinds) {
    const source = readAnalysisSummary(kind);
    supplemental[kind] = {
      counts: source.counts, tables: source.tables, cluster_summary: source.cluster_summary,
      input_audit: { enzyme_records_with_sequence: source.input_audit?.enzyme_records_with_sequence },
      generated_at: source.generated_at_utc ?? source.generated_at ?? null,
    };
  }
  return {
    schema_version: "statistics-display-5",
    release: { ...legacy.release, base_release_version: legacy.release.version, base_release_date: legacy.release.date,
      version: version ?? legacy.release.version, date: version ? revision?.date ?? legacy.release.updated_date : legacy.release.date,
      public_release_version: version ?? null,
      snapshot_id: revision?.revision ?? legacy.release.snapshot_id, updated_date: revision?.date ?? legacy.release.updated_date },
    published_metrics: {
      kinetic_source_annotations: { count: overall.kinetic_source_annotations, field: "overall.kinetic_source_annotations",
        definition: "Reported kinetic source annotations. Cite this count for kinetic annotation coverage." },
    },
    metric_definitions: {
      "overall.kinetic_source_annotations": "Number of reported source entries, including entries grouped under the same kinetic parameter record.",
      "overall.kinetics": "Number of parameter records after grouping repeated source annotations. Retained for compatibility.",
    },
    provenance: { data_revision: revision?.revision ?? null, data_date: revision?.date ?? null, legacy_summary_generated_at: legacy.provenance?.generated_at_utc ?? null,
      scope: "Current database counts and retained analytical snapshots are separate. Page, JSON and SVG share this summary." },
    overall,
    reaction_enzyme_associations: { records: overall.reaction_enzyme_pairs, ...associationCoverage },
    host_models: getHostRegistryPreview()?.length ?? 0,
    reaction: { direction: directions, ec_class: ecClasses, structure: [coverage("SMILES complete", overall.structure_complete_reactions, overall.reactions), coverage("Partial / unresolved", overall.reactions-overall.structure_complete_reactions, overall.reactions)], linked_enzyme_record_distribution: getReactionEnzymeDistribution() },
    enzyme: { coverage: [coverage("Sequence", overall.enzymes_with_sequence, overall.enzymes), coverage("UniProt", overall.uniprot_mapped_enzymes, overall.enzymes), coverage("PDB", overall.pdb_mapped_enzymes, overall.enzymes), coverage("AlphaFold", overall.alphafold_mapped_enzymes, overall.enzymes)], top_organisms: organisms, top_organisms_scope: "Distinct enzyme records in the source-organism browse union, including enzyme-level and reaction-provenance source assignments. Same scope as the source-organism list and organismId enzyme filter; categories may overlap." },
    compound: { coverage: [coverage("SMILES", overall.compounds_with_smiles, overall.compounds), coverage("SVG image", overall.compound_images, overall.compounds)] },
    chassis: { top_labels: chassis, scope: "Association records carrying each exact chassis annotation, not distinct enzymes or host models. Categories may overlap." },
    kinetics: getKineticsOverview(),
    enzyme_annotations: annotations, annotation_rows, analysis_scope, supplemental,
    displayed_sections: ["record_scale", "reaction_enzyme_associations", "coverage", "enzyme_annotations", "kinetic_source_annotations", "reaction_composition", "linked_enzymes", "historical_analyses", "leading_categories"],
  };
}
export type CurrentStatisticsSummary = ReturnType<typeof getStatisticsSummary>;
