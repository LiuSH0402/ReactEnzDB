import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import Module,{createRequire} from 'node:module';import test from 'node:test';
const require=createRequire(import.meta.url),ts=require('typescript'),resolve=Module._resolveFilename;
Module._resolveFilename=function(r,p,...a){return resolve.call(this,r.startsWith('@/')?path.resolve('src',r.slice(2)):r,p,...a)};
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,f);
const chem=require('../src/lib/chemicalFileInput.ts');const root='tests/fixtures';
test('simple and bracketed SMILES reopen; names and multiline lists do not become drawings',()=>{
for(const x of ['CCO','O','C','Cl','Br','CCCC','c1ccccc1','[Na+]','CC=O','C[C@H](O)C'])assert.equal(chem.looksLikeSingleSmiles(x),true,x);
for(const x of ['ethanol','D-glucose','PubChem:702','CCO\nCC=O',''])assert.equal(chem.looksLikeSingleSmiles(x),false,x);
});
test('all SDF records and blank molecule titles survive parsing',()=>{
const x=chem.chemicalFileRecords('two_records.sdf',fs.readFileSync(root+'/two_records.sdf','utf8'));assert.equal(x.length,2);
for(const r of x){assert.ok(r.input.startsWith('\n'));assert.match(r.input.split('\n')[3],/V2000/);assert.match(r.input,/M  END/)}
assert.equal(chem.chemicalFileRecords('acetaldehyde.sdf',fs.readFileSync(root+'/acetaldehyde.sdf','utf8')).length,1);
assert.equal(chem.chemicalFileRecords('ethanol.mol',fs.readFileSync(root+'/ethanol.mol','utf8')).length,1);
const crlf=chem.chemicalFileRecords('two_records.sdf',fs.readFileSync(root+'/two_records.sdf','utf8').replace(/\r?\n/g,'\r\n'));assert.deepEqual(crlf,x);
});
test('empty, damaged, wrong-type and oversized uploads fail without reading them into the editor',()=>{
assert.match(chem.chemicalFileError({name:'large.mol',type:'',size:5*1024*1024}),/1 MB/);
assert.match(chem.chemicalFileError({name:'empty.mol',type:'',size:0}),/empty/);
assert.match(chem.chemicalFileError({name:'photo.png',type:'image/png',size:100}),/Upload image/);
assert.match(chem.chemicalFileError({name:'binary.exe',type:'',size:100}),/Use a MOL/);
assert.throws(()=>chem.chemicalFileRecords('bad.mol','not a molecule'),/incomplete or unreadable/);
assert.throws(()=>chem.chemicalFileRecords('bad.sdf','garbage\n$$$$\n'),/record 1/);
});
test('a failed editor script can be retried, with a fresh callback and no stuck promise',async()=>{
const oldWindow=globalThis.window,oldDocument=globalThis.document;const scripts=[];let appended=0;
globalThis.window={};globalThis.document={querySelector:()=>scripts[0]||null,createElement:()=>({dataset:{},remove(){scripts.splice(0)}}),head:{appendChild(s){scripts.push(s);appended++}}};
try{const {loadJsme}=require('../src/lib/jsmeLoader.ts');const first=loadJsme();scripts[0].onerror();await assert.rejects(first,/failed/);assert.equal(scripts.length,0);const second=loadJsme();globalThis.window.JSApplet={JSME:function(){}};globalThis.window.jsmeOnLoad();await second;assert.equal(appended,2)}finally{globalThis.window=oldWindow;globalThis.document=oldDocument}
});
