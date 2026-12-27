import fs from "node:fs";
import path from "node:path";
import { querySqliteParams } from "@/lib/sqlite";

const DATABASE = path.resolve(process.cwd(), "../../../web_release/enzyme_annotations.sqlite");
export const annotationLabels: Record<string, string> = {
  coding_dna: "Coding DNA", molecular_weight: "Molecular weight", subunit_structure: "Subunit structure",
  subcellular_localization: "Subcellular localization", temperature_stability: "Temperature stability", ph_stability: "pH stability",
  expression_vector: "Expression vector", expression_tag: "Expression tag context", expression_solubility: "Expression solubility", protein_yield: "Protein yield",
};
export type AnnotationSource = { source_db: string; source_record_id: string; source_url: string; locator?: string | null };
export type AnnotationRow = {
  annotation_id: string; kind: string; label: string; value_text: string; unit: string | null;
  pmids: string[]; qualifiers: string[]; evidence_grade: string; record: Record<string, unknown>;
  construct: Record<string, unknown> | null; sources: AnnotationSource[];
};
export type AnnotationPage = {
  available: boolean; revision: string | null; total: number; by_kind: Record<string, number>;
  kind: string; offset: number; limit: number; filtered_total: number; returned: number; has_more: boolean; records: AnnotationRow[];
};
function query<T>(sql: string, params: Array<string | number | null> = []): T[] {
  return querySqliteParams<T>(DATABASE, sql, params);
}
export function getAnnotationReleaseSummary(): Record<string, any> | null {
  if (!fs.existsSync(DATABASE)) return null;
  const row = query<{ value: string }>("SELECT value FROM release_metadata WHERE key='summary'")[0];
  return row ? JSON.parse(row.value) : null;
}
function array(value: unknown): string[] {
  try { const result = JSON.parse(String(value ?? "[]")); return Array.isArray(result) ? result.map(String) : []; }
  catch { return []; }
}
const indexSql = `SELECT coding_sequence_id AS annotation_id, 'coding_dna' AS kind FROM coding_sequences WHERE biopart_id=?
 UNION ALL SELECT property_id AS annotation_id, property_kind AS kind FROM protein_properties WHERE biopart_id=?
 UNION ALL SELECT observation_id AS annotation_id, trait_kind AS kind FROM expression_observations WHERE biopart_id=?`;
