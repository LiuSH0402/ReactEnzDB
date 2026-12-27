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
Module._resolveFilename = function (request, parent, ...args) {
  if (request.startsWith("@/")) request = path.join(site, "src", request.slice(2));
  return original.call(this, request, parent, ...args);
};
require.extensions[".ts"] = (module, file) => module._compile(ts.transpileModule(fs.readFileSync(file, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
}).outputText, file);

const fixture = path.join(os.tmpdir(), `reactenzdb-ranking-${process.pid}-${Date.now()}.sqlite`);
const db = new DatabaseSync(fixture);
db.exec(`CREATE TABLE assertions(assertion_id TEXT, reaction_id TEXT, is_canonical INTEGER, is_experimental INTEGER,
  outcome_class TEXT, evidence_class TEXT, curation_status TEXT);
  CREATE TABLE assertion_enzyme_links(assertion_id TEXT, biopart_id TEXT);`);
const insert = db.prepare("INSERT INTO assertions VALUES (?,?,?,?,?,?,?)");
const link = db.prepare("INSERT INTO assertion_enzyme_links VALUES (?,?)");
function add(id, protein, outcome, scope, status = "source_mapped", reaction = "R1", canonical = 1, experimental = 1) {
  insert.run(id, reaction, canonical, experimental, outcome, scope, status); link.run(id, protein);
}
const exact = "exact_substrate_product_experimental_evidence";
const same = "same_reaction_identifier_evidence";
add("a", "mixed", "quantitative_activity", exact);
add("b", "mixed", "inactive", exact, "literature_verified");
add("c", "positive", "qualitative_active", exact, "literature_verified");
link.run("c", "positive"); // Duplicate joins must not inflate the count.
add("d", "otherReaction", "quantitative_activity", exact, "literature_verified", "R2");
add("e", "background", "inactive", "same_ec_different_substrate");
add("f", "predicted", "quantitative_activity", exact, "literature_verified", "R1", 1, 0);
add("g", "duplicate", "quantitative_activity", exact, "literature_verified", "R1", 0);
add("h", "conflict", "quantitative_activity", exact, "literature_discrepancy");
add("i", "sameReaction", "quantitative_activity", same);
db.close();
process.env.REACTENZDB_EVIDENCE_DB = fixture;
const { candidatePriority, compareReactionCandidates } = require("../src/lib/reactionCandidateRanking.ts");
const { getReactionCandidateRankingEvidence } = require("../src/lib/evidence-release.ts");
const { getPairLiterature } = require("../src/lib/pairLiterature.ts");
after(() => {
  for (const connection of globalThis.__reactenzdbSqliteConnections?.values() ?? []) connection.close();
  fs.rmSync(fixture, { force: true });
});

test("verification, positive outcome and exact scope belong to the same assertion", () => {
  const rows = new Map(getReactionCandidateRankingEvidence("R1").map(row => [row.biopart_id, row]));
  assert.equal(rows.get("mixed").verified_exact_positive_count, 0);
  assert.equal(rows.get("mixed").exact_positive_count, 1);
  assert.equal(rows.get("mixed").negative_count, 1);
  assert.equal(rows.get("positive").verified_exact_positive_count, 1);
  assert.equal(rows.get("background").negative_count, 0);
  assert.equal(rows.get("predicted").exact_positive_count, 0);
  assert.equal(rows.get("conflict").exact_positive_count, 0);
  assert.equal(rows.get("conflict").discrepancy_count, 1);
  assert.equal(rows.get("sameReaction").same_reaction_positive_count, 1);
  assert.ok(!rows.has("otherReaction") && !rows.has("duplicate"));
});

test("positive reaction evidence precedes record richness; adverse results require review", () => {
  const make = (id, priority, richness = 99, kinetics = 99) => ({ reactenz_enzyme_id: id, priority, evidence_score: richness, kinetic_count: kinetics });
  const supported = candidatePriority({ verified_exact_positive_count: 1 });
  const flagged = candidatePriority({ verified_exact_positive_count: 1, negative_count: 1 });
  const rows = [make("annotation", candidatePriority()), make("flagged", flagged), make("supported", supported, 1, 0), make("kinetics", candidatePriority(undefined, [], 1))];
  assert.deepEqual(rows.sort(compareReactionCandidates).map(row => row.reactenz_enzyme_id), ["supported", "kinetics", "annotation", "flagged"]);
  assert.match(flagged.flags[0], /Inactive/);
  assert.equal(candidatePriority(undefined, [{ paper_sequence_identical: false, support_level: "target_substrate_activity_with_reported_product_analysis" }]).tier, 6);
});

test("the CAD7 note retains product limitations and never propagates to another CAD", () => {
  const own = candidatePriority(undefined, getPairLiterature("R07661", "E023974"));
  assert.equal(own.tier, 3); assert.match(own.label, /unconfirmed/);
  assert.equal(candidatePriority(undefined, getPairLiterature("R07661", "E023004")).tier, 6);
  assert.equal(candidatePriority(undefined, getPairLiterature("R07662", "E023974")).tier, 6);
});
