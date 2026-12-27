import { evaluateDirection, type DirectionCheck } from "./pathwayLocalCalculations";

export type ToolModelRow = {
  host_id: string; scientific_name: string; strain: string; release_id: string;
  model_name: string; mapping_status: string; direction_relation: string;
};
export type ToolModelAssociation = ToolModelRow & { direction_status: DirectionCheck };
export type ToolExpressionRecord = {
  candidate_id: string; reactenz_enzyme_id: string; host_name: string;
  strain_or_cell_line: string | null; pmid: string; activity: string;
  enzyme_identity_status: string; link_method: string; curation_status: string;
};
export type ToolHostContext = {
  models: { available: boolean; checked: number; unresolved: number; context_only: number; not_mapped: number; associations: ToolModelAssociation[] };
  expression: { available: boolean; records: ToolExpressionRecord[] };
};

export function summarizeToolModels(rows: ToolModelRow[] | null, orientation: "as_written" | "reversed", coreDirection: string | null, coefficientsReconciled: boolean): ToolHostContext["models"] {
  const all = rows ?? [];
  const associations = all.filter((row) => row.mapping_status === "EXACT_NATIVE" || row.mapping_status === "DIRECTIONAL_NATIVE")
    .map((row) => ({ ...row, direction_status: evaluateDirection(orientation === "reversed" ? "reverse" : "forward", coreDirection, row.mapping_status, row.direction_relation, coefficientsReconciled).status }));
  const priority = (status: DirectionCheck) => status === "SUPPORTED_IN_MODEL_RECORD" ? 0 : status === "CONFLICTS_WITH_MODEL_RECORD" ? 2 : 1;
  associations.sort((a, b) => priority(a.direction_status) - priority(b.direction_status) || a.scientific_name.localeCompare(b.scientific_name) || a.strain.localeCompare(b.strain));
  return { available: rows !== null, checked: all.length,
    unresolved: all.filter((row) => row.mapping_status === "UNRESOLVED").length,
    context_only: all.filter((row) => row.mapping_status === "CONTEXT_ONLY").length,
    not_mapped: all.filter((row) => row.mapping_status === "NOT_MAPPED").length, associations };
}

// Gene/name-linked extraction is a literature lead, never protein-verified expression.
// Paper co-occurrence and legacy chassis tags do not qualify as expression records.
export function eligibleToolExpressionRecord(row: ToolExpressionRecord): boolean {
  return /^(fulltext_exact_gene_name|fulltext_enzyme_name_phrase)$/.test(row.enzyme_identity_status)
    && /^(fulltext_exact_gene_name|fulltext_enzyme_name_phrase)$/.test(row.link_method);
}
