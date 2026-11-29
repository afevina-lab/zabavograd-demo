#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {load,create,delta}=require('./library-store.cjs');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function verifyUpdate(before,after,{fields=[],ids}={}){
 const {entries:b,...bt}=before,{entries:a,...at}=after;
 assert.deepEqual(at,bt,'Data outside selected fields changed');
 assert.deepEqual(a.map(e=>e.id),b.map(e=>e.id),'Entry ID removed or reordered');
 const selected=ids?new Set(ids):null;let changed=0;
 const strip=e=>{const x=structuredClone(e);for(const field of fields)delete x[field];
  if(fields.includes('morphology')){if(x.machine_analysis)delete x.machine_analysis.morphology;if(x.metadata_completion)delete x.metadata_completion.forms;}
  if(fields.includes('phonetic_tags')){if(x.machine_analysis)delete x.machine_analysis.phonetic;if(x.metadata_completion)delete x.metadata_completion.speech;}
  for(const k of ['machine_analysis','metadata_completion'])if(x[k]&&!Object.keys(x[k]).length)delete x[k];return x;};
 for(let i=0;i<b.length;i++)if(!same(b[i],a[i])){
  assert(!selected||selected.has(b[i].id),'Unselected entry changed');
  assert.deepEqual(strip(a[i]),strip(b[i]),'Unrelated data or archive changed '+b[i].id);changed++;
 }
 return changed;
}
function verifyExtension(before,after){
 const changed=verifyUpdate(before,after,{fields:['morphology']});let addedForms=0;
 for(let i=0;i<after.entries.length;i++){
  const proposal=e=>e.morphology?.data?.automatic_proposal||e.machine_analysis?.morphology;
  const old=proposal(before.entries[i])?.forms||{},next=proposal(after.entries[i])?.forms||{};
  for(const [k,v]of Object.entries(next)){assert(/^[a-z0-9_]+$/.test(k)&&typeof v==='string'&&v.trim()===v&&v.length>0,'Invalid form');if(old[k]!==v)addedForms++;}
 }
 return {changed,addedForms};
}
const blockedFlags=new Set(['homograph_or_ambiguous_analysis','lemma_differs_from_card','part_of_speech_conflict','editorial_gender_conflict','grammatical_number_must_be_confirmed']);
function verifySafeSubset(before,after,ids){
 assert(Array.isArray(ids)&&ids.length>=1&&ids.length<=2500&&new Set(ids).size===ids.length,'Select distinct IDs');
 const known=new Set(before.entries.map(e=>e.id));for(const id of ids)assert(known.has(id),'Unknown entry '+id);
 const changed=verifyUpdate(before,after,{fields:['morphology'],ids});let addedForms=0;
 for(const e of after.entries)if(ids.includes(e.id)){
  const m=e.morphology?.data||{},p=m.automatic_proposal||e.machine_analysis?.morphology,subset=m.approved_form_subset;
  if(!subset)continue;
  assert(p?.lemma===e.lemma&&!p.flags?.some(f=>blockedFlags.has(f)),'Ambiguous or nonmatching analysis');
  assert(subset.usable_for_generation===true&&typeof subset.forms==='object','Invalid form subset');
  for(const [k,v]of Object.entries(subset.forms)){
   assert(typeof v==='string'&&v&&p.forms?.[k]===v,'Invalid or nonmatching form '+k);
   if(e.part_of_speech==='noun'&&(['бельё','шерсть','мука','мёд'].includes(e.lemma)||p.flags?.includes('countability_unverified')))assert(k.endsWith('_sing'),'Unverified plural form');
   addedForms++;
  }
 }
 return {changed,addedForms};
}
function stageVerified(current,next,dest,stats,{mediaDir}={}){
 assert(!fs.existsSync(dest),'Destination exists');
 const ids=new Set(next.entries.map(e=>e.id));for(const e of current.db.entries)assert(ids.has(e.id),'Entry removed '+e.id);
 require('./check-library-v2.cjs').checkLibrary(next,{assetDir:mediaDir?path.join(mediaDir,'public'):undefined,archiveRequired:Boolean(current.db.provenance?.legacy_entry_count)});
 if(!stats.changed)return {...stats,status:'no_changes'};
 const m=create(dest,next);
 return {...stats,status:'validated_candidate_not_approved',source_sha256:current.source_sha256,result_source_sha256:m.source_sha256,delta:delta(current.manifest,m)};
}
function stage({source,expected,next,dest}){const current=load(source);assert.equal(current.source_sha256,expected,'Stale source');return stageVerified(current,next,dest,verifyExtension(current.db,next));}
function stageSafe({source,expected,next,dest,ids}){const current=load(source);assert.equal(current.source_sha256,expected,'Stale source');return stageVerified(current,next,dest,verifySafeSubset(current.db,next,ids));}
module.exports={verifyUpdate,verifyExtension,verifySafeSubset,stage,stageSafe,stageVerified};
if(require.main===module){const [source,expected,input,dest,...extra]=process.argv.slice(2);if(!source||!expected||!input||!dest)throw Error('SOURCE SHA INPUT DEST required');const args={source,expected,next:JSON.parse(fs.readFileSync(input)),dest};console.log(JSON.stringify(extra.length?stageSafe({...args,ids:extra.slice(1)}):stage(args),null,2));}
