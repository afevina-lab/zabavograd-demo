import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {prepare,validate}=require('../scripts/library-modular-request.cjs');
const {build,fingerprint}=require('../scripts/library-store.cjs');
const db={entries:[{id:'a',lemma:'кот',phonetic_tags:{status:'filled',data:{old:true}},morphology:{status:'filled',data:{approved_form_subset:{forms:{nomn_sing:'ошибка'}}}},legacy_source:{raw:{value:'history'}}},{id:'b',lemma:'животное'}],relations:[],categories:[]};
const current={db,manifest:build(db).manifest,source_sha256:fingerprint(db)};
const request=(updates:any[])=>({version:1,mode:'preview',source_sha256:current.source_sha256,operations:[],updates});
test('populated analyses and approved forms can be replaced without human confirmation',()=>{
 const r=request([{domain:'phonetic',id:'a',value:{status:'pending_automatic_analysis',data:null}},{domain:'morphology',id:'a',value:{status:'filled',data:{approved_form_subset:{forms:{nomn_sing:'кот'}}}}}]);
 const p=prepare(current,r);assert.equal(p.planned.db.entries[0].phonetic_tags.data,null);assert.equal(p.planned.db.entries[0].morphology.data.approved_form_subset.forms.nomn_sing,'кот');
 assert.deepEqual(p.planned.db.entries[0].legacy_source,db.entries[0].legacy_source);assert.equal(db.entries[0].phonetic_tags.status,'filled');
 assert.throws(()=>prepare(current,{...r,source_sha256:'0'.repeat(64)}),/Stale/);
});
test('semantic corrections replace and delete exact IDs, preserving other records',()=>{
 const relation={id:'r',type:'is_a',subject:{id:'a'},object:{id:'b'}};
 const p=prepare(current,request([{domain:'relation',id:'r',value:relation}]));
 assert.equal(p.planned.db.relations[0].subject.lemma,'кот');
 const c={db:p.planned.db,manifest:build(p.planned.db).manifest,source_sha256:fingerprint(p.planned.db)};
 const removed=prepare(c,{...request([{domain:'relation',id:'r',value:null}]),source_sha256:c.source_sha256});assert.deepEqual(removed.planned.db.relations,[]);assert.deepEqual(removed.planned.db.entries,db.entries);
 assert.throws(()=>prepare(current,request([{domain:'relation',id:'r',value:{...relation,object:{id:'missing'}}}])),/Unknown relation target/);
});
test('bulk updates retain structural and duplicate protections',()=>{
 const value={status:'filled',data:{approved_form_subset:{forms:{nomn_sing:''}}}};
 assert.throws(()=>validate(request([{domain:'morphology',id:'a',value}])),/Invalid forms/);
 const op={domain:'morphology',id:'a',value:{status:'filled',data:null}};
 assert.throws(()=>validate(request([op,op])),/Duplicate update/);
 assert.throws(()=>prepare(current,request([{...op,id:'missing'}])),/Unknown entry/);
 assert.doesNotThrow(()=>validate(request(Array.from({length:100},(_,i)=>({...op,id:String(i)})))));
});
test('partial animal families remain valid while binary self-relations do not',()=>{
 const {validateLibrary}=require('../scripts/validate-library-contract.cjs');
 const d={schema_version:2,categories:[],entries:db.entries.map(e=>({...structuredClone(e),categories:[],selection:{base_weight:100},morphology:{},illustrations:{senses:[]}})),relations:[{id:'partial-family',type:'animal_family',male:null,female:null,offspring:{id:'a'}}]};
 assert.doesNotThrow(()=>validateLibrary(d));
 d.relations=[{id:'bad',type:'is_a',subject:{id:'a'},object:{id:'a'}}] as any;
 assert.throws(()=>validateLibrary(d),/two distinct entries/);
});
