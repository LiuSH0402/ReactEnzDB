import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const projectRoot = path.resolve(import.meta.dirname, "..");
const read = (...parts) => fs.readFileSync(path.join(projectRoot, ...parts), "utf8");
const field = [read("src", "components", "ReactEnz", "StructureSearchField.tsx"), read("src", "lib", "chemicalFileInput.ts"), read("src", "lib", "jsmeLoader.ts")].join("\n");
const help = read("src", "app", "help", "page.tsx");
const jsmeNotice = read("public", "jsme", "NOTICE.txt");
const gset = read("src", "components", "ReactEnz", "RetrosynthesisWorkbench.tsx");
const retrobiocat = read("src", "components", "ReactEnz", "RetroBioCatPlanner.tsx");
const subnetx = read("src", "components", "ReactEnz", "SubNetXExtractor.tsx");

test("structure entry keeps chemical-file import and supports opt-in image review on Search and Tools", () => {
  assert.match(field, />\s*Draw\s*<\/button>/);
  assert.match(field, /Upload MOL\/SDF/);
  assert.match(field, /Use this structure/);
  assert.match(field, /\/jsme\/jsme\.nocache\.js/);
  assert.match(field, /Upload MOL\/SDF accepts chemical structure files/);
  assert.match(field, /Save As MDL Molfile/);
  assert.match(field, /readGenericMolecularInput/);
  assert.match(field, /smiles\(\)/);
  assert.match(field, /allowImageRecognition = false/);
  assert.match(field, /Upload image/);
  assert.match(field, /Confirm and use structure/);
  assert.match(field, /\/api\/structure\/recognize/);
  assert.match(help, /Image recognition suggests a structure for you to review/);
  assert.match(help, /images are processed on the ReactEnzDB server/);
  for (const tool of [gset, retrobiocat, subnetx]) {
    assert.match(tool, /StructureSearchField/);
    assert.match(tool, /replaceOnApply/);
    assert.match(tool, /allowImageRecognition/);
  }
  assert.match(jsmeNotice, /JSME Molecule Editor 2024\.04\.29/);
  assert.ok(fs.existsSync(path.join(projectRoot, "public", "jsme", "jsme.nocache.js")));
});
