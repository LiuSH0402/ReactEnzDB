import assert from 'node:assert/strict';
import test from 'node:test';
import {detailHref,detailPage,evidenceRecordRole} from '../src/lib/detailListParams.ts';

test('detail pagination retains other lists and filters while clearing only its own state',()=>{
 const href=detailHref('/enzymes/E1',{kineticsPage:'3',reactionQ:'NAD+',reactionPage:'4',evidenceClass:['exact','unused'],evidencePage:'2'},{evidencePage:3},'reaction-evidence');
 const u=new URL(href,'http://local');assert.equal(u.searchParams.get('reactionQ'),'NAD+');assert.equal(u.searchParams.get('kineticsPage'),'3');assert.equal(u.searchParams.get('evidenceClass'),'exact');assert.equal(u.searchParams.get('evidencePage'),'3');assert.equal(u.hash,'#reaction-evidence');
 const reset=new URL(detailHref('/enzymes/E1',{reactionQ:'ethanol',evidencePage:'3'},{reactionQ:null,reactionPage:null},'function'),'http://local');assert.equal(reset.searchParams.has('reactionQ'),false);assert.equal(reset.searchParams.get('evidencePage'),'3');
 for(const bad of ['','-1','Infinity','1.5','9007199254740992'])assert.equal(detailPage({p:bad},'p'),1);
});

test('same-group members are never called representatives solely because the group repeats',()=>{
 assert.equal(evidenceRecordRole({is_canonical:1,duplicate_group_member_count:3}),'representative');
 assert.equal(evidenceRecordRole({is_canonical:0,duplicate_group_member_count:3}),'same_group_source');
 assert.equal(evidenceRecordRole({is_canonical:0,duplicate_group_member_count:1}),'source_record');
 assert.equal(evidenceRecordRole({is_canonical:1,duplicate_group_member_count:1}),'representative');
});
