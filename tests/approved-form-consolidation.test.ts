import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {learningPool,initialLearning} from '../src/learning.ts';
const require=createRequire(import.meta.url);
const {db}=require('../scripts/library-source.cjs').readSource();
const decisions=require('../editorial/approved-form-consolidation-20261207.json').pairs;
const published=JSON.parse(fs.readFileSync('public/library.json','utf8'));
test('author-approved forms preserve IDs, pictures and own material, not separate lexical identities',()=>{
 for(const r of decisions){
  const source=db.entries.find((e:any)=>e.id===r.form_id),target=db.entries.find((e:any)=>e.id===r.target_id);
  assert(source&&target);
  assert.equal(source.same_lexical_meaning_as,target.id);
  assert(!target.same_lexical_meaning_as);
  const alias=published.find((e:any)=>e.id===source.id),base=published.find((e:any)=>e.id===target.id);
  assert(alias&&base,'Missing runtime record '+r.form_label);
  assert.equal(alias.aliasOf,target.id);assert.equal(alias.weight,0);
  assert.equal(base.formMaterials[r.form_label]?.sourceId,source.id);
  assert.equal(base.formMaterials[r.form_label]?.weight,source.selection.base_weight);
  for(const sense of source.illustrations.senses)for(const v of sense.variants)assert(base.formMaterials[r.form_label].variants.some((x:any)=>x.src===v.src),'Lost form artwork '+v.src);
  if(r.form_label==='фонарик')assert.equal(base.formMaterials[r.form_label].diminutiveImageAllowed,false);
 }
});
test('unrelated lexical identities and seahorse remain distinct',()=>{
 for(const label of ['морской конёк','пирамидка','лисичка','ель','ёлка','лампа','лампочка','глазок','цепочка']){
  const rows=db.entries.filter((e:any)=>e.lemma===label);assert(rows.length,label);assert(rows.some((e:any)=>!e.same_lexical_meaning_as),label);
 }
 const raven=db.entries.find((e:any)=>e.lemma==='ворон');assert(!raven.categories.some((c:any)=>c.path.endsWith('/Самки')));
 const eye=db.entries.find((e:any)=>e.lemma==='глаз');assert.equal(eye.morphology.data.diminutive,'глазик');
});
