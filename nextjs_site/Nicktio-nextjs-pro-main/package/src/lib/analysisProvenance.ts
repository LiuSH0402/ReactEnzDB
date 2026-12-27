import fs from "node:fs";
import path from "node:path";
import { querySqliteStable } from "./sqlite";

const files = {
  sequence_clusters: "enzyme_sequence_clusters.summary.json",
  model_ready: "model_ready_dataset.summary.json",
  advanced_selection: "advanced_candidate_selection.summary.json",
  candidate_diversity: "candidate_diversity_analysis.summary.json",
} as const;
export type AnalysisKind = keyof typeof files;
export function readAnalysisSummary(kind: AnalysisKind): Record<string, any> {
  const filename = path.resolve(process.cwd(), "../../../web_release", files[kind]);
  return fs.existsSync(filename) ? JSON.parse(fs.readFileSync(filename, "utf8")) : {};
}
export function analysisProvenance(kind: AnalysisKind) {
  const data = readAnalysisSummary(kind);
  const population = kind === "advanced_selection" && fs.existsSync(path.resolve(process.cwd(), "../../../web_release/advanced_candidate_selection.sqlite"))
    ? querySqliteStable<{ enzyme_records: number; reaction_count: number; candidate_pairs: number }>(path.resolve(process.cwd(), "../../../web_release/advanced_candidate_selection.sqlite"),
      "SELECT COUNT(DISTINCT biopart_id) AS enzyme_records, COUNT(DISTINCT reaction_id) AS reaction_count, COUNT(*) AS candidate_pairs FROM reaction_candidate_selection")[0] : null;
  return {
    population,
    summary_file: files[kind],
    release: data.release ?? null,
    recorded_summary_generated_at: data.generated_at_utc ?? data.generated_at ?? null,
    input_audit_generated_at: data.input_audit?.generated_at_utc ?? null,
    sequence_bearing_input_enzymes: data.input_audit?.enzyme_records_with_sequence ?? null,
    evidence_refreshed_at: data.final_evidence_refresh?.generated_at_utc ?? null,
    public_scope_revision: data.public_scope_revision ?? null,
    database_sha256: data.current_database?.sha256 ?? null,
    scope: "Retained analytical snapshot. Later core additions are not automatically included. Recorded summary dates do not imply reclustering.",
  };
}
