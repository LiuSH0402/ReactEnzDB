import type { EnzymeCandidateRow } from "./reactenzdb";
import type { ReactionEnzymeEvidenceSummary } from "./evidence-release";

export type PairRankingEvidence = {
  biopart_id: string;
  verified_exact_positive_count: number;
  exact_positive_count: number;
  same_reaction_positive_count: number;
  negative_count: number;
  discrepancy_count: number;
};

export type CandidatePriority = { tier: number; label: string; flags: string[] };
export type ComparableEnzymeCandidate = EnzymeCandidateRow & {
  reaction_evidence?: ReactionEnzymeEvidenceSummary | null;
  reaction_evidence_url?: string;
  literature_record_count?: number;
  priority?: CandidatePriority;
};

type LiteratureSupport = { support_level: string; paper_sequence_identical: boolean };

export function candidatePriority(evidence?: PairRankingEvidence, literature: LiteratureSupport[] = [], kineticCount = 0): CandidatePriority {
  const flags: string[] = [];
  if (evidence?.negative_count) flags.push("Inactive / negative assay reported");
  if (evidence?.discrepancy_count) flags.push("Literature discrepancy — review required");
  if (flags.length) return { tier: 7, label: "Evidence requires review", flags };
  if (evidence?.verified_exact_positive_count) return { tier: 0, label: "Literature-verified exact-reaction assay", flags };
  if (evidence?.exact_positive_count) return { tier: 1, label: "Exact-reaction source assay", flags };
  const notes = literature.filter((row) => row.paper_sequence_identical);
  if (notes.some((row) => row.support_level === "target_substrate_activity_with_reported_product_analysis")) {
    return { tier: 2, label: "Target-substrate assay; product analysis reported", flags };
  }
  if (notes.some((row) => row.support_level === "target_substrate_activity_product_identity_not_independently_confirmed")) {
    return { tier: 3, label: "Target-substrate assay; product identity unconfirmed", flags };
  }
  if (evidence?.same_reaction_positive_count) return { tier: 4, label: "Same-reaction source assay; structures incomplete", flags };
  if (kineticCount > 0) return { tier: 5, label: "Reaction-linked kinetics available", flags };
  return { tier: 6, label: "Annotation completeness only", flags };
}

export function compareReactionCandidates(a: ComparableEnzymeCandidate, b: ComparableEnzymeCandidate): number {
  return (a.priority?.tier ?? 6) - (b.priority?.tier ?? 6)
    || b.kinetic_count - a.kinetic_count
    || b.evidence_score - a.evidence_score
    || a.reactenz_enzyme_id.localeCompare(b.reactenz_enzyme_id);
}
