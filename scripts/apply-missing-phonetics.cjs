'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),store=require('./library-store.cjs'),writer=require('./library-analysis-writer.cjs');
const source=require('./library-source.cjs').readSource(),current=store.load(source.path),draft=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const ids=new Map(current.db.entries.map(e=>[e.id,e])),invalid=[];
draft.entries=draft.entries.filter(r=>{
 const e=ids.get(r.id),h=e.phonetic_tags||{},d=h.data||{},p=r.phonetic;
 if(h.status==='filled_with_explicit_extended_cases'||h.status==='automatic_candidate_needs_review'&&(d.sound_tokens?.length||e.machine_analysis?.phonetic?.sound_tokens?.length))return false;
 try{require('./library-phonetic-review.cjs').validateSoundData({sound_tokens:p.sound_tokens,stress_syllable:p.stress_syllable,syllable_count:p.syllables,stressed_vowel:p.stressed_vowel});return true;}catch(err){invalid.push({id:r.id,lemma:r.lemma,reason:err.message});return false;}
});
const next=require('./library-initial-analysis.cjs').plan(current.db,draft,current.source_sha256);
const changed=writer.verifyUpdate(current.db,next.db,{fields:['phonetic_tags'],ids:draft.entries.map(r=>r.id)});
const result=writer.stageVerified(current,next.db,process.argv[3],{changed});
const report={...next.stats,changed,invalid,result};
fs.writeFileSync(process.argv[4],JSON.stringify(report,null,2)+'\n');console.log('PHONETIC_APPLIED '+JSON.stringify({...next.stats,changed,invalid:invalid.length}));
