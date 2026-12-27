import { getLocalMappingsForReaction } from "@/lib/hostMappingLocalPreview";
import { getPathwayCoefficientEvidence } from "@/lib/pathwayCoefficientLocalPreview";
import { EXPRESSION_EVIDENCE_DB, expressionEvidenceAvailable } from "@/lib/expressionEvidence";
import { querySqliteParams } from "@/lib/sqlite";
import { eligibleToolExpressionRecord, summarizeToolModels, type ToolExpressionRecord, type ToolHostContext } from "./toolHostContextPolicy";

export function getToolHostContext(reaction: { reaction_id: string; reaction_direction: string | null }, orientation: "as_written" | "reversed", enzymes: Array<{ biopart_id: string; reactenz_enzyme_id: string }>): ToolHostContext {
  let models = summarizeToolModels(null, orientation, reaction.reaction_direction, false);
  let expression: ToolHostContext["expression"] = { available: false, records: [] };
  try {
    models = summarizeToolModels(getLocalMappingsForReaction(reaction.reaction_id), orientation, reaction.reaction_direction,
      getPathwayCoefficientEvidence(reaction.reaction_id).status === "SOURCE_NAME_CONFIRMED");
  } catch (error) { console.error("Tool host-model context unavailable", error instanceof Error ? error.message : error); }
  try {
    if (expressionEvidenceAvailable()) {
      const rows = enzymes.length ? querySqliteParams<ToolExpressionRecord>(EXPRESSION_EVIDENCE_DB, `
        WITH linked AS (
          SELECT DISTINCT c.candidate_id,json_extract(e.value,'$.reactenz_enzyme_id') reactenz_enzyme_id,
            c.host_name,c.strain_or_cell_line,c.pmid,c.activity,c.enzyme_identity_status,l.link_method,c.curation_status,c.confidence
          FROM expression_evidence_candidate_enzyme_links l
          JOIN expression_evidence_candidates c USING(candidate_id)
          JOIN json_each(?) e ON json_extract(e.value,'$.biopart_id')=l.biopart_id
            AND (l.reactenz_enzyme_id IS NULL OR l.reactenz_enzyme_id=json_extract(e.value,'$.reactenz_enzyme_id'))
          WHERE c.enzyme_identity_status IN ('fulltext_exact_gene_name','fulltext_enzyme_name_phrase')
            AND l.link_method IN ('fulltext_exact_gene_name','fulltext_enzyme_name_phrase')
            AND c.evidence_type_candidate LIKE 'E_%' AND c.evidence_type_candidate NOT LIKE 'E4_%'
        ), ranked AS (
          SELECT *,ROW_NUMBER() OVER(PARTITION BY reactenz_enzyme_id ORDER BY confidence DESC,candidate_id) record_rank FROM linked
        ) SELECT candidate_id,reactenz_enzyme_id,host_name,strain_or_cell_line,pmid,activity,
            enzyme_identity_status,link_method,curation_status,record_rank
          FROM ranked WHERE record_rank<=3 ORDER BY reactenz_enzyme_id,record_rank
      `, [JSON.stringify(enzymes)]) : [];
      expression = { available: true, records: rows.filter(eligibleToolExpressionRecord) };
    }
  } catch (error) { console.error("Tool expression context unavailable", error instanceof Error ? error.message : error); }
  return { models, expression };
}
