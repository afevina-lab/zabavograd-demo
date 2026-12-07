#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const store=require('../../scripts/library-store.cjs'),source=require('../../scripts/library-source.cjs'),writer=require('../../scripts/library-analysis-writer.cjs');
const [dest,reportFile]=process.argv.slice(2);assert(dest&&reportFile);
console.log('Consolidating approved forms for the current checked-out revision');
const cur=store.load(source.resolveSource().path),db=structuredClone(cur.db),original=cur.db;
const approved=require('../approved-form-consolidation-20261207.json');
const by=new Map(db.entries.map(e=>[e.id,e])),redirect=new Map();
const report={version:1,source_sha256:cur.source_sha256,approved:approved.pairs,applied:[],relation_changes:[],inactive_proposals:[],other_changes:[],limitations:[]};
const save=()=>fs.writeFileSync(reportFile,JSON.stringify(report,null,2)+'\n');
const metadata=e=>(e.morphology.data??={});
const normalized=x=>String(x??'').normalize('NFC').toLowerCase().replace(/\u0301/g,'');
const ensure=(e,k)=>{if(!e[k])e[k]={};return e[k]};
const formImages=e=>e.illustrations.senses.flatMap(s=>s.variants.map(v=>({id:v.id,src:v.src})));
for(const row of approved.pairs){
 const t=by.get(row.target_id),f=by.get(row.form_id);
 assert(t&&f&&t.language==='ru'&&f.language==='ru'&&t.kind==='word'&&f.kind==='word','Missing approved word');
 assert.equal(t.lemma,row.target_label);assert.equal(f.lemma,row.form_label);
 assert.equal(t.meaning??null,row.target_meaning??null);assert.equal(f.meaning??null,row.form_meaning??null);
 assert(!t.same_lexical_meaning_as&&(!f.same_lexical_meaning_as||f.same_lexical_meaning_as===t.id),'Conflicting previous alias');
 assert(!redirect.has(f.id)&&f.id!==t.id,'Conflicting mapping');
 redirect.set(f.id,t.id);
 f.same_lexical_meaning_as=t.id;
 f.consolidated_form={role:row.role,target_id:t.id,diminutive_image_allowed:row.diminutive_image_allowed,decision:'author_approved_20261207'};
 const m=metadata(t);
 const field=row.role==='plural'?'plural_nominative':row.role==='diminutive'?'diminutive':row.role==='singular'?'count_one':null;
 if(field){
  m[field]=f.lemma;
  (m.form_reviews??={})[row.role==='plural'?'nomn_plur':row.role==='singular'?'nomn_sing':'diminutive']={status:'verified',source:'author_approved_20261207'};
 }
 // A merged source is still immutable and addressable. Preserve its own metrics, 
 // phonetics, translations, pictures, morphology and legacy archive on its original ID.
 const formRoles=ensure(m,'consolidated_forms');
 formRoles[f.id]={label:f.lemma,role:row.role,diminutive_image_allowed:row.diminutive_image_allowed,source_id:f.id};
 for(const c of f.categories){if(!t.categories.some(a=>a.path===c.path))t.categories.push(structuredClone(c))}
 if(!t.part_of_speech&&f.part_of_speech)t.part_of_speech=f.part_of_speech;
 // Variant artwork for truly interchangeable naming only. Number and diminutive pictures
 // are not added to the singular image pool.
 if(row.role==='alternative'&&f.illustrations.senses.length){
  if(t.illustrations.senses.length<=1&&f.illustrations.senses.length===1){
   const s=f.illustrations.senses[0];
   if(!t.illustrations.senses.length)t.illustrations.senses.push({id:t.id+'-consolidated-sense',word_id:t.id,label:t.lemma,meaning:t.meaning??t.lemma,variants:[]});
   const target=t.illustrations.senses[0];
   for(const v of s.variants)if(!target.variants.some(a=>a.src===v.src))target.variants.push(structuredClone(v));
   if(target.variants.length)t.illustrations.art_status='assigned';
  }else report.limitations.push({type:'multiple_senses_alternative_images_not_copied',id:t.id,source:f.id});
 }
 report.applied.push({target:t.id,source:f.id,role:row.role,label:f.lemma,images:formImages(f),own_weight:f.selection?.base_weight});
}
assert([...redirect.values()].every(id=>!redirect.has(id)),'Alias chain');
const eye=db.entries.filter(e=>e.lemma==='глаз'&&e.kind==='word'&&e.language==='ru');
assert.equal(eye.length,1,'Ambiguous eye');
const eyeM=metadata(eye[0]);eyeM.diminutive='глазик';(eyeM.form_reviews??={}).diminutive={status:'verified',source:'author_approved_20261207'};
report.other_changes.push({id:eye[0].id,field:'diminutive',value:'глазик'});
const raven=db.entries.filter(e=>e.lemma==='ворон'&&e.language==='ru'&&e.kind==='word');
assert.equal(raven.length,1,'Ambiguous raven');
const rv=raven[0],beforeCat=structuredClone(rv.categories);
rv.categories=rv.categories.filter(c=>c.path!=='Животный мир/Вспомогательные/Самки');
if(JSON.stringify(rv.categories)!==JSON.stringify(beforeCat))report.other_changes.push({id:rv.id,field:'categories',before:beforeCat,after:rv.categories});
const crow=db.entries.filter(e=>e.lemma==='ворона'&&e.language==='ru'&&e.kind==='word');
assert.equal(crow.length,1,'Ambiguous crow');
const removedRelationRecords=[];
const endpoints=['child','parent','subject','object','male','female','adult','offspring'];
const semanticPolicy=require('../../scripts/semantic-review.cjs');
for(const r of db.relations){
 const old=structuredClone(r);
 if(r.type==='animal_family'){
  const roles=['male','female','adult'];
  const hasRaven=roles.some(k=>r[k]?.id===rv.id),hasCrow=roles.some(k=>r[k]?.id===crow[0].id);
  if(hasRaven&&hasCrow){
   // Species are not male/female of one another. Do not invent a missing counterpart.
   for(const k of roles)if(r[k]?.id===rv.id)r[k]=null;
   report.relation_changes.push({reason:'incorrect_raven_crow_family',before:old,after:structuredClone(r)});
  }
 }
 for(const k of endpoints)if(redirect.has(r[k]?.id)){
  const target=by.get(redirect.get(r[k].id));
  r[k]={...r[k],id:target.id,lemma:target.lemma,...(Object.hasOwn(r[k],'meaning')?{meaning:target.meaning??null}:{})};
 }
 if(JSON.stringify(r)!==JSON.stringify(old)&&!report.relation_changes.some(x=>x.before.id===r.id))report.relation_changes.push({reason:'redirect_form_reference',before:old,after:structuredClone(r)});
}
const relationKey=r=>{
 const a=r.subject?.id||r.child?.id,b=r.object?.id||r.parent?.id;
 if(!a||!b)return null;
 const pp=semanticPolicy.relationPolicy(r.type);
 return [r.type,...(pp?.symmetric?[a,b].sort():[a,b])].join('|');
};
const seen=new Map();
db.relations=db.relations.filter(r=>{
 const a=r.subject?.id||r.child?.id,b=r.object?.id||r.parent?.id,key=relationKey(r);
 if(a&&a===b){removedRelationRecords.push({reason:'self_edge_after_consolidation',relation:r});return false}
 if(key&&seen.has(key)){
  // Do not discard differing substantive records automatically. Only merge if
  // both edges have the same generation eligibility; preserve complete originals in report.
  const prev=seen.get(key);
  const review=x=>JSON.stringify([x.approval??null,x.characteristicness??null,x.status??null]);
  if(review(prev)!==review(r))throw Error('Conflicting semantic edges '+key);
  removedRelationRecords.push({reason:'duplicate_redirected_edge',relation:r,retained_id:prev.id});return false;
 }
 if(key)seen.set(key,r);return true;
});
report.removed_redundant_relations=removedRelationRecords;
for(const e of db.entries){
 const proposals=e.external_linguistic_proposals;
 if(!proposals)continue;
 // Suggested external proposals are not verified facts. Preserve originals in
 // the source and report, rather than fabricating a newly validated dictionary match.
 const inactive=proposals.filter(p=>redirect.has(e.id)||redirect.has(p.object_id));
 if(!inactive.length)continue;
 e.external_linguistic_proposals=proposals.filter(p=>!inactive.includes(p));
 if(!e.external_linguistic_proposals.length)delete e.external_linguistic_proposals;
 e.consolidation_inactive_external_proposals=[...(e.consolidation_inactive_external_proposals||[]),...inactive];
 report.inactive_proposals.push({id:e.id,count:inactive.length,proposals:inactive});
}
const kite=db.entries.filter(e=>e.lemma==='змей'&&e.language==='ru'&&e.kind==='word');
if(kite.length===1&&!kite[0].meaning&&!kite[0].categories.length&&!formImages(kite[0]).length){
 const e=kite[0],p='Игры, творчество и увлечения/Игрушки';
 const references=db.relations.filter(r=>endpoints.some(k=>r[k]?.id===e.id));
 if(!references.length&&db.categories.some(c=>c.path===p)){
  e.meaning='воздушный змей';e.categories.push({path:p,default_selection:true,typicality:'typical'});
  report.other_changes.push({id:e.id,field:'meaning',value:e.meaning});
 }else report.limitations.push({type:'kite_meaning_requires_review_of_existing_relations',id:e.id,relations:references});
}else report.limitations.push({type:'kite_meaning_requires_review',ids:kite.map(e=>e.id)});
const artPaths=fs.existsSync('public/assets/words')?fs.readdirSync('public/assets/words').filter(f=>/фонар|fonar|lantern|flashlight/i.test(f)):[];report.flashlight_candidate_paths=artPaths;
const flashlight=by.get(approved.pairs.find(p=>p.form_label==='фонарик').form_id);
report.flashlight_existing_images=formImages(flashlight);
if(!report.flashlight_existing_images.length)report.limitations.push({type:'flashlight_missing_verified_image_binding',candidate_paths:artPaths});
const marine=db.entries.filter(e=>e.lemma==='морской конёк');
for(const e of marine)assert.deepEqual(e,original.entries.find(x=>x.id===e.id),'Marine seahorse changed');
report.marine_seahorse=marine.map(e=>({id:e.id,images:formImages(e)}));
const protectedLabels=['пирамидка','пирамида','лисичка','лиса','глазок','ель','ёлка','лампа','лампочка','цепь','цепочка','он','она','оно','они','его','её','их','морской конёк'];
for(const e of db.entries.filter(e=>protectedLabels.includes(e.lemma)||e.lemma==='иголка'&&e.meaning==='иголка хвойного растения')){
 assert.equal(e.same_lexical_meaning_as,original.entries.find(x=>x.id===e.id).same_lexical_meaning_as,'Protected sense consolidated '+e.id);
}
assert.deepEqual(db.entries.map(e=>e.id),original.entries.map(e=>e.id));
for(const e of db.entries){
 const old=original.entries.find(x=>x.id===e.id);
 assert.deepEqual(e.legacy_source,old.legacy_source,'Legacy archive altered '+e.id);
 for(const v of formImages(old))assert(formImages(e).some(x=>x.id===v.id&&x.src===v.src),'Source image lost '+e.id);
}
// Unclassified imported nouns are a deliberate editorial queue, not fabricated themes.
// Preserve exact IDs; report the missing coverage and prevent them from entering thematic exercises.
report.unclassified_imports=db.entries.filter(e=>!e.categories.length).map(e=>{
 assert(/^candidate-lex-[a-f0-9]{24}$/.test(e.id)&&e.editorial?.source==='aoa-lexical-candidates-20261207'&&e.lexical_eligible_by_default===false&&e.illustrations.senses.length===0,'Unexpected unclassified source record '+e.id);
 return {id:e.id,lemma:e.lemma,part_of_speech:e.part_of_speech};
});
report.summary={unclassified_imports:report.unclassified_imports.length,active_lexical_records_before:original.entries.filter(e=>!e.same_lexical_meaning_as).length,active_lexical_records_after:db.entries.filter(e=>!e.same_lexical_meaning_as).length,consolidated:redirect.size,relations_redirected:report.relation_changes.length,redundant_relations_archived:removedRelationRecords.length};
save();
report.stage=writer.stageVerified(cur,db,dest,{changed:redirect.size+report.other_changes.length});
save();console.log(JSON.stringify(report.summary,null,2));
