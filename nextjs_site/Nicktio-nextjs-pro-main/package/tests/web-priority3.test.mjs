import fs from 'node:fs';
import path from 'node:path';
import Module,{createRequire} from 'node:module';
import assert from 'node:assert/strict';
import test from 'node:test';
import {DatabaseSync} from 'node:sqlite';
const require=createRequire(import.meta.url),ts=require('typescript'),original=Module._resolveFilename;
Module._resolveFilename=function(r,p,...a){return original.call(this,r.startsWith('@/')?path.resolve('src',r.slice(2)):r,p,...a)};
for(const ext of ['.ts','.tsx']) require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
const lib=require('../src/lib/reactenzdb.ts'),links=require('../src/components/ReactEnz/ExternalDbLink.tsx');
test('nonempty queries constrain results for every input class',()=>{
const noMatchCjkQuery = String.fromCodePoint(0x4e2d, 0x6587, 0x65e0, 0x7ed3, 0x679c);
for(const q of ['zz_no_record_20261116','zzzznonexistentzzzz','!!!',noMatchCjkQuery,'123456789012345','CCO','C[C@H](O)C','[Na+]','E99999999','R99999999','REO99999999','Q99999','CHEBI:999999999','EC:99.99.99.99',' ___ ']){
const r=lib.searchReactionsPage({q,limit:1}),e=lib.searchEnzymesPage({q,limit:1});assert.ok(r.total<23598,`${q} reactions ${r.total}`);assert.ok(e.total<159987,`${q} enzymes ${e.total}`)}
assert.equal(lib.searchReactionsPage({q:'R15461',limit:1}).total,1);assert.equal(lib.searchEnzymesPage({q:'E120987',limit:1}).total,1);
});
test('associated reaction rows equal canonical rows',()=>{
for(const id of ['E120987','E033226','E037451','E139351']){
const enzyme=lib.getEnzyme(id),rows=lib.getEnzymeReactions(enzyme.biopart_id,80);assert.ok(rows.length);
for(const row of rows)assert.deepEqual(row,lib.searchReactionsPage({q:row.reactenz_reaction_id,limit:1}).rows[0]);}
});
test('compound namespace dispatch and malformed IDs',()=>{
for(const db of ['chebi','pubchem','mnx_compound']){
assert.equal(links.externalDbUrl(db,'PUBCHEM:5994'),'https://pubchem.ncbi.nlm.nih.gov/compound/5994');assert.match(links.externalDbUrl(db,'CHEBI:15378'),/chebiId=CHEBI:15378$/);assert.equal(links.externalDbUrl(db,'MNXM1'),'https://www.metanetx.org/chem_info/MNXM1');assert.equal(links.externalDbUrl(db,'BOGUS:123'),null);}
});
const standardization=new DatabaseSync('../../../web_release/reaction_standardization.sqlite',{readOnly:true});
const identifiers=standardization.prepare("SELECT DISTINCT chebi_id FROM normalized_participants WHERE trim(coalesce(chebi_id,''))<>''").all().map(row=>row.chebi_id);standardization.close();
test('every current standardized compound identifier produces only a correctly namespaced link',()=>{
for(const id of identifiers){const url=links.externalDbUrl('chebi',id);if(/^PUBCHEM:/i.test(id))assert.match(url,/^https:\/\/pubchem\.ncbi\.nlm\.nih\.gov\/compound\/\d+$/);else if(/^CHEBI:/i.test(id)||/^\d+$/.test(id))assert.match(url,/chebiId=CHEBI:\d+$/);else assert.ok(url===null||/^https:\/\/www.metanetx.org\/chem_info\/MNXM\d+$/.test(url),id);}
});
