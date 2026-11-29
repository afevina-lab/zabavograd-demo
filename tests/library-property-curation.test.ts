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

});
test('curated plan preserves other data and is idempotent',()=>{
 const db=require('../scripts/library-source.cjs').readSource().db;
 const next=standard.apply(db,null,{includeBulk:true}).db;
 assert.deepEqual(next.entries.map(e=>e.id),db.entries.map(e=>e.id));
 assert.deepEqual(standard.apply(next,null,{includeBulk:true}).db,next);

});
test('editorial examples and absence semantics survive cleanup',()=>{
 const db=standard.apply(require('../scripts/library-source.cjs').readSource().db,null,{includeBulk:true}).db;
 const has=(s,o)=>db.relations.some(r=>r.type?.endsWith('_has_property')&&r.subject?.lemma===s&&r.object?.lemma===o);
 for(const [s,o] of [['самолёт','медленный'],['шкаф','низкий'],['лимон','крупный'],['лимон','мелкий'],['лимон','большой'],['лимон','маленький'],['снег','мокрый']])assert.equal(has(s,o),false,s+' '+o);
 for(const [s,o] of [['лиса','хитрый'],['лимон','кислый'],['ёж','колючий'],['снег','белый'],['лёд','скользкий']])assert(has(s,o),s+' '+o);
 const bulk=require('../editorial/semantic-scope-bulk.json');
 assert(bulk.groups.filter(g=>g.type.endsWith("_has_property")).every(g=>g.subjects.length===1&&g.values.length===1));
});
