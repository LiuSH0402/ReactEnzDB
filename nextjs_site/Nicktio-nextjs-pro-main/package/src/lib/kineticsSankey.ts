import path from "node:path";
import { querySqliteStable, querySqliteParams } from "./sqlite";
import { kineticTypes, type KineticsSankey } from "./kineticsSankeyModel";
import type { KineticsOverview } from "./kineticsOverviewModel";
const db = path.resolve(process.env.REACTENZDB_KINETIC_STATISTICS_DB ?? path.resolve(process.cwd(), "../../../web_release/reactenzdb_web.db"));
const quote = (value: string) => `'${value.replaceAll("'", "''")}'`;
const organism = (alias: string) => `CASE WHEN lower(trim(COALESCE(${alias}.organism,''))) IN ('','-','--','n/a','na','unknown','not reported','not available') THEN NULL ELSE trim(${alias}.organism) END`;
export function getKineticsOverview():KineticsOverview {
  const rows=querySqliteStable<{parameter_type:string;records:number;enzymes:number}>(db,"SELECT parameter_type,COUNT(*) records,COUNT(DISTINCT biopart_id) enzymes FROM web_kinetics GROUP BY parameter_type");
  const all=querySqliteStable<{records:number;enzymes:number}>(db,"SELECT COUNT(*) records,COUNT(DISTINCT biopart_id) enzymes FROM web_kinetics")[0];
  const totalEnzymes=querySqliteStable<{n:number}>(db,"SELECT COUNT(DISTINCT biopart_id) n FROM web_enzymes")[0].n;
  const orphan=querySqliteStable<{n:number}>(db,"SELECT COUNT(*) n FROM web_kinetics k WHERE NOT EXISTS(SELECT 1 FROM web_enzymes e WHERE e.biopart_id=k.biopart_id)")[0].n;
  const types=kineticTypes.map(type=>({...type,records:rows.find(r=>r.parameter_type===type.id)?.records??0,enzymes:rows.find(r=>r.parameter_type===type.id)?.enzymes??0}));
  if(orphan || all.enzymes>totalEnzymes || types.reduce((n,r)=>n+r.records,0)!==all.records)throw new Error("Kinetic overview counts do not reconcile with published enzyme records.");
  const annotationRows = querySqliteStable<{ parameter_type: string; records: number }>(db,
    "SELECT parameter_type, COUNT(*) AS records FROM web_kinetic_source_annotations GROUP BY parameter_type");
  const sourceAnnotations = annotationRows.reduce((sum, row) => sum + row.records, 0);
  const annotationTypes = kineticTypes.map(type => ({
    ...type, records: annotationRows.find(row => row.parameter_type === type.id)?.records ?? 0,
  }));
  if (annotationTypes.reduce((sum, row) => sum + row.records, 0) !== sourceAnnotations) {
    throw new Error("Unclassified parameter type in kinetic source annotations.");
  }
  return {unit:"parameter_records",total:all.records,enzymes:all.enzymes,source_annotations:sourceAnnotations,source_annotation_types:annotationTypes,types,
    coverage:{unit:"enzyme_records",total:totalEnzymes,with_kinetics:all.enzymes,without_kinetics:totalEnzymes-all.enzymes,percent:totalEnzymes?100*all.enzymes/totalEnzymes:0},
    counting_scope:"The public composition chart counts each kinetic source annotation once in source_annotation_types. The types field counts published parameter records. Enzyme coverage counts distinct enzyme records with at least one published parameter, against all enzyme records. An enzyme can carry multiple parameter types; type-level enzyme counts overlap. Without a published parameter does not mean no kinetic measurements exist elsewhere. Parameter records are not independent experiment counts."};
}
export function kineticFilterError(type?: string, source?: string): string | null {
  if (type && type !== "any" && !kineticTypes.some(row => row.id === type)) return "Choose a kinetic parameter type: km, kcat, kcat_km, or any.";
  if (source && source !== "other" && source !== "unspecified" && (!source.startsWith("organism:") || !source.slice(9).trim())) return "Choose a recorded kinetic source organism, other recorded sources, or source name not recorded.";
  return null;
}
function topSources(): string[] {
  return querySqliteStable<{ label: string }>(db, `SELECT ${organism("e")} label, COUNT(*) n FROM web_kinetics k JOIN web_enzymes e ON e.biopart_id=k.biopart_id WHERE ${organism("e")} IS NOT NULL GROUP BY label ORDER BY n DESC,label ASC LIMIT 20`).map(row => row.label);
}
function sourcePredicate(source: string | undefined, alias: string, top = topSources()): string {
  if (!source) return "1=1";
  if (source === "unspecified") return `${organism(alias)} IS NULL`;
  if (source === "other") return `${organism(alias)} IS NOT NULL${top.length ? ` AND ${organism(alias)} NOT IN (${top.map(quote).join(",")})` : ""}`;
  return `${organism(alias)}=${quote(source.slice(9))}`;
}
export function kineticEnzymeFilterSql(type?: string, source?: string): string | null {
  const error = kineticFilterError(type, source); if (error) throw new Error(error);
  if (!type && !source) return null;
  const parameter = type && type !== "any" ? `AND k.parameter_type=${quote(type)}` : "";
  return `EXISTS(SELECT 1 FROM web_kinetics k WHERE k.biopart_id=we.biopart_id ${parameter} AND ${sourcePredicate(source, "we")})`;
}
export function getKineticSelectionCounts(type?: string, source?: string) {
  const error = kineticFilterError(type, source); if (error) throw new Error(error);
  const parameter = type && type !== "any" ? "AND k.parameter_type=?" : "";
  return querySqliteParams<{ records: number; enzymes: number }>(db, `SELECT COUNT(*) records,COUNT(DISTINCT k.biopart_id) enzymes FROM web_kinetics k JOIN web_enzymes e ON e.biopart_id=k.biopart_id WHERE ${sourcePredicate(source,"e")} ${parameter}`, parameter ? [type!] : [])[0] ?? { records: 0, enzymes: 0 };
}
export function getKineticsSankey(): KineticsSankey {
  const top = topSources();
  const group = `CASE WHEN ${organism("e")} IS NULL THEN 'unspecified' ${top.map(label => `WHEN ${organism("e")}=${quote(label)} THEN ${quote(`organism:${label}`)}`).join(" ")} ELSE 'other' END`;
  const rows = querySqliteStable<{ kind: string; parameter: string; source: string; records: number; enzymes: number }>(db, `
    WITH grouped AS (SELECT k.kinetic_id,k.parameter_type,k.biopart_id,${group} source FROM web_kinetics k JOIN web_enzymes e ON e.biopart_id=k.biopart_id)
    SELECT 'all' kind,'' parameter,'' source,COUNT(*) records,COUNT(DISTINCT biopart_id) enzymes FROM grouped
    UNION ALL SELECT 'type',parameter_type,'',COUNT(*),COUNT(DISTINCT biopart_id) FROM grouped GROUP BY parameter_type
    UNION ALL SELECT 'source','',source,COUNT(*),COUNT(DISTINCT biopart_id) FROM grouped GROUP BY source
    UNION ALL SELECT 'flow',parameter_type,source,COUNT(*),COUNT(DISTINCT biopart_id) FROM grouped GROUP BY parameter_type,source`);
  const all = rows.find(row => row.kind === "all")!;
  const types = kineticTypes.map(type => ({ ...type, records: rows.find(row => row.kind === "type" && row.parameter === type.id)?.records ?? 0, enzymes: rows.find(row => row.kind === "type" && row.parameter === type.id)?.enzymes ?? 0 }));
  if (types.reduce((sum,row)=>sum+row.records,0) !== all.records) throw new Error("Unclassified kinetic parameter type: update the statistics grouping before publishing.");
  const sources = [...top.map(label=>({ id:`organism:${label}`, label })), { id:"other",label:"Other recorded sources" }, { id:"unspecified",label:"Source name not recorded" }].map(source=>({ ...source, records: rows.find(row=>row.kind==="source"&&row.source===source.id)?.records??0, enzymes: rows.find(row=>row.kind==="source"&&row.source===source.id)?.enzymes??0 })).filter(row=>row.records>0);
  const flows = rows.filter(row=>row.kind==="flow").map(row=>({type:row.parameter,source:row.source,records:row.records,enzymes:row.enzymes}));
  if (sources.reduce((sum,row)=>sum+row.records,0)!==all.records || flows.reduce((sum,row)=>sum+row.records,0)!==all.records) throw new Error("Kinetic source grouping does not conserve the record count.");
  const annotations = querySqliteStable<{ n:number }>(db,"SELECT COUNT(*) n FROM web_kinetic_source_annotations")[0]?.n??0;
  return { unit:"parameter_records", total:all.records, enzymes:all.enzymes,source_annotations:annotations, types,sources,flows,
    counting_scope:"Each published parameter record is counted once, using its linked enzyme record and that record's recorded organism. Top 20 recorded organism labels by parameter count are shown individually. Other recorded source labels and records without a source name are separate groups; an absent name does not imply an absent taxonomy identifier. These are parameter records, not distinct enzymes or independent experiments. Enzyme counts overlap between parameter types." };
}
