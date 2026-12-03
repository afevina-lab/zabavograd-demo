import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {build,fingerprint}=require('../scripts/library-store.cjs');
const {prepare,validate}=require('../scripts/library-modular-request.cjs');
const db={entries:[{id:'a',lemma:'кот',selection:{base_weight:100},morphology:{data:{plural_nominative:'коты'}}}],relations:[],categories:[]};
const current={db,manifest:build(db).manifest,source_sha256:fingerprint(db)};
const r={version:1,mode:'preview',source_sha256:current.source_sha256,operations:[{id:'a',path:'/selection/base_weight',expect:{exists:true,value:100},value:70}]};
test('preview is deterministic and candidate is bound to exact old and new values',()=>{
 const p=prepare(current,r);
 assert.equal(p.preview.changes.length,1);assert.equal(p.preview.delta.modified.length,1);
 assert.equal(db.entries[0].selection.base_weight,100);
 assert.equal(prepare(current,{...r,mode:'candidate',preview_sha256:p.preview_sha256}).preview_sha256,p.preview_sha256);
 assert.throws(()=>prepare(current,{...r,mode:'candidate',preview_sha256:'0'.repeat(64)}),/Preview mismatch/);
 assert.throws(()=>prepare(current,{...r,source_sha256:'0'.repeat(64)}),/Stale/);
 assert.throws(()=>prepare(current,{...r,operations:[{...r.operations[0],expect:{exists:true,value:50}}]}),/Conflict/);
});
test('remote edits deny identity, approvals, archive, arbitrary keys and invalid weights',()=>{
 for(const path of ['/id','/legacy_source/raw','/morphology/status','/morphology/data/approved_form_subset','/arbitrary'])assert.throws(()=>validate({...r,operations:[{...r.operations[0],path}]}),/not enabled/);
 assert.throws(()=>validate({...r,operations:[{...r.operations[0],value:101}]}),/Invalid weight/);
 assert.throws(()=>validate({...r,mode:'candidate'}),/preview fingerprint/);
});

const oldFamiliarity={
 schema_version:1,status:'suggested_external_norms',familiarity_score:null,
 components:{
  aoa:{status:'unavailable'},
  zipf:{status:'own_source_value',value:4,score:50,source:'wordfreq',license:'CC BY-SA 4.0'}
 },
 age_bands:{up_to_3_years:null,up_to_5_years:null,up_to_7_years:null,up_to_12_years:null,unrestricted:true},
 forms:{}
};
const newFamiliarity={
 ...oldFamiliarity,familiarity_score:20,
 components:{
  aoa:{status:'own_source_value',value:18,score:0,source:'expanded AoA',license:'permission confirmed'},
  zipf:oldFamiliarity.components.zipf
 },
 age_bands:{up_to_3_years:false,up_to_5_years:false,up_to_7_years:false,up_to_12_years:false,unrestricted:true}
};
test('refreshes suggested familiarity values but never overwrites verified ones',()=>{
 const source={entries:[{id:'a',lemma:'кот',selection:{base_weight:100,familiarity:oldFamiliarity},morphology:{data:{plural_nominative:'коты'}}}],relations:[],categories:[]};
 const snapshot={db:source,manifest:build(source).manifest,source_sha256:fingerprint(source)};
 const request={version:1,mode:'preview',source_sha256:snapshot.source_sha256,operations:[{id:'a',path:'/selection/familiarity',expect:{exists:true,value:oldFamiliarity},value:newFamiliarity}]};
 const preview=prepare(snapshot,request);
 assert.equal(preview.preview.changes.length,1);
 const verified={...oldFamiliarity,status:'verified'};
 const protectedDb={...source,entries:[{...source.entries[0],selection:{...source.entries[0].selection,familiarity:verified}}]};
 const protectedSnapshot={db:protectedDb,manifest:build(protectedDb).manifest,source_sha256:fingerprint(protectedDb)};
 assert.throws(()=>prepare(protectedSnapshot,{...request,source_sha256:protectedSnapshot.source_sha256,operations:[{...request.operations[0],expect:{exists:true,value:verified}}]}),/Only a prior suggested/);
});
