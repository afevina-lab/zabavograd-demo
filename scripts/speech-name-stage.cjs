'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {validateSoundData}=require('./library-phonetic-review.cjs');
const norm=s=>s.normalize('NFC').toLocaleLowerCase('ru').replaceAll('ё','е');
function stage(db,file){
 const report=JSON.parse(fs.readFileSync(file,'utf8')),created=[],reused=[],skipped=[],seen=new Set();
 const originalIds=new Set(db.entries.map(e=>e.id));
 for(const row of report.entries){
  const key=[row.family,row.gender,row.lemma].join('|');assert(!seen.has(key),'Duplicate name variant');seen.add(key);
  const proper=db.entries.filter(e=>e.language==='ru'&&norm(e.lemma)===norm(row.lemma)&&!e.same_lexical_meaning_as&&(e.is_proper_noun||e.speech_name||e.part_of_speech==='proper_noun'||e.morphology?.data?.lexical_consensus?.grammemes?.includes('Name')));
  const genderOf=e=>e.speech_name?.gender||e.morphology?.data?.lexical_consensus?.features?.gender||({'м':'masc','ж':'femn'}[e.morphology?.data?.gender]);
  const matching=proper.filter(e=>genderOf(e)===row.gender&&(!e.speech_name||e.speech_name.family===row.family));
  if(matching.length>1||proper.some(e=>!genderOf(e))){skipped.push({name:row.lemma,family:row.family,reason:'ambiguous_existing_name'});continue;}
  const profiles={};for(const [role,p] of Object.entries(row.profiles)){try{assert.equal(p.form_label,row.forms[role]);validateSoundData(p);profiles[role]=p;}catch(err){skipped.push({name:row.lemma,role,reason:err.message});}}
  if(!profiles.nomn_sing)continue;
  const meta={family:row.family,gender:row.gender,style:row.style,usage:'child_speech_participant'};
  if(matching.length===1){
   const e=matching[0];if(e.editorial?.disputed||['disputed','rejected'].includes(e.editorial?.status)||e.illustrations?.senses?.length>1||e.part_of_speech!=='noun'){skipped.push({name:row.lemma,reason:'protected_existing_sense'});continue;}
   // Existing names are reused only when their admitted grammar matches.
   const g=require('./library-generation-data.cjs').generationData(e);
   if(g.forms.nomn_sing!==row.lemma||Object.entries(row.forms).some(([k,v])=>g.forms[k]&&g.forms[k]!==v)){skipped.push({name:row.lemma,reason:'existing_grammar_conflict'});continue;}
   e.speech_name=meta;const m=e.morphology.data;m.form_profiles??={};
   for(const [role,p] of Object.entries(profiles))if(!m.form_profiles[role]&&g.forms[role]===p.form_label)m.form_profiles[role]=p;
   reused.push(e.id);continue;
  }
  // An unrelated common noun (Роза, Лев) is a distinct meaning.
  const id='ru-speech-name-'+crypto.createHash('sha256').update(key).digest('hex').slice(0,24);
  assert(!originalIds.has(id)&&!db.entries.some(e=>e.id===id),'Name ID collision');
  db.entries.push({id,lemma:row.lemma,meaning:row.gender==='masc'?'Мужское личное имя':'Женское личное имя',language:'ru',kind:'word',part_of_speech:'noun',is_proper_noun:true,speech_name:meta,lexical_eligible_by_default:false,categories:[],selection:{base_weight:0,scope:'general',weight_source:'editorial_speech_names'},morphology:{status:'filled',data:{lexical_consensus:{status:'machine_checked',source:row.morphology_source,part_of_speech:'noun',features:{gender:row.gender,animacy:'anim',number_class:'singular_only'},surface_features:{number:'sing',case:'nomn'},grammemes:['NOUN','Name','anim',row.gender,'sing'],forms:row.forms},form_profiles:profiles}},phonetic_tags:{status:'automatic_candidate_needs_review',data:profiles.nomn_sing},illustrations:{policy:'no_illustration_required',planned_variants:0,art_status:'not_assigned',senses:[]},legacy_source:null,editorial:{source:'independent_editorial_speech_names',status:'verified',note:'Имя для речевых конструкций; падежные формы внутри записи, не отдельные слова.'}});
  created.push(id);
 }
 const summary={requested:report.requested,prepared:report.prepared,created:created.length,reused:reused.length,profiles:report.stats.profiles,skipped:skipped.length,created_ids:created,reused_ids:reused,issues:skipped};
 console.log(JSON.stringify({speech_names:{...summary,created_ids:undefined,reused_ids:undefined,issues:undefined}}));return summary;
}
module.exports={stage};
