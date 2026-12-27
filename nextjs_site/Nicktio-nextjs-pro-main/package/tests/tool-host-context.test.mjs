import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import Module, { createRequire } from "node:module";
import test, { after } from "node:test";
import { DatabaseSync } from "node:sqlite";
const require = createRequire(import.meta.url);
const ts = require("typescript");
const site = path.resolve(import.meta.dirname, "..");
const original = Module._resolveFilename;
Module._resolveFilename = function(request, parent, ...args) {
  if (request.startsWith("@/")) request = path.join(site, "src", request.slice(2));
  return original.call(this, request, parent, ...args);
};
require.extensions[".ts"] = (module, file) => module._compile(ts.transpileModule(fs.readFileSync(file, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
}).outputText, file);
const fixture = path.join(os.tmpdir(), `reactenzdb-tool-host-${process.pid}-${Date.now()}.sqlite`);
const db = new DatabaseSync(fixture);
db.exec(`CREATE TABLE expression_evidence_candidates(candidate_id TEXT,host_name TEXT,strain_or_cell_line TEXT,pmid TEXT,activity TEXT,enzyme_identity_status TEXT,curation_status TEXT,confidence REAL,evidence_type_candidate TEXT);
CREATE TABLE expression_evidence_candidate_enzyme_links(candidate_id TEXT,biopart_id TEXT,reactenz_enzyme_id TEXT,link_method TEXT);`);
function add(id, protein="P1", eid="E00001", identity="fulltext_exact_gene_name", tier="E2_active_exact_enzyme", activity="active", score=1) {
  db.prepare("INSERT INTO expression_evidence_candidates VALUES (?,?,?,?,?,?,?,?,?)").run(id,"Escherichia coli","BL21(DE3)","123",activity,identity,"auto_extracted_pending_review",score,tier);
  db.prepare("INSERT INTO expression_evidence_candidate_enzyme_links VALUES (?,?,?,?)").run(id,protein,eid,identity);
}
add("same-paper-other-enzyme","P2","E00002");
add("inconsistent-public-id","P1","E99999");
add("legacy-tag","P1","E00001","paper_host_link_pending_review","E4_host_annotation_with_publication");
add("gene-negative","P1","E00001","fulltext_exact_gene_name","E3_expressed_or_purified_exact_enzyme","inactive",3);
add("gene-active",undefined,undefined,undefined,undefined,undefined,2);
add("gene-third");add("gene-fourth",undefined,undefined,undefined,undefined,undefined,.5);
db.prepare("INSERT INTO expression_evidence_candidate_enzyme_links VALUES (?,?,?,?)").run("gene-active","P1","E00001","fulltext_exact_gene_name");
db.close();
process.env.REACTENZDB_EXPRESSION_EVIDENCE_DB=fixture;
process.env.HOST_CONTEXT_ENABLED="0";
const { getToolHostContext }=require("../src/lib/toolHostContext.ts");
const { summarizeToolModels }=require("../src/lib/toolHostContextPolicy.ts");
const model=(status,relation="SAME")=>({host_id:status,scientific_name:"Example species",strain:"strain",release_id:status,model_name:"M1",mapping_status:status,direction_relation:relation});
after(()=>{
  for(const connection of globalThis.__reactenzdbSqliteConnections?.values()??[])connection.close();
  fs.rmSync(fixture,{force:true});
});
test("only exact/directional model records are associations; missing data stays distinct",()=>{
  const out=summarizeToolModels([model("EXACT_NATIVE"),model("CONTEXT_ONLY"),model("UNRESOLVED"),model("NOT_MAPPED")],"as_written","=>",true);
  assert.equal(out.associations.length,1);assert.equal(out.context_only,1);assert.equal(out.unresolved,1);assert.equal(out.not_mapped,1);
  assert.equal(summarizeToolModels(null,"as_written","=>",true).available,false);
  assert.equal(summarizeToolModels([],"as_written","=>",true).available,true);
});
test("reversed tool query and insufficient coefficients never become supported direction",()=>{
  assert.equal(summarizeToolModels([model("EXACT_NATIVE")],"reversed","=>",true).associations[0].direction_status,"CONFLICTS_WITH_MODEL_RECORD");
  assert.equal(summarizeToolModels([model("DIRECTIONAL_NATIVE","HOST_REVERSIBLE")],"reversed","=>",false).associations[0].direction_status,"INSUFFICIENT");
  assert.equal(summarizeToolModels([model("DIRECTIONAL_NATIVE","HOST_REVERSIBLE")],"reversed","=>",true).associations[0].direction_status,"SUPPORTED_IN_MODEL_RECORD");
});
test("expression links remain enzyme-scoped, deduplicated and pending; negatives survive",()=>{
  const out=getToolHostContext({reaction_id:"OENA1",reaction_direction:"=>"},"as_written",[{biopart_id:"P1",reactenz_enzyme_id:"E00001"}]);
  assert.equal(out.models.available,false);assert.equal(out.expression.available,true);
  assert.deepEqual(out.expression.records.map(r=>r.candidate_id),["gene-negative","gene-active","gene-third"]);
  assert.equal(out.expression.records[0].activity,"inactive");
  assert.ok(out.expression.records.every(r=>!("confidence" in r)), "Internal passage scores must stay out of tool results");
  assert.ok(out.expression.records.every(r=>r.curation_status==="auto_extracted_pending_review"));
});
