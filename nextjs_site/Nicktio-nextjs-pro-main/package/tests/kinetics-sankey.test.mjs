import assert from 'node:assert/strict';import test,{after} from 'node:test';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import Module,{createRequire}from'node:module';import{DatabaseSync}from'node:sqlite';
const require=createRequire(import.meta.url),ts=require('typescript'),site=path.resolve(import.meta.dirname,'..'),resolve=Module._resolveFilename;
Module._resolveFilename=function(request,parent,...rest){if(request.startsWith('@/'))request=path.join(site,'src',request.slice(2));return resolve.call(this,request,parent,...rest);};
require.extensions['.ts']=(mod,file)=>mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,file);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'kinetic-sankey-')),file=path.join(dir,'kinetics.sqlite');process.env.REACTENZDB_KINETIC_STATISTICS_DB=file;const db=new DatabaseSync(file);
db.exec('CREATE TABLE web_enzymes(biopart_id TEXT PRIMARY KEY,organism TEXT); CREATE TABLE web_kinetics(kinetic_id TEXT PRIMARY KEY,biopart_id TEXT,parameter_type TEXT); CREATE TABLE web_kinetic_source_annotations(source_record_id TEXT);');
const ei=db.prepare('INSERT INTO web_enzymes VALUES (?,?)'),ki=db.prepare('INSERT INTO web_kinetics VALUES (?,?,?)');
for(let i=0;i<24;i++){ei.run('p'+i,i===23?"O'Brien organism":'Organism '+i);for(let n=0;n<26-i;n++)ki.run(`k${i}-${n}`,'p'+i,n%2?'kcat':'km');}
ei.run('unknown','-');ki.run('u1','unknown','kcat_km');ki.run('u2','unknown','km');
const lib=require('../src/lib/kineticsSankey.ts'),model=require('../src/lib/kineticsSankeyModel.ts'),layout=require('../src/lib/kineticsSankeyLayout.ts');
after(()=>{for(const[key,c]of globalThis.__reactenzdbSqliteConnections??[])if(key.endsWith(path.resolve(file)))c.close();db.close();assert.equal(path.dirname(dir),path.resolve(os.tmpdir()));assert.ok(path.basename(dir).startsWith('kinetic-sankey-'));fs.rmSync(dir,{recursive:true,force:true});});
test('every layer counts parameter records once; recorded tails and absent source names are separate',()=>{
 const d=lib.getKineticsSankey(),n=db.prepare('SELECT COUNT(*) n FROM web_kinetics').get().n;assert.equal(d.total,n);assert.equal(d.enzymes,25);
 for(const rows of[d.types,d.sources,d.flows])assert.equal(rows.reduce((s,r)=>s+r.records,0),n);
 assert.equal(d.sources.length,22);assert.ok(!d.sources.some(r=>r.label==='-'));assert.equal(d.sources.find(r=>r.id==='other').records,18);assert.equal(d.sources.find(r=>r.id==='unspecified').records,2);
 assert.ok(d.types.reduce((s,r)=>s+r.enzymes,0)>d.enzymes,'enzyme counts overlap between parameter types');
});
test('all chart drilldowns select the very same record and distinct-enzyme scope',()=>{
 const d=lib.getKineticsSankey();const cases=[{},...d.types.map(r=>({type:r.id})),...d.sources.map(r=>({source:r.id})),...d.flows.map(r=>({type:r.type,source:r.source}))];
 for(const s of cases){const expected=model.selectedKineticCounts(d,s),counts=lib.getKineticSelectionCounts(s.type??'any',s.source);assert.deepEqual(counts,expected);const filter=lib.kineticEnzymeFilterSql(s.type??'any',s.source);const ids=db.prepare(`SELECT COUNT(*) n FROM web_enzymes we WHERE ${filter}`).get().n;assert.equal(ids,expected.enzymes);}
 assert.equal(lib.getKineticSelectionCounts('any',"organism:O'Brien organism").records,3);assert.throws(()=>lib.kineticEnzymeFilterSql('bad'),/parameter type/);assert.throws(()=>lib.kineticEnzymeFilterSql('km','bad-source'),/recorded kinetic source/);
 assert.equal(lib.getKineticSelectionCounts('any',"organism:' OR 1=1 --").records,0);
});
test('Sankey widths conserve records at each node and layouts stay finite',()=>{
 const d=lib.getKineticsSankey(),g=layout.kineticsSankeyLayout(d);for(const node of g.nodes){assert.ok(Number.isFinite(node.y)&&node.h>=0);const incoming=g.ribbons.filter(r=>r.to===node.id).reduce((s,r)=>s+r.value,0),outgoing=g.ribbons.filter(r=>r.from===node.id).reduce((s,r)=>s+r.value,0);if(node.id!=='total')assert.equal(incoming,node.value);if(!node.source)assert.equal(outgoing,node.value);}
 const svg=layout.kineticsSankeySvgFragment(d);assert.ok(svg.includes('Other recorded sources'));assert.ok(svg.includes('Source name not recorded'));assert.ok(!/NaN|Infinity|undefined/.test(svg));const sources=g.nodes.filter(r=>r.source);assert.ok(g.height>570);for(let i=1;i<sources.length;i++)assert.ok(sources[i].y-(sources[i-1].y+sources[i-1].h)>=39.99);
 const empty=layout.kineticsSankeyLayout({...d,total:0,enzymes:0,types:[],sources:[],flows:[]});assert.ok(Number.isFinite(empty.scale));
});
test('drilldown URLs preserve source labels and use explicit all-type selection',()=>{
 const url=new URL(model.kineticEnzymeHref({source:"organism:O'Brien organism"}),'http://local');assert.equal(url.searchParams.get('kineticType'),'any');assert.equal(url.searchParams.get('kineticSource'),"organism:O'Brien organism");assert.equal(model.kineticSourceLabel('other'),'Other recorded sources');assert.equal(model.kineticSourceLabel('unspecified'),'Source name not recorded');
});
