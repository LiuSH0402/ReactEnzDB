import fs from 'node:fs';
import path from 'node:path';
import Module,{createRequire} from 'node:module';
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {gunzipSync} from 'node:zlib';
const require=createRequire(import.meta.url),ts=require('typescript'),original=Module._resolveFilename;
Module._resolveFilename=function(r,p,...a){return original.call(this,r.startsWith('@/')?path.resolve('src',r.slice(2)):r,p,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
const b=require('../src/lib/balance-display.ts'),standard=require('../src/lib/reaction-standardization.ts'),date=require('../src/lib/releaseDate.ts'),download=require('../src/lib/exportDownload.ts'),xml=require('../src/lib/spreadsheetXml.ts');
test('mass and charge filters partition all reactions, including unresolved scopes',()=>{
const db=new DatabaseSync('../../../web_release/reaction_standardization.sqlite',{readOnly:true});
for(const dimension of ['mass','charge']){
 const groups={balanced:new Set(),difference:new Set(),not_assessable:new Set()};
 for(const row of db.prepare(`select reaction_id,${dimension}_balance_status status from balance_results where balance_context='full_explicit'`).all())groups[b.balanceCategory(row.status)].add(row.reaction_id);
 const union=new Set();for(const [category,ids] of Object.entries(groups)){
 const filtered=standard.getReactionIdsByStandardizationFilters({[`${dimension}Balance`]:category});assert.deepEqual(new Set(filtered),ids);for(const id of ids){assert.ok(!union.has(id));union.add(id)}
 }assert.equal(union.size,23598);
 const legacy=new Set(standard.getReactionIdsByStandardizationFilters({[`${dimension}Balance`]:'not_balanced'}));assert.equal(legacy.size,groups.difference.size+groups.not_assessable.size);
}
assert.match(b.balanceLabel('unknown_missing_structure'),/missing structures/);assert.equal(b.balanceTone('unknown_missing_structure'),'slate');assert.equal(b.balanceTone('hydrogen_only_imbalance'),'amber');db.close();
});
test('revision dates use valid revision dates, never invent a publication timestamp',()=>{
assert.equal(date.revisionDate('2026.09.1-bulk-chemistry4-20261115','2026-11-14'),'2026-11-15');assert.equal(date.revisionDate('2026.09.1','2026-09-22'),'2026-09-22');assert.equal(date.revisionDate('invalid-20260231','2026-01-01'),'2026-01-01');
});
test('SpreadsheetML escapes cells and splits long tables without dropping rows',()=>{
const body=xml.spreadsheetXml([{name:'a/b',columns:['ID'],rows:Array.from({length:65536},(_,i)=>[i===0?'=1+1<&':String(i)])}]);assert.ok(body.startsWith('<?xml'));assert.equal((body.match(/<Worksheet /g)||[]).length,2);assert.equal((body.match(/<Row>/g)||[]).length,65538);assert.ok(body.includes('=1+1&lt;&amp;'));assert.ok(!body.includes('ss:Formula'));
});
test('exports retain filters, selected rows, visible columns and true file formats',async()=>{
const {GET}=require('../src/app/api/reactenzdb/export/route.ts');
for(const format of ['tsv.gz','xml','xls']){
const r=await GET(new Request(`http://local/api/reactenzdb/export?type=reactions&q=R15461&ids=R15461&columns=reactenz_id,equation&format=${format}`));assert.equal(r.status,200);
if(format==='tsv.gz'){assert.match(r.headers.get('content-disposition'),/\.tsv.gz/);const text=gunzipSync(Buffer.from(await r.arrayBuffer())).toString('utf8');assert.ok(text.includes('R15461'));assert.equal(text.trim().split('\n').length,2)}else{assert.match(r.headers.get('content-disposition'),/\.xml/);assert.ok((await r.text()).includes('<Workbook'))}
}
});
test('download receiver reports progress and returns server errors for retry',async()=>{
const original=globalThis.fetch;try{
let updates=[];globalThis.fetch=async()=>new Response(new Uint8Array([1,2,3]),{headers:{'content-type':'application/gzip','content-length':'3','content-disposition':'attachment; filename="test.tsv.gz"'}});
const file=await download.receiveExport('/export',new AbortController().signal,p=>updates.push(p));assert.equal(file.filename,'test.tsv.gz');assert.equal(file.blob.size,3);assert.deepEqual(updates.at(-1),{received:3,total:3});
globalThis.fetch=async()=>Response.json({error:'Test export failed'},{status:400});await assert.rejects(download.receiveExport('/export',new AbortController().signal,()=>{}),/Test export failed/);
}finally{globalThis.fetch=original}
});
test('download cancellation aborts the active receiver',async()=>{
 const original=globalThis.fetch,controller=new AbortController();
 try{
  globalThis.fetch=async(_url,{signal})=>new Response(new ReadableStream({start(stream){signal.addEventListener('abort',()=>stream.error(new DOMException('Cancelled','AbortError')),{once:true})}}),{headers:{'content-type':'application/gzip'}});
  const pending=download.receiveExport('/export',controller.signal,()=>{});controller.abort();await assert.rejects(pending,{name:'AbortError'});
 }finally{globalThis.fetch=original}
});
