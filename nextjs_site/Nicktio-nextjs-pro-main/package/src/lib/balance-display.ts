export type BalanceCategory = "balanced" | "difference" | "not_assessable";

export function balanceCategory(value: string | null | undefined): BalanceCategory {
  if (value === "balanced") return "balanced";
  if (value === "unbalanced" || value === "hydrogen_only_imbalance" || value === "difference") return "difference";
  return "not_assessable";
}

export function balanceLabel(value: string | null | undefined): string {
  if (value === "not_balanced") return "not confirmed balanced (legacy filter)";
  if (value === "hydrogen_only_imbalance") return "difference detected (hydrogen only)";
  if (value === "unknown_missing_structure") return "not assessable: missing structures";
  if (value?.includes("variable_scope")) return "not assessable: generic participants";
  if (value?.includes("participant_scope") || value?.includes("equation_scope")) return "not assessable: participant scope";
  const category = balanceCategory(value);
  return category === "balanced" ? "balanced" : category === "difference" ? "difference detected" : "not assessable";
}

export function balanceTone(value: string | null | undefined): "green" | "amber" | "slate" {
  const category = balanceCategory(value);
  return category === "balanced" ? "green" : category === "difference" ? "amber" : "slate";
}

/** The legacy union filter remains available for existing links; new filters separate unknowns. */
export function balanceFilterClause(dimension: "mass" | "charge", filter: string): { sql: string; params: string[] } | null {
  const column = dimension === "mass" ? "mass_balance_status" : "charge_balance_status";
  const exists = (predicate: string) => `EXISTS (SELECT 1 FROM balance_results b WHERE b.reaction_id=i.reaction_id AND b.balance_context='full_explicit' AND ${predicate})`;
  const differences = dimension === "mass" ? "'unbalanced','hydrogen_only_imbalance'" : "'unbalanced'";
  if (filter === "not_balanced") return { sql: `NOT ${exists(`b.${column}='balanced'`)}`, params: [] };
  if (filter === "difference") return { sql: exists(`b.${column} IN (${differences})`), params: [] };
  if (filter === "not_assessable") return { sql: `NOT ${exists(`b.${column} IN ('balanced',${differences})`)}`, params: [] };
  const statuses = ["balanced", "unbalanced", "unknown_missing_structure", "not_computable_unresolved_participant_scope", "not_computable_variable_scope", "not_computable_unresolved_equation_scope"];
  if (dimension === "mass") statuses.push("hydrogen_only_imbalance");
  return statuses.includes(filter) ? { sql: exists(`b.${column}=?`), params: [filter] } : null;
}

export function balanceReason(value: string | null | undefined): string | null {
  if (value === "balanced") return null;
  if (value === "hydrogen_only_imbalance") return "The represented equation has a hydrogen-only element difference.";
  if (value === "unbalanced") return "The represented participants and coefficients have a nonzero balance difference; this does not by itself establish the cause.";
  if (value?.includes("variable_scope") || value === "unknown_missing_structure") return "Generic or missing participant structures prevent a complete balance result.";
  if (value?.includes("equation_scope") || value?.includes("participant_scope")) return "The complete correspondence between stored participants and the source equation has not been established; balance is not assessable.";
  return "A complete balance result has not been established for the available representation.";
}

/** Reject misspelled filters before they can silently broaden a query. */
export function standardizationFilterError(filters: { massBalance?: string; chargeBalance?: string; stereoStatus?: string; structureStatus?: string }): string | null {
  for (const [dimension, value] of [["mass", filters.massBalance], ["charge", filters.chargeBalance]] as const) {
    if (value && value !== "all" && !balanceFilterClause(dimension, value)) return `Unsupported ${dimension} balance filter ${JSON.stringify(value)}. Choose balanced, difference or not_assessable.`;
  }
  const sets = { stereoStatus: ["complete_or_not_applicable", "incomplete_unspecified", "unknown_missing_structure"], structureStatus: ["complete", "partial_generic_structure", "partial_missing_structure", "missing"] };
  for (const key of ["stereoStatus", "structureStatus"] as const) {
    const value = filters[key];
    if (value && value !== "all" && !sets[key].includes(value)) return `Unsupported ${key} filter ${JSON.stringify(value)}. Reset the filter and choose a listed option.`;
  }
  return null;
}
