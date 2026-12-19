'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),store=require('./library-store.cjs');
const current=store.load(require('./library-source.cjs').resolveSource().path),db=structuredClone(current.db);
const packet=require('../editorial/approved-final-category-decisions-20261211.json');
const paths=new Set(db.categories.map(c=>c.path));
function ensure(path){if(paths.has(path))return;const parts=path.split('/');assert(parts.length>1,'Unknown root '+path);const parents=parts.slice(0,-1).map((_,i)=>parts.slice(0,i+1).join('/'));parents.forEach(ensure);db.categories.push({path,parent_paths:parents});paths.add(path);}
const removed=[],classified=[],created=[],review=[],quarantined=[];
const initialEntries=new Map(db.entries.map(e=>[e.id,e]));
const internal=p=>['Расширенный словарь','Обобщающие понятия','Математические представления'].includes(p.split('/')[0])||p.includes('/Вспомогательные')||p.includes('/Игровые понятия')||p.includes('/Спортивные занятия')||p.includes('/Безопасность');
function refers(value,id){if(typeof value==='string')return value===id;if(Array.isArray(value))return value.some(v=>refers(v,id));return value&&typeof value==='object'&&Object.values(value).some(v=>refers(v,id));}
function protectedRefs(e){const {entries,...top}=db;return refers(top,e.id)||db.entries.some(x=>x.id!==e.id&&refers(x,e.id));}
function media(e){return e.legacy_source?.raw||e.illustrations?.senses?.some(s=>s.variants?.length)||e.riddles?.length;}
const independent=e=>!e.same_lexical_meaning_as&&!e.editorial?.disputed&&!['disputed','rejected'].includes(e.editorial?.status);
for(const row of packet.rows){
 const e=initialEntries.get(row.id);if(!e){if(!row.remove)review.push({id:row.id,lemma:row.lemma,reason:'approved_id_absent_in_current_source'});continue;}
 assert.equal(e.lemma,row.lemma);assert(e.id.startsWith('candidate-lex-'),'Only approved imported candidates');
 if(row.remove){
  if(media(e)||protectedRefs(e)){review.push({id:e.id,lemma:e.lemma,reason:'protected_reference_or_media_on_removal'});continue;}
  db.entries=db.entries.filter(x=>x.id!==e.id);removed.push({id:e.id,lemma:e.lemma});continue;
 }
 if(e.categories.length){review.push({id:e.id,lemma:e.lemma,reason:'already_classified_since_review'});continue;}
 row.senses.forEach(s=>s.categories.forEach(ensure));
 const peers=db.entries.filter(x=>x.id!==e.id&&x.lemma===e.lemma&&independent(x));
 // An existing record may represent one of these meanings. Never silently create a duplicate.
 const canSplit=row.senses.length>1&&!peers.length&&!media(e)&&!protectedRefs(e);
 if(row.senses.length>1&&!canSplit){
  review.push({id:e.id,lemma:e.lemma,reason:'existing_sense_or_protected_references',peers:peers.map(x=>({id:x.id,meaning:x.meaning,categories:x.categories})),approved_senses:row.senses});
  // Classify the unresolved imported spelling internally, not as any specific public sense.
  const path='Расширенный словарь/Многозначные слова';ensure(path);
  e.categories=[{path,default_selection:false}];e.editorial={...e.editorial,approved_sense_plan:row.senses};continue;
 }
 const prior=structuredClone(e);
 // The approved split does not approve old sense-unspecific translations and semantic proposals.
 if(canSplit){
  const fields=['translations','translation_candidates','external_linguistic_proposals','semantic_review_proposals'];
  const archived=Object.fromEntries(fields.filter(k=>Object.hasOwn(prior,k)).map(k=>[k,prior[k]]));
  if(Object.keys(archived).length)quarantined.push({id:e.id,lemma:e.lemma,reason:'ambiguous_prior_sense',fields:archived});
  for(const k of fields)delete e[k];
  e.editorial={...e.editorial,previous_unspecified_sense:archived};
 }
 for(let i=0;i<row.senses.length;i++){
  const s=row.senses[i],target=i===0?e:structuredClone(e);
  if(i>0){
   target.id='sense-'+crypto.createHash('sha256').update(e.id+'\0'+s.meaning).digest('hex').slice(0,24);
   assert(!db.entries.some(x=>x.id===target.id),'Sense ID collision');
   target.illustrations={policy:'illustration_planned',planned_variants:1,art_status:'not_assigned',senses:[]};
   delete target.editorial.previous_unspecified_sense;
   target.editorial.parent_candidate_id=e.id;db.entries.push(target);created.push({id:target.id,lemma:target.lemma,meaning:s.meaning});
  }
  target.meaning=s.meaning;
  target.categories=s.categories.map(path=>({path,default_selection:!internal(path)&&!s.categories.includes('Обобщающие понятия'),typicality:'typical',typicality_origin:{revision:'approved-final-category-20261211',method:'user_approved_sense_classification'}}));
  target.editorial={...target.editorial,category_review:'approved',category_review_date:packet.approved};
  if(s.categories.some(internal)&&s.categories.every(internal)||s.categories.includes('Обобщающие понятия'))target.lexical_eligible_by_default=false;
  else target.lexical_eligible_by_default=true;
  if(canSplit){
   // Shared lemma paradigms are not guaranteed to agree by meaning. Preserve the original paradigm as a review record.
   if(i===0)target.editorial.previous_unspecified_morphology=structuredClone(prior.morphology);
   target.morphology={status:'pending_automatic_analysis',data:{}};
   delete target.machine_analysis?.morphology;
   if(target.metadata_completion)target.metadata_completion.forms='pending_automatic_analysis';
   // Only stress-dependent homographs need a different phonetic analysis.
   if(row.lemma==='орган'){
    const tokens=i===0?['о','р','г','а','н']:['а','р','г','а','н'],stress=i===0?1:2;
    target.phonetic_tags={status:'automatic_candidate_needs_review',data:{sound_tokens:tokens,syllable_count:2,stress_syllable:stress,stressed_vowel:tokens.filter(t=>['а','о'].includes(t))[stress-1],automatic_proposal:{source:'editorial_sense_specific_stress',status:'suggested',accented:i===0?'о+рган':'орга+н',usable_for_automatic_target_selection:'only_letter_aligned_and_not_before_soft_consonant'}}};
    delete target.machine_analysis?.phonetic;
   }
  }
  classified.push({id:target.id,lemma:target.lemma,meaning:s.meaning,categories:s.categories});
 }
}
const remaining=db.entries.filter(e=>e.kind==='word'&&e.language==='ru'&&independent(e)&&!e.categories.length).map(e=>({id:e.id,lemma:e.lemma}));
assert.deepEqual(db.relations,current.db.relations);
assert.deepEqual(db.speech_frames,current.db.speech_frames);
require('./check-library-v2.cjs').checkLibrary(db);
const manifest=store.create(process.argv[2],db);
const result={source:current.source_sha256,result:manifest.source_sha256,removed,classified,created,review,quarantined,remaining,entriesBefore:current.db.entries.length,entriesAfter:db.entries.length};
fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');
console.log('FINAL_CATEGORIES '+JSON.stringify({removed:removed.length,classified:classified.length,created:created.length,review:review.length,remaining:remaining.length,entriesBefore:result.entriesBefore,entriesAfter:result.entriesAfter}));
