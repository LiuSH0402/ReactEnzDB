import { apiRecordValues } from "@/lib/apiRecordValues";
import { getCompleteEvidenceBundle, type EvidenceBundle, type EvidenceQueryOptions, type EvidenceTarget } from "@/lib/evidence-release";
import { evidenceRecordRole } from "@/lib/detailListParams";

const assertionFields = "assertion_id source_db source_record_id source_ec_number reaction_id reactenz_reaction_id primary_biopart_id primary_reactenz_enzyme_id enzyme_form_id wild_type_status mutation_text form_accession evidence_class evidence_rank display_evidence_label outcome_class is_experimental enzyme_identity_status reaction_identity_status substrate_identity_status product_identity_status mapping_score curation_status pmid_count has_quantitative_measurement has_assay_conditions source_url rule_id duplicate_group_id is_canonical duplicate_group_member_count created_at".split(" ");
const measurementFields = "measurement_id assertion_id parameter_type_raw parameter_type_canonical raw_value_text raw_value_numeric raw_unit source_normalized_value source_normalized_unit source_normalization_status release_normalized_value release_normalized_unit release_normalization_status subject_name".split(" ");
const citationFields = "assertion_id pmid doi title journal year source_url full_text_status verification_status".split(" ");
const conditionFields = "condition_id assertion_id ph temperature_c buffer_text cofactor_text condition_text extraction_method".split(" ");

function fields(record: object, keys: string[]): Record<string, unknown> {
  const input = record as Record<string, unknown>;
  return Object.fromEntries(keys.map(key => [key, input[key] ?? null]));
}

export function evidenceExportRows(bundle: EvidenceBundle): Record<string, unknown>[] {
  return bundle.assertions.map(row => ({
    ...fields(row, assertionFields),
    source_record_role: evidenceRecordRole(row),
    measurements_json: JSON.stringify(bundle.measurements.filter(x => x.assertion_id === row.assertion_id).map(x => fields(x, measurementFields))),
    citations_json: JSON.stringify(bundle.citations.filter(x => x.assertion_id === row.assertion_id).map(x => fields(x, citationFields))),
    assay_conditions_json: JSON.stringify(bundle.assay_conditions.filter(x => x.assertion_id === row.assertion_id).map(x => fields(x, conditionFields))),
  }));
}

function cell(value: unknown): string {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return /[\t\r\n"]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export async function evidenceDownloadResponse(target: EvidenceTarget, id: string, options: EvidenceQueryOptions): Promise<Response> {
  const bundle = getCompleteEvidenceBundle(target, id, options);
  const rows = await apiRecordValues(evidenceExportRows(bundle));
  const columns = [...assertionFields, "source_record_role", "measurements_json", "citations_json", "assay_conditions_json"];
  const text = [columns.map(cell).join("\t"), ...rows.map(row => columns.map(key => cell(row[key])).join("\t"))].join("\n");
  return new Response(`\uFEFF${text}\n`, { headers: {
    "Content-Type": "text/tab-separated-values; charset=utf-8",
    "Content-Disposition": `attachment; filename="reactenzdb_${id}_evidence.tsv"`,
    "Cache-Control": "no-store",
    "X-Source-Records": String(bundle.counting.source_records),
    "X-Source-Groups": String(bundle.counting.grouped_records),
    "X-Evidence-Scope": bundle.assertion_scope,
    "X-Evidence-Revision": bundle.release.metadata.release_version ?? "unavailable",
  } });
}
