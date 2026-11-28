'use strict';
// Lexical possibilities, typical facts and image-specific observations are independent.
const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const relationFields={possibly_has_property:'possibleAttributes',typically_has_property:'typicalAttributes',possibly_does:'possibleActions',typically_does:'typicalActions',typical_voice:'voices'};
const facets={'Цвета':'color','Размер и величина':'size','Форма':'shape','Температура':'temperature','Материал':'material','Осязательные свойства':'texture','Состояние':'physical_state','Характер и настроение':'character_or_emotion','Возраст и время':'age_or_time','Принадлежность и назначение':'affiliation_or_purpose','Количество и сравнение':'quantity_or_comparison','Свойства':'other','Вкус и запах':'taste_or_smell'};
const taste=new Set(['сладкий','кислый','солёный','горький','вкусный','невкусный','пресный','острый','терпкий']);
const smell=new Set(['душистый','ароматный','пахучий','вонючий']);
const emotions=new Set(['весёлый','грустный','сердитый','спокойный','испуганный','удивлённый','радостный','злой']);
function pos(e){return e?.part_of_speech||e?.legacy_source?.raw?.part_of_speech;}
function facet(e){
 const paths=(e?.categories||[]).map(c=>c.path);
 const f=[...new Set(paths.filter(p=>p.startsWith('Признаки/')).map(p=>facets[p.split('/')[1]]).filter(Boolean))];
 if(f.includes('taste_or_smell'))return taste.has(e.lemma)?'taste':smell.has(e.lemma)?'smell':'taste_or_smell';
 if(f.includes('character_or_emotion'))return emotions.has(e.lemma)?'emotion':'character_or_emotion';
 return f.length===1?f[0]:'other';
}
function allowedValue(e,kind){return e&&e.kind==='word'&&!e.same_lexical_meaning_as&&(kind==='attribute'?pos(e)==='adjective':pos(e)==='verb');}
function validate(db,{assetPath}={}){
 const entries=new Map(db.entries.map(e=>[e.id,e]));
 for(const r of db.relations){
  if(!relationFields[r.type]||r.type==='typically_has_property')continue; // retain all legacy typical edges unchanged
  const a=entries.get(r.subject?.id),b=entries.get(r.object?.id);
  assert(a&&a.kind==='word'&&!a.same_lexical_meaning_as&&allowedValue(b,r.type==='possibly_has_property'?'attribute':'action'),'Invalid scoped semantic endpoints '+r.id);
 }
 for(const e of db.entries)for(const s of e.illustrations?.senses||[])for(const v of s.variants||[]){
  const data=v.visual_observations;if(data===undefined)continue;
  assert(data&&typeof data==='object'&&!Array.isArray(data),'Invalid visual observations '+v.id);
  assert.equal(data.version,1);assert(/^[a-f0-9]{64}$/.test(data.asset_sha256||''),'Exact artwork hash required '+v.id);
  if(assetPath){const bytes=fs.readFileSync(assetPath(v.src));assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),data.asset_sha256,'Artwork changed; re-review '+v.id);}
  assert(Array.isArray(data.facts));const seen=new Set();
  for(const f of data.facts){
   assert(['attribute','action'].includes(f.kind)&&allowedValue(entries.get(f.value_id),f.kind),'Invalid visual value '+v.id);
   assert(['present','absent'].includes(f.polarity),'Explicit polarity required');
   assert(['suggested','verified'].includes(f.status),'Invalid observation review status');
   assert(['visual_editorial','visual_machine_checked'].includes(f.source),'Observation must originate from artwork review');
   assert.equal(f.subject,'depicted_object','Only describe main depicted object, not background');
   assert(typeof f.value_id==='string'&&!seen.has(f.kind+'|'+f.value_id),'Duplicate/contradictory observation '+v.id);seen.add(f.kind+'|'+f.value_id);
   assert(f.status!=='verified'||f.usable_for_generation===true,'Verified observation must explicitly allow generation');
   assert(f.status!=='suggested'||f.usable_for_generation===false,'Unreviewed observation cannot be used');
  }
 }
}
function build(db){
 const entries=new Map(db.entries.map(e=>[e.id,e])),byWord=new Map();
 for(const r of db.relations){
  const key=relationFields[r.type];if(!key||r.approval?.status!=='verified'||r.approval?.usable_for_generation!==true)continue;
  const a=entries.get(r.subject?.id),b=entries.get(r.object?.id);const kind=key.endsWith('Attributes')?'attribute':'action';
  if(!a||a.same_lexical_meaning_as||!allowedValue(b,kind))continue;
  if(!byWord.has(a.id))byWord.set(a.id,{});
  const out=byWord.get(a.id),value={id:b.id,label:b.lemma,...(kind==='attribute'?{facet:facet(b)}:{})};
  (out[key]??=[]).push(value);
 }
 return {byWord,variant(v){const facts=(v.visual_observations?.facts||[]).filter(f=>f.status==='verified'&&f.usable_for_generation===true).map(f=>{const e=entries.get(f.value_id);return {kind:f.kind,id:e.id,label:e.lemma,polarity:f.polarity,...(f.kind==='attribute'?{facet:facet(e)}:{})};});return facts.length?facts:undefined;}};
}
module.exports={facet,validate,build,relationFields};
