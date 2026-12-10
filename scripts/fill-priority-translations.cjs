'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),store=require('./library-store.cjs'),writer=require('./library-analysis-writer.cjs');
const current=store.load(require('./library-source.cjs').resolveSource().path),db=structuredClone(current.db),byId=new Map(db.entries.map(e=>[e.id,e]));
const seed=require('../editorial/priority-translations-20261210.json'),added=[],skipped=[];
for(const row of seed.rows){
 const e=byId.get(row.id);
 if(!e||e.lemma!==row.lemma||e.same_lexical_meaning_as||e.editorial?.disputed||['disputed','rejected'].includes(e.editorial?.status)||!e.illustrations?.senses?.some(s=>s.variants?.length)||(e.illustrations?.senses||[]).length>1||row.categories.some(p=>!e.categories.some(c=>c.path===p))){skipped.push({id:row.id,lemma:row.lemma,reason:'sense_or_media_changed'});continue;}
 if((e.part_of_speech||e.legacy_source?.raw?.part_of_speech||e.morphology?.data?.lexical_consensus?.part_of_speech)!=='noun'){skipped.push({id:row.id,lemma:row.lemma,reason:'part_of_speech'});continue;}
 for(const [lang,v] of Object.entries(row.values)){
  if(e.translations?.[lang]!==undefined&&e.translations[lang]!==null)continue;
  const old=e.translation_candidates?.[lang];if(['rejected','disputed'].includes(old?.status)||old?.disputed)continue;
  (e.translations??={})[lang]={...v,status:'machine_checked',source:'zabavograd_editorial',method:'independent_exact_illustrated_sense_translation',source_revision:'priority-20261210-v1',human_reviewed:false};
  added.push({id:e.id,lemma:e.lemma,lang,text:v.text});
 }
}
const changed=writer.verifyUpdate(current.db,db,{fields:['translations']});
const stage=writer.stageVerified(current,db,process.argv[2],{changed});
fs.writeFileSync(process.argv[3],JSON.stringify({changed,added,skipped,stage},null,2)+'\n');console.log('PRIORITY_TRANSLATIONS '+JSON.stringify({changed,added:added.length,skipped:skipped.length,byLanguage:added.reduce((a,r)=>(a[r.lang]=(a[r.lang]||0)+1,a),{})}));
