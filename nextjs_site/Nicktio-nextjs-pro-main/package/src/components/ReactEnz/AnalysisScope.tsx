import { analysisProvenance, type AnalysisKind } from "@/lib/analysisProvenance";

export default function AnalysisScope({ kind, inverted = false }: { kind: AnalysisKind; inverted?: boolean }) {
  const scope = analysisProvenance(kind);
  return <p className={`mt-3 text-sm leading-7 ${inverted ? "text-slate-300" : "text-muted"}`} data-analysis-scope={kind}>
    Historical analysis snapshot{scope.sequence_bearing_input_enzymes != null ? `: ${Number(scope.sequence_bearing_input_enzymes).toLocaleString()} sequence-bearing enzyme records` : ""}.
    {scope.input_audit_generated_at ? ` Input audited ${String(scope.input_audit_generated_at).slice(0, 10)}; existing cluster memberships were retained.` : ""}
    {scope.recorded_summary_generated_at ? ` Recorded summary generated ${String(scope.recorded_summary_generated_at).slice(0, 10)}.` : " Summary date is unavailable."}
    {scope.evidence_refreshed_at ? ` Evidence refreshed ${String(scope.evidence_refreshed_at).slice(0, 10)}.` : ""}
    {scope.population ? ` Snapshot contains ${scope.population.enzyme_records.toLocaleString()} enzyme records in ${scope.population.candidate_pairs.toLocaleString()} reaction–enzyme pairs across ${scope.population.reaction_count.toLocaleString()} reactions.` : ""}
    {scope.public_scope_revision ? ` Public scope: ${scope.public_scope_revision}.` : ""}
    {" Later core additions are not automatically included. Sequence similarity does not establish catalytic activity."}
  </p>;
}
