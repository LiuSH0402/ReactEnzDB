import assert from 'node:assert/strict';
import test from 'node:test';
import {looksLikeSmilesRecordInput,searchHostRecords,recordMatchNouns,preferredRecordCategory,boundedStructurePage} from '../src/lib/searchExperience.ts';
import {chemicalFileRecords} from '../src/lib/chemicalFileInput.ts';
import {structureResultsHref} from '../src/lib/transformationSearch.ts';

test('structure advisory distinguishes examples from existing gene and database identifiers',()=>{
 for(const value of ['CCO','CC=O','C[C@H](O)C','c1ccccc1','[NH4+]'])assert.equal(looksLikeSmilesRecordInput(value),true,value);
 for(const value of ['O49482','E023004','R00001','EC:1.1.1.1','CAD5','iML1515','CHEBI:16236','alcohol dehydrogenase'])assert.equal(looksLikeSmilesRecordInput(value),false,value);
});
test('only unambiguous registry abbreviations are expanded and list matching is shared',()=>{
 const hosts=[{scientific_name:'Escherichia coli',strain:'K-12 MG1655',host_id:'h1',model_name:'iML1515'},{scientific_name:'Escherichia coli',strain:'BL21',host_id:'h2',model_name:'iEC1349'},{scientific_name:'Saccharomyces cerevisiae',strain:'S288C',host_id:'h3',model_name:'iMM904'}];
 for(const q of ['E. coli','E.coli','E coli','Escherichia coli'])assert.deepEqual(searchHostRecords(hosts,q).rows.map(h=>h.host_id),['h1','h2']);
 assert.deepEqual(searchHostRecords(hosts,'E. coli K-12').rows.map(h=>h.host_id),['h1']);
 assert.equal(searchHostRecords(hosts,'S. cerevisiae').rows[0].host_id,'h3');
 const ambiguous=[...hosts,{scientific_name:'Example coli',strain:'x',host_id:'h4',model_name:'other'}];assert.equal(searchHostRecords(ambiguous,'E. coli').recognizedName,null);
 assert.equal(searchHostRecords(hosts,'iML1515').rows[0].host_id,'h1');
});
test('matching labels describe identifier relationships and useful categories come first',()=>{
 assert.equal(recordMatchNouns('uniprot').reactions[1],'enzyme-linked reactions');assert.equal(recordMatchNouns('enzyme_id').enzymes[0],'enzyme ID match');
 assert.equal(preferredRecordCategory('text',{reactions:0,enzymes:0,hosts:1}),'hosts');assert.equal(preferredRecordCategory('uniprot',{reactions:6,enzymes:1,hosts:0}),'enzymes');
});
test('stale page links clamp to real result pages and selected enzyme scopes stay explicit',()=>{
 assert.equal(boundedStructurePage(999,6,8),1);assert.equal(boundedStructurePage(999,23,8),3);assert.equal(boundedStructurePage(-5,0,8),1);
 const url=new URL(structureResultsHref({substrates:'CCO',products:'CC=O',page:1,matchMode:'complete',selectedReaction:'R07017'}),'http://local');assert.equal(url.searchParams.get('selectedReaction'),'R07017');assert.equal(url.hash,'#reaction-enzyme-results');
 const next=new URL(structureResultsHref({substrates:'CCO',products:'CC=O',page:2,matchMode:'complete'}),'http://local');assert.equal(next.searchParams.has('selectedReaction'),false);
});
test('SMILES files normalize LF/CRLF/BOM and retain every named molecule',()=>{
 for(const text of ['CCO','CCO\n','CCO\r\n','\ufeffCCO\n\n'])assert.equal(chemicalFileRecords('ethanol.smi',text)[0].input,'CCO');
 const records=chemicalFileRecords('molecules.smiles','# examples\r\nCCO\tethanol\r\nCC=O acetaldehyde\r\n');assert.equal(records.length,2);assert.equal(records[0].input,'CCO');assert.match(records[0].label,/ethanol/);assert.equal(records[1].input,'CC=O');
 assert.equal(chemicalFileRecords('ethanol.txt','CCO\n')[0].input,'CCO');assert.throws(()=>chemicalFileRecords('empty.smi','# no molecules\n'),/no molecule records/);
});
