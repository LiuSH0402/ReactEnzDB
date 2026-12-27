import fs from 'node:fs';import path from 'node:path';import Module,{createRequire} from 'node:module';import assert from 'node:assert/strict';import test from 'node:test';
const require=createRequire(import.meta.url),ts=require('typescript'),original=Module._resolveFilename;
Module._resolveFilename=function(r,p,...a){return original.call(this,r.startsWith('@/')?path.resolve('src',r.slice(2)):r,p,...a)};
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
const lib=require('../src/lib/reactenzdb.ts');
test('all five browse populations clamp pages before selecting rows',()=>{
for(const [fn,params] of [[lib.searchReactionsPage,{q:'R15461'}],[lib.searchEnzymesPage,{q:'E120987'}],[lib.searchOrganismsPage,{}],[lib.searchChassisPage,{}],[lib.searchReoRecordsPage,{q:'R15461'}]]){
const first=fn({...params,pageSize:20});assert.ok(first.total>0);
for(const sort of ['not-a-sort','constructor','__proto__'])assert.ok(fn({...params,sort,pageSize:1}).rows.length);
const last=fn({...params,page:999999,pageSize:20});assert.equal(last.page,last.totalPages);assert.ok(last.rows.length>0);assert.equal(last.rows.length,last.total-(last.page-1)*last.pageSize);
for(const value of [NaN,Infinity,-1,1e300]){const x=fn({...params,page:value,pageSize:20});assert.ok(x.page>=1&&x.page<=x.totalPages);assert.ok(x.rows.length)}
const empty=fn({...params,q:'zzzzNoSuchRecordzzzz',page:999999});assert.equal(empty.total,0);assert.equal(empty.page,1);assert.deepEqual(empty.rows,[]);
}
});
test('quality filter typos fail explicitly; valid combinations remain restrictive',()=>{
for(const [key,val] of [['massBalance','balancedd'],['chargeBalance','hydrogen_only_imbalance'],['structureStatus','typo'],['stereoStatus','typo']])assert.throws(()=>lib.searchReactionsPage({[key]:val}),/Unsupported/);
assert.equal(lib.searchReactionsPage({q:'R15461',massBalance:'balanced',chargeBalance:'balanced'}).total,1);
assert.equal(lib.searchReactionsPage({q:'R15461',massBalance:'difference'}).total,0);
});
test('export rejects unknown formats and columns instead of returning a different file',async()=>{
const {GET}=require('../src/app/api/reactenzdb/export/route.ts');
for(const query of ['type=reactions&q=R15461&format=csv','type=reaction-detail&id=R15461&format=tsv.gz','type=reactions&q=R15461&columns=typo','type=reactions&q=R15461&columns=reactenz_id,typo','type=reactions&massBalance=typo']){
const r=await GET(new Request('http://local/api/reactenzdb/export?'+query));assert.equal(r.status,400,query);assert.ok((await r.json()).error);}
for(const format of ['xml','tsv.gz','xls'])assert.equal((await GET(new Request('http://local/api/reactenzdb/export?type=reactions&q=R15461&format='+format))).status,200);
});
test('overlong target search is a clear input error',async()=>{
const {GET}=require('../src/app/api/subnetx/search/route.ts');const r=await GET(new Request('http://local/api/subnetx/search?q='+'x'.repeat(501)));assert.equal(r.status,400);assert.match((await r.json()).error,/500/);
});
