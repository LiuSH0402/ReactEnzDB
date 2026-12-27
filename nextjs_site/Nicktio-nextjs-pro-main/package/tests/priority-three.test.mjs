import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {installStructureValidityProjection} from '../src/lib/structureValidity.mjs';
import ts from 'typescript';
import fs from 'node:fs';
const js=ts.transpileModule(fs.readFileSync(new URL('../src/lib/browseNumericFilters.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const numeric=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));

test('accepted models exclude mismatches, missing identity and missing coordinates; attempts stay auditable',()=>{
 const db=new DatabaseSync(':memory:');
 db.exec("CREATE TABLE web_alphafold_mappings(biopart_id TEXT,status TEXT,model_entity_id TEXT,cif_url TEXT,pdb_url TEXT);INSERT INTO web_alphafold_mappings VALUES ('ok','found','AF-OK','https://model',''),('mismatch','sequence_mismatch','AF-BAD','https://bad',''),('missing_id','found',NULL,'https://file',''),('missing_file','found','AF-NO',NULL,NULL)");
 installStructureValidityProjection(db);
 assert.deepEqual(db.prepare('SELECT biopart_id FROM web_alphafold_mappings').all().map(r=>r.biopart_id),['ok']);
 assert.equal(db.prepare('SELECT COUNT(*) n FROM web_alphafold_mapping_attempts').get().n,4);db.close();
});
test('numeric filters reject invalid, fractional, negative, out-of-bounds and reversed conditions',()=>{
 for(const value of ['101','-1','0.1','NaN','Infinity','abc']) assert.match(numeric.browseNumericFilterError({minEvidenceScore:value}),/minEvidenceScore/);
 assert.match(numeric.browseNumericFilterError({minLength:'500',maxLength:'400'}),/Max must be at least Min/);
 assert.match(numeric.browseNumericFilterError({minEnzymes:'51'},{Enzymes:50}),/0 to 50/);
 assert.match(numeric.browseNumericFilterError({maxKinetics:'9007199254740992'}),/whole number/);
});
test('zero, maximum, blank/open-ended and whole-number exponent notation have consistent semantics',()=>{
 for(const params of [{minEvidenceScore:'0',maxEvidenceScore:'100'},{minLength:'',maxLength:'  '},{minLength:'2e2',maxLength:'500'},{minKinetics:'0',maxKinetics:'0'}])assert.equal(numeric.browseNumericFilterError(params),undefined);
 assert.equal(numeric.browseNumberRange({minEvidenceScore:'101'},'EvidenceScore',100).min.error,'Enter a whole number from 0 to 100.');
 assert.throws(()=>numeric.assertBrowseNumericFilters({maxEvidenceScore:'101'}),/maxEvidenceScore/);
});
