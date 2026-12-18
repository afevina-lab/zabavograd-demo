'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {readSource}=require('./library-source.cjs'),{generationData}=require('./library-generation-data.cjs'),store=require('./library-store.cjs'),writer=require('./library-analysis-writer.cjs');
const source=readSource();
const pos=e=>e.part_of_speech||e.legacy_source?.raw?.part_of_speech||e.morphology?.data?.lexical_consensus?.part_of_speech;
const valid=e=>e.language==='ru'&&!e.same_lexical_meaning_as&&!generationData(e).disputed;
const prepMissing=e=>!e.phonetic_tags?.data?.sound_tokens?.length&&!e.machine_analysis?.phonetic?.sound_tokens?.length&&!e.phonetic_tags?.review_proposal&&!['rejected','disputed'].includes(e.phonetic_tags?.data?.review_status);
const entries=source.db.entries.filter(e=>valid(e)&&['noun','adjective','verb','preposition'].includes(pos(e))).map(e=>({id:e.id,pos:pos(e),forms:pos(e)==='preposition'?(prepMissing(e)?{preposition:e.lemma}:{}):generationData(e).forms})).filter(e=>Object.keys(e.forms).length);
if(process.argv[2]==='collect'){
 fs.writeFileSync(process.argv[3],JSON.stringify({source_sha256:source.sha256,entries})+'\n');
}else if(process.argv[2]==='stage'){
 const result=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));assert.equal(result.source_sha256,source.sha256);
 const permitted=new Map(entries.map(e=>[e.id,e.forms])),db=structuredClone(source.db),index=new Map(db.entries.map(e=>[e.id,e])),stats={stored:0,protected:0,prepositions:0,invalid:0},invalid=[];
 for(const row of result.rows){
  const e=index.get(row.id);assert.equal(permitted.get(row.id)?.[row.role],row.label);
  const p=row.profile;try{require('./library-phonetic-review.cjs').validateSoundData(p);assert(!p.sound_tokens.includes('V'));}catch(err){stats.invalid++;invalid.push({id:row.id,role:row.role,label:row.label,reason:err.message,tokens:p.sound_tokens});continue;}
  if(row.role==='preposition'){
   if(!prepMissing(e)){stats.protected++;continue;}
   e.phonetic_tags={...e.phonetic_tags,status:'automatic_candidate_needs_review',data:{...e.phonetic_tags?.data,...p,automatic_proposal:{source:p.source,status:'suggested',accented:p.accented,usable_for_automatic_target_selection:'only_letter_aligned_and_not_before_soft_consonant'}}};
   (e.metadata_completion??={}).speech=e.phonetic_tags.status;stats.prepositions++;continue;
  }
  const m=(e.morphology.data??={}),profiles=(m.form_profiles??={});
  if(profiles[row.role]?.sound_tokens?.length||['rejected','disputed'].includes(profiles[row.role]?.status)){stats.protected++;continue;}
  profiles[row.role]={...profiles[row.role],...p,form_label:row.label};stats.stored++;
 }
 const current=store.load(source.path),changed=writer.verifyUpdate(current.db,db,{fields:['morphology','phonetic_tags']});
 fs.writeFileSync(process.argv[5],JSON.stringify({...stats,invalidRows:invalid,changed,status:'prevalidation'},null,2)+'\n');
 const staged=writer.stageVerified(current,db,process.argv[4],{changed});
 fs.writeFileSync(process.argv[5],JSON.stringify({...stats,invalidRows:invalid,...staged},null,2)+'\n');
 console.log(JSON.stringify({...stats,changed}));
}else throw Error('Usage: collect INPUT | stage RESULT NEW_MODULE_DIRECTORY REPORT');
