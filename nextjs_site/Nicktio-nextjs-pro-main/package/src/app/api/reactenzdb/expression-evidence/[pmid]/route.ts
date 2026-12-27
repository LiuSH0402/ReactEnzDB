import { apiError, apiJson } from "@/lib/reactenzdb-api";
import { getExpressionArticle } from "@/lib/expressionEvidence";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_: Request, context: { params: Promise<{ pmid: string }> }) {
  const { pmid } = await context.params;
  const bundle = getExpressionArticle(decodeURIComponent(pmid));
  if (!bundle) return apiError("Expression-evidence article not found.", 404);
  const safeBundle = {
    ...bundle,
    counting: {
      distinct_candidate_records: new Set(bundle.candidates.map(row => row.candidate_id)).size,
      reaction_enzyme_association_rows: bundle.links.length,
      distinct_linked_reactions: new Set(bundle.links.filter(row => row.reaction_id).map(row => row.reaction_id)).size,
      independent_experiment_count: null,
    },
    spans: bundle.spans.map(({ evidence_text, ...span }) => ({
      ...span,
      evidence_text_excerpt: evidence_text.replace(/\s+/g, " ").trim().slice(0, 520),
      excerpt_truncated: evidence_text.length > 520,
    })),
  };
  return apiJson(safeBundle, {
    endpoint: "/api/reactenzdb/expression-evidence/{pmid}",
    counting_boundary: "Candidate records, source articles and reaction association rows are separate counts; none is an independent experiment count. Automatic extraction and source-field checks do not establish complete human review.",
    evidence_boundary: "Source excerpts are shortened for traceability. Consult the publication for complete context; Construct and pair reviews describe their recorded scope; sequence identity is not independently verified.",
  });
}
