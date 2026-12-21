#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {facet}=require('./semantic-scopes.cjs');
const same=(a,b)=>{try{assert.deepEqual(a,b);return true}catch{return false}};
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const str=(x,max)=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=max;
function apply(db,packet,{assetHash,denied=[]}={}){
 assert(packet?.format==='zabavograd-workshop-request-v1'&&str(packet.request_id,100),'Invalid request');
 assert(Array.isArray(packet.operations)&&packet.operations.length>=1&&packet.operations.length<=250,'Expected 1–250 operations');
 const next=structuredClone(db),byId=new Map(next.entries.map(e=>[e.id,e])),before=new Map(db.entries.map(e=>[e.id,e])),decisions=[],seen=new Set(),changedIds=new Set();
 const deniedTexts=new Set(denied.map(r=>typeof r.text==='string'?r.text.trim():null).filter(Boolean));
 for(const op of packet.operations){
  assert(/^[a-f0-9]{64}$/.test(op.source_sha256),'Missing source hash');
  const e=byId.get(op.id),original=before.get(op.id);assert(e&&e.lemma===op.lemma&&(e.meaning??null)===(op.meaning??null),'Entry meaning changed '+op.id);
  if(op.kind==='proposal_decision'){
   const task=require('./workshop-proposals.cjs').tasks(original,before).find(x=>x.key===op.key);
   assert(task&&task.proposal===op.expect&&!seen.has(op.key),'Proposal changed or already decided');
   seen.add(op.key);
   const {decision,text}=op.value||{};
   assert(['accept','edit','reject'].includes(decision),'Invalid decision');
   if(decision==='accept')assert((task.choices||[task.proposal]).includes(text),'Not a proposed value');
   else if(decision==='edit')assert(str(text,2000),'Empty change');
   else assert(text===null,'Unexpected rejected value');
   (e.workshop_decisions??={})[task.key]={type:task.type,title:task.title,proposal:task.proposal,decision,text,request_id:packet.request_id};
   changedIds.add(e.id);continue
  }
  if(op.kind==='editorial_decision'){assert(str(op.value,5000),'Invalid note');decisions.push(op);continue}
  if(op.kind==='image_observation'||op.kind==='picture_rejection'){
   const t=op.target,key=op.id+'|'+t.sense_id+'|'+t.variant_id;assert(!seen.has(key),'More than one change to an image: '+key);seen.add(key);
   const get=(entry)=>entry.illustrations?.senses?.find(s=>s.id===t.sense_id)?.variants?.find(v=>v.id===t.variant_id);
   const old=get(original),v=get(e);assert(old&&v&&old.src===t.src,'Image changed '+key);
   assert(same(old.visual_observations??null,op.expect),'Observations changed '+key);
   assert(/^[a-f0-9]{64}$/.test(t.asset_sha256)&&assetHash(t.src)===t.asset_sha256,'Artwork changed '+key);
   if(op.review||op.kind==='picture_rejection'){
    const review=op.review;
    assert(review&&same(old.picture_review??null,review.prior),'Review changed '+key);
    assert(['accept','edit','reject'].includes(review.decision)&&(review.decision==='reject')===(op.kind==='picture_rejection'),'Invalid picture decision');
    assert(Object.keys(review.proposal||{}).length>0,'Missing proposal');
    for(const [field,ids] of Object.entries(review.proposal)){
     assert(['color','shape','material'].includes(field)&&Array.isArray(ids)&&ids.length>=1&&ids.length<=20&&ids.every(id=>byId.has(id)&&facet(byId.get(id))===field),'Invalid proposed attribute');
    }
    if(review.decision==='accept')assert(same(review.proposal,op.value),'Proposal changed');
    if(review.proposal.material){
     assert(Object.keys(review.proposal).length===1&&review.proposal.material.length===1,'Expected one material');
     if(review.decision!=='reject')assert(Object.keys(op.value).length===1&&op.value.material?.length===1,'Choose one material');
    }
    v.picture_review={...(review.prior?{previous:review.prior}:{}),asset_sha256:t.asset_sha256,decision:review.decision,proposal:review.proposal,request_id:packet.request_id};
    if(op.kind==='picture_rejection'){assert(same(op.value,{}),'Unexpected rejection data');changedIds.add(e.id);continue}
   }
   const requested=Object.keys(op.value||{});assert(requested.length&&requested.every(f=>['color','shape','material'].includes(f)),'Unknown image facet');
   const newFacts=[];for(const f of requested){const ids=op.value[f];assert(Array.isArray(ids)&&ids.length<=20&&new Set(ids).size===ids.length,'Invalid values');for(const id of ids){const x=byId.get(id);assert(x&&x.part_of_speech==='adjective'&&x.kind==='word'&&!x.same_lexical_meaning_as&&facet(x)===f,'Invalid attribute '+id);newFacts.push({kind:'attribute',value_id:id,polarity:'present',status:'verified',source:'visual_editorial',subject:'depicted_object',usable_for_generation:true})}}
   const facts=(old.visual_observations?.facts||[]).filter(f=>!newFacts.some(n=>n.kind===f.kind&&n.value_id===f.value_id)&&!(f.kind==='attribute'&&f.polarity==='present'&&f.status==='verified'&&requested.includes(facet(byId.get(f.value_id)))));
   v.visual_observations={...(old.visual_observations||{}),version:1,asset_sha256:t.asset_sha256,facts:[...facts,...newFacts]};changedIds.add(e.id);
  }else if(op.kind==='riddle_add'){
   assert(same((original.riddles||[]).map(r=>r.id),op.expect),'Riddles changed '+e.id);
   const {text,answer,source}=op.value||{};assert(str(text,2000)&&str(answer,150)&&str(source,500),'Invalid riddle');
   assert(!deniedTexts.has(text),'Previously rejected riddle');
   const list=e.riddles??=[];assert(list.length<10&&!list.some(r=>r.text.trim()===text),'Riddle limit or duplicate '+e.id);
   const id='riddle-'+hash(e.id+'\0'+text).slice(0,24);
   const lines=text.split(/\r?\n/);list.push({id,word_id:e.id,lemma:e.lemma,answer,text,source_id:'workshop-owner-submission',source_note:source,source_url:null,source_record_id:null,license:null,rights_status:'owner_submission_rights_pending',status:'accepted',eligible_for_games:false,form:lines.length>1?'verse_candidate':'descriptive',difficulty:null,quality:{score:null,status:'human_accepted',flags:['rights_not_independently_verified']},length:{words:text.split(/\s+/).length,characters:text.length,lines:lines.length},short_clue_candidate:false,editorial_review:{status:'accepted',original_word_id:e.id,workshop_request:packet.request_id}});changedIds.add(e.id);
  }else throw Error('Unsupported request type '+op.kind);
 }
 return {db:next,decisions,changedIds:[...changedIds]};
}
if(require.main===module){
 const input=process.argv[2],out=process.argv[3];assert(input&&out,'Usage: apply-library-workshop.cjs REQUEST NEW_MODULES');
 const packet=JSON.parse(fs.readFileSync(input,'utf8')),source=require('./library-source.cjs').readSource(),store=require('./library-store.cjs'),writer=require('./library-analysis-writer.cjs');
 const denyPath=path.resolve(__dirname,'../editorial/reviews/riddle-rejection-blocklist.json');
 const denied=fs.existsSync(denyPath)?JSON.parse(fs.readFileSync(denyPath,'utf8')):[];
 const assetHash=src=>{const base=require('./library-import.cjs').assetRoot(src,path.resolve(__dirname,'../public'));return hash(fs.readFileSync(path.join(base,src)))};
 const r=apply(source.db,packet,{assetHash,denied}),changed=writer.verifyUpdate(source.db,r.db,{fields:['illustrations','riddles','workshop_decisions'],ids:r.changedIds});
 if(changed)writer.stageVerified({db:source.db,manifest:store.load(source.path).manifest,source_sha256:source.sha256},r.db,out,{changed});
 console.log(JSON.stringify({request_id:packet.request_id,changed,manual_decisions:r.decisions.length,source_sha256:source.sha256},null,2));
}
module.exports={apply};