export function getEnzymeAnnotationSummary(biopartId: string) {
  const release = getAnnotationReleaseSummary();
  if (!release) return { available: false, revision: null as string | null, total: 0, by_kind: {} as Record<string, number> };
  const counts = query<{ kind: string; total: number }>(`SELECT kind, COUNT(*) AS total FROM (${indexSql}) GROUP BY kind`, [biopartId, biopartId, biopartId]);
  return { available: true, revision: String(release.revision), total: counts.reduce((n, row) => n + Number(row.total), 0), by_kind: Object.fromEntries(counts.map(row => [row.kind, Number(row.total)])) };
}
function annotationRow(id: string, kind: string): AnnotationRow {
  let record: Record<string, any>; let sources: AnnotationSource[]; let construct: Record<string, unknown> | null = null;
  let value: string; let pmids: string[] = []; let qualifiers: string[] = []; let grade: string;
  if (kind === "coding_dna") {
    record = query<Record<string, any>>("SELECT * FROM coding_sequences WHERE coding_sequence_id=?", [id])[0];
    sources = query<AnnotationSource>(`SELECT 'RDBSB' AS source_db, s.source_biopart_id AS source_record_id, s.source_url,
      c.source_nt_ids_json AS locator FROM coding_sequence_sources c JOIN annotation_source_records s USING(source_biopart_id) WHERE coding_sequence_id=? ORDER BY s.source_biopart_id`, [id]);
    value = `${record.dna_length.toLocaleString()} nt · complete translation matches the stored reference protein`;
    grade = "coding_sequence_translation_checked";
  } else if (["molecular_weight", "subunit_structure", "subcellular_localization"].includes(kind)) {
    record = query<Record<string, any>>("SELECT * FROM protein_properties WHERE property_id=?", [id])[0];
    sources = query<AnnotationSource>(`SELECT 'RDBSB' AS source_db, s.source_biopart_id AS source_record_id, s.source_url,
      p.source_field AS locator FROM property_sources p JOIN annotation_source_records s USING(source_biopart_id) WHERE property_id=? ORDER BY s.source_biopart_id`, [id]);
    value = record.value_text; pmids = array(record.pmids_json); qualifiers = array(record.qualifiers_json); grade = "source_database_annotation";
  } else {
    record = query<Record<string, any>>("SELECT * FROM expression_observations WHERE observation_id=?", [id])[0];
    sources = query<AnnotationSource>(`SELECT s.source_db, s.source_record_id, s.source_url, s.locator FROM expression_sources s
      JOIN expression_observation_sources l USING(source_id) WHERE observation_id=? ORDER BY s.source_id`, [id]);
    value = record.value_text; pmids = array(record.source_pmids_json); qualifiers = array(record.notes_json); grade = record.evidence_grade;
    if (record.construct_id) construct = query<Record<string, unknown>>("SELECT * FROM expression_constructs WHERE construct_id=?", [record.construct_id])[0] ?? null;
  }
  sources = Array.from(new Map(sources.map(source => [JSON.stringify(source), source])).values());
  return { annotation_id: id, kind, label: annotationLabels[kind] ?? kind, value_text: value, unit: record.unit ?? null, pmids, qualifiers, evidence_grade: grade, record, construct, sources };
}
export function getEnzymeAnnotationPage(biopartId: string, options: { kind?: string; offset?: number; limit?: number } = {}): AnnotationPage {
  const summary = getEnzymeAnnotationSummary(biopartId); const kind = options.kind || "all";
  if (kind !== "all" && !Object.hasOwn(annotationLabels, kind)) throw new Error("Unsupported annotation kind.");
  const offset = options.offset ?? 0; const limit = options.limit ?? 25;
  if (!Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(limit) || limit < 1 || limit > 1000) throw new Error("Use a nonnegative offset and a limit between 1 and 1000.");
  const filteredTotal = kind === "all" ? summary.total : (summary.by_kind[kind] ?? 0);
  const rows = summary.available ? query<{ annotation_id: string; kind: string }>(`SELECT * FROM (${indexSql}) ${kind === "all" ? "" : "WHERE kind=?"} ORDER BY kind, annotation_id LIMIT ? OFFSET ?`,
    [biopartId, biopartId, biopartId, ...(kind === "all" ? [] : [kind]), limit, offset]) : [];
  const records = rows.map(row => annotationRow(row.annotation_id, row.kind));
  return { ...summary, kind, offset, limit, filtered_total: filteredTotal, returned: records.length, has_more: offset + records.length < filteredTotal, records };
}
export function getAllEnzymeAnnotations(biopartId: string) {
  const summary = getEnzymeAnnotationSummary(biopartId);
  const records: AnnotationRow[] = [];
  for (let offset = 0; offset < summary.total; offset += 1000) records.push(...getEnzymeAnnotationPage(biopartId, { offset, limit: 1000 }).records);
  return { ...summary, records };
}
export function annotationFasta(biopartId: string) {
  if (!getAnnotationReleaseSummary()) return "";
  return query<{ reactenz_enzyme_id: string; coding_sequence_id: string; dna_sequence: string }>("SELECT reactenz_enzyme_id,coding_sequence_id,dna_sequence FROM coding_sequences WHERE biopart_id=? ORDER BY coding_sequence_id", [biopartId])
    .map(row => `>${row.reactenz_enzyme_id}|${row.coding_sequence_id}\n${row.dna_sequence.match(/.{1,80}/g)?.join("\n") ?? ""}\n`).join("");
}
