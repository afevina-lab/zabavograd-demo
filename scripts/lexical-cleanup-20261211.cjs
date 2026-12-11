'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),store=require('./library-store.cjs');
const current=store.load(require('./library-source.cjs').resolveSource().path),db=structuredClone(current.db);
const exclusions=new Set(require('../editorial/lexical-exclusions.json').lemmas),norm=x=>String(x).normalize('NFC').toLocaleLowerCase('ru').replace(/\u0301/g,'');
const seed=require('../editorial/lexical-cleanup-categories-20261211.json'),removed=[],blocked=[],classified=[],skipped=[];
const paths=new Set(db.categories.map(c=>c.path));
for(const [path,parent] of [['Человек/Общение и отношения/Речевой этикет','Человек/Общение и отношения'],['Расширенный словарь/Названия действий и процессов','Расширенный словарь'],['Расширенный словарь/Речь, чтение и письменность','Расширенный словарь'],['Расширенный словарь/Медиа и информация','Расширенный словарь']]){
 if(!paths.has(path)){assert(paths.has(parent));db.categories.push({path,parent_paths:parent.split('/').map((_,i)=>parent.split('/').slice(0,i+1).join('/'))});paths.add(path);}
}
const targets=db.entries.filter(e=>e.language==='ru'&&e.kind==='word'&&exclusions.has(norm(e.lemma)));
function refers(value,id){if(typeof value==='string')return value===id;if(Array.isArray(value))return value.some(v=>refers(v,id));return value&&typeof value==='object'&&Object.values(value).some(v=>refers(v,id));}
const {entries,...top}=db;
for(const e of targets){
 if(!e.id.startsWith('candidate-lex-')||e.legacy_source?.raw||e.illustrations?.senses?.some(s=>s.variants?.length)||e.riddles?.length){blocked.push({id:e.id,lemma:e.lemma,reason:'protected_record'});continue;}
 // Only remove unapproved proposals to deleted entries. Do not silently erase any approved fact, riddle, frame or alias.
 const otherTop=Object.fromEntries(Object.entries(top).filter(([k])=>k!=='categories'));
 const references=db.entries.filter(x=>x.id!==e.id&&refers(Object.fromEntries(Object.entries(x).filter(([k])=>!['external_linguistic_proposals','semantic_review_proposals'].includes(k))),e.id));
 if(refers(otherTop,e.id)||references.length){blocked.push({id:e.id,lemma:e.lemma,reason:'protected_reference',entries:references.map(x=>x.id)});continue;}
 for(const x of db.entries){
  for(const field of ['external_linguistic_proposals','semantic_review_proposals'])if(Array.isArray(x[field])){x[field]=x[field].filter(p=>!refers(p,e.id));if(!x[field].length)delete x[field];}
 }
 db.entries=db.entries.filter(x=>x.id!==e.id);removed.push({id:e.id,lemma:e.lemma});
}
const byId=new Map(db.entries.map(e=>[e.id,e]));
for(const row of seed.rows){
 const e=byId.get(row.id);
 assert(paths.has(row.path),'Unknown category: '+row.path);
 if(!e||e.lemma!==row.lemma||e.categories.length||e.editorial?.disputed||e.same_lexical_meaning_as){skipped.push(row);continue;}
 const hidden=row.path.startsWith('Расширенный словарь')||row.path==='Обобщающие понятия'||row.path.includes('/Вспомогательные')||row.path.includes('/Игровые понятия')||row.path.includes('/Спортивные занятия');
 e.categories=[{path:row.path,default_selection:!hidden,typicality:'typical',typicality_origin:{revision:'lexical-cleanup-20261211',method:'exact_candidate_lemma_classification'}}];
 // Retain original pedagogical eligibility policy. Classification alone must not enable an unreviewed item.
 classified.push({...row,hidden});
}
const remain=db.entries.filter(e=>e.kind==='word'&&e.language==='ru'&&!e.same_lexical_meaning_as&&!e.editorial?.disputed&&!['disputed','rejected'].includes(e.editorial?.status)&&!e.categories.length).map(e=>({id:e.id,lemma:e.lemma,meaning:e.meaning,partOfSpeech:e.part_of_speech}));
assert.deepEqual(db.relations,current.db.relations);
assert.deepEqual(db.speech_frames,current.db.speech_frames);
require('./check-library-v2.cjs').checkLibrary(db);
const manifest=store.create(process.argv[2],db);
const result={source:current.source_sha256,result:manifest.source_sha256,removed,blocked,classified,skipped,remaining:remain,entriesBefore:current.db.entries.length,entriesAfter:db.entries.length};
fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');
console.log('LEXICAL_CLEANUP '+JSON.stringify({removed:removed.map(x=>x.lemma),blocked,classified:classified.length,remaining:remain.length,entriesBefore:result.entriesBefore,entriesAfter:result.entriesAfter}));
