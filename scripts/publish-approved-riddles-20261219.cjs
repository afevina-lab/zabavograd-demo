'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process'),store=require('./library-store.cjs');
const plan=require('../editorial/library-consolidation-20261219.json'),source=require('./library-source.cjs').readSource(),db=structuredClone(source.db);
const [destination,reportFile]=process.argv.slice(2);
const read=(ref,p)=>JSON.parse(execFileSync('git',['show',ref+':'+p],{encoding:'utf8',maxBuffer:32*1024*1024}));
const rows=read(plan.riddles,'outputs/riddle-library/candidates.json');
const accepted=rows.filter(r=>r.status==='accepted'&&r.editorial_review?.status==='accepted');
assert.equal(accepted.length,511,'Approved snapshot changed');
const block=JSON.parse(fs.readFileSync('editorial/reviews/riddle-rejection-blocklist.json'));
const rejectedIds=new Set(block.map(r=>r.id)),rejectedHashes=new Set(block.map(r=>r.normalized_text_sha256).filter(Boolean));
const norm=x=>String(x??'').normalize('NFC').toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/\s+/g,' ').trim();
const hash=x=>crypto.createHash('sha256').update(norm(x).replace(/[^а-яa-z0-9]+/g,'')).digest('hex');
const migration=JSON.parse(fs.readFileSync('editorial/library-normalization-20261204.json'));
const redirects=new Map(migration.removed.filter(x=>x.target_id).map(x=>[x.id,x.target_id]));
const entries=new Map(db.entries.map(e=>[e.id,e]));
const prior=new Map((db.riddle_catalog||[]).map(r=>[r.id,r]));
const catalog=new Map(prior),missing=[],textOnly=[],bindings={};
const usable=e=>e&&e.kind==='word'&&e.language==='ru'&&!e.same_lexical_meaning_as&&!e.editorial?.disputed&&!['disputed','rejected'].includes(e.editorial?.status);
function bind(r){
 let e=entries.get(r.word_id),mapped=false;
 if(e?.same_lexical_meaning_as){e=entries.get(e.same_lexical_meaning_as);mapped=true;}
 if(!e&&redirects.has(r.word_id)){e=entries.get(redirects.get(r.word_id));mapped=true;}
 if(!usable(e))return {status:'review_required',reason:'missing_or_disputed_lexical_id'};
 if(!mapped&&norm(e.lemma)!==norm(r.lemma))return {status:'review_required',reason:'lemma_changed'};
 const senses=e.illustrations?.senses||[];
 let sense=null,variant=null;
 if(r.answer_illustration){
  const found=senses.flatMap(s=>(s.variants||[]).filter(v=>v.id===r.answer_illustration.variant_id&&v.src===r.answer_illustration.src).map(v=>({s,v})));
  if(found.length!==1)return {status:'review_required',reason:'specific_illustration_missing'};
  sense=found[0].s;variant=found[0].v;
 }else if(senses.length>1){
  const found=senses.filter(s=>norm(s.meaning||s.label)===norm(r.answer));
  if(found.length!==1)return {status:'review_required',reason:'ambiguous_illustrated_sense'};
  sense=found[0];
 }
 const runtimeId=senses.length>1?sense?.id:e.id;
 if(!runtimeId)return {status:'review_required',reason:'missing_runtime_sense'};
 const answerExact=norm(r.answer)===norm(e.lemma)||!!variant;
 // A reviewed inflected answer is allowed in text games, but not mapped to
 // an arbitrary picture unless the exact illustrated answer was confirmed.
 const textOnly=!answerExact||r.answer_binding_status==='exact_answer_saved_form_link_pending';
 return {status:textOnly?'text_only':'bound',entry_id:e.id,runtime_id:runtimeId,...(variant?{variant_id:variant.id}:{}),...(mapped?{migrated_from:r.word_id}:{})};
}
for(const r of accepted){
 assert(typeof r.text==='string'&&r.text.trim()&&typeof r.answer==='string'&&r.answer.trim(),'Invalid approved riddle '+r.id);
 assert(!rejectedIds.has(r.id)&&!rejectedHashes.has(hash(r.text)),'Accepted/rejected conflict '+r.id);
 const binding=bind(r);
 if(binding.status==='review_required')missing.push({id:r.id,word_id:r.word_id,answer:r.answer,reason:binding.reason});
 if(binding.status==='text_only')textOnly.push(r.id);
 bindings[binding.status]=(bindings[binding.status]||0)+1;
 const old=prior.get(r.id);
 if(old)assert.equal(old.text,r.text,'Reviewed text changed '+r.id);
 catalog.set(r.id,{...structuredClone(r),publication_status:'approved_for_project_publication',publication_authorization:{source:'project_owner_instruction',date:'2026-12-19',scope:'all_editorially_accepted_riddles',third_party_rights_independently_verified:false},eligible_for_games:binding.status!=='review_required',game_binding:binding});
}
db.riddle_catalog=[...catalog.values()];
assert.equal(new Set(db.riddle_catalog.map(r=>r.id)).size,db.riddle_catalog.length);
assert(accepted.every(r=>catalog.get(r.id)?.text===r.text));
require('./check-library-v2.cjs').checkLibrary(db);
const manifest=store.create(destination,db);
const report={source:source.sha256,result:manifest.source_sha256,approved:accepted.length,catalog:db.riddle_catalog.length,rejected_excluded:block.length,pending_not_published:rows.length-accepted.length,bindings,missing,textOnly,rights_metadata_preserved:true};
fs.writeFileSync(reportFile,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({approved:report.approved,catalog:report.catalog,bindings:report.bindings,rejected_excluded:report.rejected_excluded,pending_not_published:report.pending_not_published}));
