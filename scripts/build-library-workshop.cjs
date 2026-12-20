#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const present=v=>v!==undefined&&v!==null&&v!==''&&(!(typeof v==='object')||Object.keys(v).length>0);
const word=e=>e.kind==='word';
const noun=e=>e.part_of_speech==='noun';
const language=(e,l)=>typeof e.translations?.[l]?.text==='string'&&e.translations[l].text.trim().length>0;
const variants=e=>(e.illustrations?.senses||[]).flatMap(s=>(s.variants||[]).map(v=>({sense_id:s.id, ...v})));
const state=(applicable,filled)=>!applicable?'na':filled?'filled':'missing';
function build(db,sha,{assetHash}={}){
 const ids=new Map(db.entries.map(e=>[e.id,e])), links=new Map(),frames=new Map();
 function associate(map,id,value){if(!ids.has(id))return; if(!map.has(id))map.set(id,[]);map.get(id).push(value);}
 for(const r of db.relations||[]){const member=new Set(Object.values(r).filter(x=>x&&typeof x==='object'&&typeof x.id==='string'&&ids.has(x.id)).map(x=>x.id));for(const id of member)associate(links,id,r);}
 for(const f of [...['speech_frame_candidates','speech_frames','grammar_frames'].flatMap(k=>Array.isArray(db[k])?db[k]:[])]){const member=new Set([f.verb_id,...(f.roles||[]).flatMap(r=>r.allowed_entry_ids||[])]);for(const id of member)associate(frames,id,f);}
 const details=[],rows=[];
 const facet=require('./semantic-scopes.cjs').facet;
 const facts=(v,key)=>(v.visual_observations?.facts||[]).some(f=>f.kind==='attribute'&&f.polarity==='present'&&f.status==='verified'&&ids.has(f.value_id)&&facet(ids.get(f.value_id))===key);
 const labels={categories:'Категории',pos:'Часть речи',images:'Иллюстрации',phonetics:'Фонетика',stress:'Ударение',syllables:'Слоговая структура',morphology:'Словоформы',plural:'Множественное число',diminutive:'Уменьшительная форма',relations:'Смысловые связи',grammar:'Грамматические модели',riddles:'Утверждённые загадки',en:'Английский',fr:'Французский',es:'Испанский',de:'Немецкий',color:'Цвет изображения',shape:'Форма изображения'};
 for(const e of db.entries){
  const v=variants(e),p=e.phonetic_tags?.data||{},m=e.morphology?.data||{},r=links.get(e.id)||[],f=frames.get(e.id)||[],rr=e.riddles||[];
  const hasForms=present(m.lexical_consensus?.forms)||present(m.approved_form_subset?.forms)||present(m.automatic_proposal?.forms)||present(e.machine_analysis?.morphology?.forms)||[m.plural_nominative,m.diminutive,m.genitive_singular].some(x=>typeof x==='string'&&x.length>0);
  const phon=p.sound_tokens?.length>0||e.machine_analysis?.phonetic?.sound_tokens?.length>0;
  const status={categories:state(word(e),e.categories?.length>0),pos:state(word(e),present(e.part_of_speech)),images:state(e.illustrations?.policy!=='text_only',v.length>0),phonetics:state(word(e),phon),stress:state(word(e),present(p.stress_syllable)||present(p.stress_positions)||present(p.stressed_vowel)),syllables:state(word(e),present(p.syllable_count)||present(e.syllable_structure)),morphology:state(['noun','verb','adjective','pronoun','numeral'].includes(e.part_of_speech)||!e.part_of_speech&&word(e),hasForms),plural:state(noun(e)&&m.plural_enabled!==false&&m.plural_nominative!==false,typeof m.plural_nominative==='string'||present(m.lexical_consensus?.forms?.nomn_plur)),diminutive:state(noun(e)&&m.diminutive_enabled!==false&&m.diminutive!==false,Boolean(require('./library-diminutive-policy.cjs').diminutive(e))),relations:state(word(e),r.length>0),grammar:state(e.part_of_speech==='verb',f.length>0||present(e.grammar_frames)||present(e.speech_frames)),riddles:state(noun(e),rr.some(x=>x.status==='accepted'||x.editorial_review?.status==='accepted')),color:state(v.length>0,v.some(x=>facts(x,'color'))),shape:state(v.length>0,v.some(x=>facts(x,'shape')))};
  for(const l of ['en','fr','es','de'])status[l]=state(word(e)&&e.language==='ru',language(e,l));
  // Existing data is shown even where the usual applicability rule excludes a field.
  if(rr.length&&rr.some(x=>x.status==='accepted'||x.editorial_review?.status==='accepted'))status.riddles='filled';
  const suggestions=require('./workshop-proposals.cjs').tasks(e,ids),review=suggestions.length;
  const file=crypto.createHash('sha256').update(e.id).digest('hex')+'.json';
  const pictureKeys=v.map(x=>[x.sense_id,x.id,assetHash?assetHash(x.src):null,x.src,x.picture_review?.decision||null,Boolean(x.visual_observations?.facts?.length)]);
  const family=m.name_variants;
  const labels=family?.map(x=>x.label);
  if(family)status.diminutive=family.some(x=>x.style==='affectionate')?'filled':'missing';
  if(!e.speech_name?.card_id||e.speech_name.card_id===e.id)
  rows.push({...(pictureKeys.length?{pictureKeys}:{}),id:e.id,lemma:family?e.speech_name.family:e.lemma,...(family?{aliases:labels}:{}),meaning:e.meaning??null,pos:e.part_of_speech??null,kind:e.kind,facet:e.part_of_speech==='adjective'?facet(e):null,alias:Boolean(e.same_lexical_meaning_as),weight:e.selection?.base_weight??null,categories:(e.categories||[]).map(x=>x.path),images:v.map(x=>({src:x.src,label:x.label??e.lemma})),status,review,...(review?{suggestions}:{}),relations:r.length,riddles:rr.length,translations:Object.fromEntries(['en','fr','es','de'].map(l=>[l,e.translations?.[l]?.text??null])),file});
  const familyForms=family?.map(x=>{
   if(!x.entry_id)return x;
   const source=ids.get(x.entry_id)?.morphology?.data;
   return {...x,forms:source?.lexical_consensus?.forms,form_profiles:source?.form_profiles};
  });
  details.push([file,{source_sha256:sha,entry:e,...(familyForms?{familyForms}:{}),relations:r,frames:f,asset_hashes:assetHash?Object.fromEntries(v.map(x=>[x.sense_id+'|'+x.id,assetHash(x.src)])):{}}]);
 }
 assert.equal(new Set(rows.map(r=>r.file)).size,rows.length);
 const appliedRequests=[...new Set(db.entries.flatMap(e=>[...variants(e).map(x=>x.picture_review?.request_id),...Object.values(e.workshop_decisions||{}).map(x=>x.request_id)]).filter(Boolean))];
 return {catalog:{version:1,appliedRequests,source_sha256:sha,labels,rows,review_queue:db.review_queue||[],generated_at:new Date().toISOString()},details};
}
if(require.main===module){
 const out=process.argv[2];if(!out)throw Error('Output directory required');
 const {db,sha256}=require('./library-source.cjs').readSource(),b=build(db,sha256,{assetHash:src=>{const base=require('./library-import.cjs').assetRoot(src,path.resolve(__dirname,'../public'));return crypto.createHash('sha256').update(fs.readFileSync(path.join(base,src))).digest('hex')}});
 fs.mkdirSync(path.join(out,'entries'),{recursive:true});
 for(const [file,row] of b.details)fs.writeFileSync(path.join(out,'entries',file),JSON.stringify(row));
 fs.writeFileSync(path.join(out,'catalog.json'),JSON.stringify(b.catalog));
 console.log('Workshop: '+b.catalog.rows.length+' canonical entries, '+sha256);
}
module.exports={build,present};
