import assert from 'node:assert/strict';
import test from 'node:test';
import {resolveSearchMode, structureResultsHref, transformationSearchHref} from '../src/lib/transformationSearch.ts';

test('explicit mode wins over stale values from the other search',()=>{
  assert.equal(resolveSearchMode({mode:'records',q:'O49482',substrates:'ethanol',products:'acetaldehyde'}),'records');
  assert.equal(resolveSearchMode({mode:'structure',q:'O49482',substrates:'ethanol'}),'structure');
  assert.equal(resolveSearchMode({mode:'structure',q:'O49482'}),'structure');
});
test('existing record, structure, and legacy transformation links retain their intent',()=>{
  assert.equal(resolveSearchMode({}),'records');
  assert.equal(resolveSearchMode({q:'O49482'}),'records');
  assert.equal(resolveSearchMode({substrates:'CCO',products:'CC=O'}),'structure');
  assert.equal(resolveSearchMode({mode:'transformation',q:'R01933'}),'records');
  assert.equal(resolveSearchMode({mode:'transformation',substrates:'CCO'}),'structure');
});
test('structure pagination and tool links submit only the appropriate search mode',()=>{
  const next=new URL(structureResultsHref({substrates:'CCO',products:'CC=O',q:'O49482',matchMode:'related',page:2}),'http://local');
  assert.equal(next.searchParams.get('mode'),'structure');assert.equal(next.searchParams.get('q'),null);
  assert.equal(next.searchParams.get('substrates'),'CCO');assert.equal(next.searchParams.get('products'),'CC=O');assert.equal(next.searchParams.get('page'),'2');
  assert.equal(new URL(transformationSearchHref({reaction:'R01933'}),'http://local').searchParams.get('mode'),'records');
  assert.equal(new URL(transformationSearchHref({substrates:'CCO'}),'http://local').searchParams.get('mode'),'structure');
});
