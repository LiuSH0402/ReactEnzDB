import { getKineticsOverview } from "@/lib/kineticsSankey";
import { coverageRows } from "@/lib/kineticsOverviewModel";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const cell=(value:unknown)=>{let s=String(value??"");if(/^[=+\-@]/.test(s))s=`'${s}`;return /[\t\r\n"]/.test(s)?`"${s.replaceAll('"','""')}"`:s;};
export function GET() {
  const data=getKineticsOverview();
  const rows=[["chart","category","label","count","total","percent","count_unit"],...data.source_annotation_types.map(row=>["source_annotation_composition",row.id,row.label,row.records,data.source_annotations,data.source_annotations?100*row.records/data.source_annotations:0,"source_annotations"]),...coverageRows(data).map(row=>["enzyme_coverage",row.id,row.label,row.records,data.coverage.total,data.coverage.total?100*row.records/data.coverage.total:0,data.coverage.unit])];
  return new Response(`\uFEFF${rows.map(row=>row.map(cell).join("\t")).join("\n")}\n`,{headers:{"Content-Type":"text/tab-separated-values; charset=utf-8","Content-Disposition":"attachment; filename=reactenzdb_kinetic_overview.tsv","Cache-Control":"no-store","X-Kinetic-Source-Annotations":String(data.source_annotations)}});
}
