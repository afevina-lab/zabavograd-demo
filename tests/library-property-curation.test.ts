import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const c=require('../scripts/library-property-curation.cjs');
const standard=require('../scripts/library-standard-relations.cjs');
const retired={"id":"semantic-standard-3c6bf331bfbcd5604697f370","type":"possibly_has_property","subject":{"id":"ru-home-20261105-6f1d7df8","lemma":"чашка"},"object":{"id":"ru-r-add-d0bad180d0b0d181d0bdd18bd0b9","lemma":"красный"},"inverse_type":"possible_property_of","approval":{"status":"verified","usable_for_generation":true,"sense_checked":true,"typical_for_children":true,"review_method":"exact_standard_fact","human_reviewed":false},"provenance":{"source":"zabavograd_editorial","authorship":"independent","revision":"machine-standard-lexical-v1"}};

test('only exact pinned machine property records can be retired',()=>{
 assert(c.removable(retired));
 for(const change of [r=>r.approval.human_reviewed=true,r=>r.provenance.revision='manual',r=>r.type='pictured_attribute',r=>r.object.lemma='изменено',r=>r.id='other']){
  const r=structuredClone(retired);change(r);assert.equal(c.removable(r),false);
 }
 const manual={...structuredClone(retired),id:'manual',approval:{human_reviewed:true}};
 const image={id:'image',type:'image_observation'};
 const before={relations:[retired,manual,image]},after={relations:[manual,image]};
 c.verifyRelations(before,after);
 assert.throws(()=>c.verifyRelations(before,{relations:[image]}));
 assert.throws(()=>c.verifyRelations(before,{relations:[image,manual]}));
 assert.throws(()=>c.verifyRelations(before,{relations:[{...manual,type:'changed'},image]}));
 assert.throws(()=>c.verifyRelations(before,{relations:[manual,image,{...retired,id:'unapproved'}]}));
});
test('curated plan preserves other data and is idempotent',()=>{
 const db=require('../scripts/library-source.cjs').readSource().db;
 const next=standard.apply(db,null,{includeBulk:true}).db;
 c.verifyPlan(db,next);
 assert.deepEqual(standard.apply(next,null,{includeBulk:true}).db,next);
 const changed=structuredClone(next);changed.entries[0].selection.base_weight=999;
 assert.throws(()=>c.verifyPlan(db,changed));
 const archive=next.entries.find(e=>e.legacy_source?.raw);
 if(archive){const changed=structuredClone(next);changed.entries.find(e=>e.id===archive.id).legacy_source.raw.label='changed';assert.throws(()=>c.verifyPlan(db,changed));}
});
test('editorial examples and absence semantics survive cleanup',()=>{
 const db=standard.apply(require('../scripts/library-source.cjs').readSource().db,null,{includeBulk:true}).db;
 const has=(s,o)=>db.relations.some(r=>r.type?.endsWith('_has_property')&&r.subject?.lemma===s&&r.object?.lemma===o);
 for(const [s,o] of [['самолёт','медленный'],['шкаф','низкий'],['лимон','крупный'],['лимон','мелкий'],['лимон','большой'],['лимон','маленький'],['снег','мокрый']])assert.equal(has(s,o),false,s+' '+o);
 for(const [s,o] of [['лиса','хитрый'],['лимон','кислый'],['ёж','колючий'],['снег','белый'],['лёд','скользкий']])assert(has(s,o),s+' '+o);
 const bulk=require('../editorial/semantic-scope-bulk.json');
 assert(bulk.groups.filter(g=>g.type.endsWith("_has_property")).every(g=>g.subjects.length===1&&g.values.length===1));
});

test('publication permits exact retired projections only',()=>{
 const r={id:retired.id,type:retired.type,subject_id:retired.subject.id,object_id:retired.object.id,inverse_type:retired.inverse_type,provenance:retired.provenance};
 assert.deepEqual(c.verifyPublishedRelations({relations:[r]},{relations:[]}),{removed:1,added:0});
 assert.throws(()=>c.verifyPublishedRelations({relations:[{...r,object_id:'other'}]},{relations:[]}));
 assert.throws(()=>c.verifyPublishedRelations({relations:[{...r,provenance:{source:'manual'}}]},{relations:[]}));
 assert.throws(()=>c.verifyPublishedRelations({relations:[r]},{relations:[{...r,object_id:'other'}]}));
});
