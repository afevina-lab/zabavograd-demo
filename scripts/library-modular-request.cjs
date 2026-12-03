#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {load,planPatch,build,delta,fingerprint}=require('./library-store.cjs');
const {stageVerified}=require('./library-analysis-writer.cjs');
const phoneticReview=require('./library-phonetic-review.cjs');
const semanticReview=require('./library-semantic-proposals.cjs');
const editorialDecisions=require('./library-editorial-decisions.cjs');
const importer=require('./library-import.cjs');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const digest=x=>sha(JSON.stringify(x));
const validWeight=value=>Number.isFinite(value)&&value>=0&&value<=100;
const textFields=new Set(['/morphology/data/diminutive','/morphology/data/plural_nominative']);
const familiarityPath='/selection/familiarity';
function validateFamiliarity(value){
 keys(value,['schema_version','status','familiarity_score','components','age_bands','forms']);
 assert(value.schema_version===1&&value.status==='suggested_external_norms','Invalid familiarity proposal status');
 assert(value.familiarity_score===null||(Number.isFinite(value.familiarity_score)&&value.familiarity_score>=0&&value.familiarity_score<=100),'Invalid familiarity score');
 keys(value.components,['aoa','zipf']);
 for(const [name,component]of Object.entries(value.components)){
  keys(component,['status','value','source','license','score','entry_ids']);
  assert(['unavailable','own_source_value','ambiguous_lemma_not_matched'].includes(component.status),'Invalid '+name+' component status');
  if(component.status==='own_source_value'){
   assert(Number.isFinite(component.value)&&component.value>=0&&(name==='aoa'?component.value<=20:component.value<=8),'Invalid '+name+' component value');
   assert(Number.isFinite(component.score)&&component.score>=0&&component.score<=100,'Invalid '+name+' normalized score');
   assert(typeof component.source==='string'&&typeof component.license==='string','Missing '+name+' attribution');
  }
  if(component.status==='ambiguous_lemma_not_matched')assert(Array.isArray(component.entry_ids)&&component.entry_ids.length>1,'Ambiguous component needs all entry IDs');
 }
 keys(value.age_bands,['up_to_3_years','up_to_5_years','up_to_7_years','up_to_12_years','unrestricted']);
 for(const age of ['up_to_3_years','up_to_5_years','up_to_7_years','up_to_12_years'])assert(value.age_bands[age]===null||typeof value.age_bands[age]==='boolean','Invalid age band '+age);
 assert(value.age_bands.unrestricted===true,'Unrestricted age band must remain available');
 keys(value.forms,['plural_nominative','diminutive']);
 for(const form of Object.values(value.forms)){
  keys(form,['aoa','zipf','familiarity_score']);
  assert(form.familiarity_score===null||(Number.isFinite(form.familiarity_score)&&form.familiarity_score>=0&&form.familiarity_score<=100),'Invalid form familiarity score');
  for(const name of ['aoa','zipf']){
   const metric=form[name];keys(metric,['status','value','source','license','score','entry_id']);
   assert(['own_source_value','inherited_from_lemma'].includes(metric.status),'Invalid form '+name+' status');
   if(metric.status==='own_source_value')assert(Number.isFinite(metric.value)&&Number.isFinite(metric.score)&&typeof metric.source==='string'&&typeof metric.license==='string','Incomplete own form '+name+' value');
   else assert(typeof metric.entry_id==='string'&&Object.hasOwn(metric,'value'),'Invalid inherited form '+name+' value');
  }
 }
}
function keys(x,allowed){
 assert(x&&typeof x==='object'&&!Array.isArray(x),'Expected object');
 for(const k of Object.keys(x))assert(allowed.includes(k),'Unexpected key '+k);
}
function validate(r){
 keys(r,['version','mode','source_sha256','operations','semantic_operations','review_decisions','import_operations','preview_sha256','updates']);
 assert(r.version===1&&['preview','candidate'].includes(r.mode),'Expected preview or candidate request v1');
 assert(/^[a-f0-9]{64}$/.test(r.source_sha256||''),'Exact source fingerprint required');
 if(r.mode==='candidate')assert(/^[a-f0-9]{64}$/.test(r.preview_sha256||''),'Candidate requires preview fingerprint');
 else assert(!Object.hasOwn(r,'preview_sha256'),'Preview must not carry preview fingerprint');
 assert(Array.isArray(r.operations),'operations must be an array');
 const updates=r.updates??[];assert(Array.isArray(updates),'updates must be an array');const selected=new Set();
 for(const u of updates){
  keys(u,['domain','id','value']);assert(['phonetic','morphology','relation'].includes(u.domain)&&typeof u.id==='string'&&u.id.length>0,'Invalid update');
  assert(!selected.has(u.domain+':'+u.id),'Duplicate update');selected.add(u.domain+':'+u.id);
  if(u.domain==='relation'){assert(u.value===null||u.value&&u.value.id===u.id&&typeof u.value.type==='string','Invalid relation update');}
  else{assert(u.value&&typeof u.value.status==='string'&&(u.value.data===null||typeof u.value.data==='object'&&!Array.isArray(u.value.data)),'Invalid analysis header');
   if(u.domain==='phonetic'&&u.value.data?.sound_tokens)phoneticReview.validateSoundData(u.value.data);
   if(u.domain==='morphology')for(const p of [u.value.data?.automatic_proposal,u.value.data?.approved_form_subset])if(p?.forms)assert(Object.values(p.forms).every(v=>typeof v==='string'&&v.trim().length>0),'Invalid forms');
  }
 }

 const semantic=r.semantic_operations??[];assert(Array.isArray(semantic),'semantic_operations must be an array');
 const decisions=r.review_decisions??[];assert(Array.isArray(decisions),'review_decisions must be an array');
 const imports=r.import_operations??[];assert(Array.isArray(imports),'import_operations must be an array');
 assert(!imports.length||(!r.operations.length&&!semantic.length&&!decisions.length),'Import requires a separate request');
 for(const o of imports)importer.validate(o);
 assert(!decisions.length||(!r.operations.length&&!semantic.length),'Decisions require a separate request on existing proposals');
 assert(r.operations.length+semantic.length+decisions.length+imports.length<=30&&updates.length<=2500&&r.operations.length+semantic.length+decisions.length+imports.length+updates.length>=1,'1..30 operations and 1..2500 updates required');
 for(const d of decisions)editorialDecisions.validate(d);
 for(const op of semantic)semanticReview.validateOperation(op);
 for(const o of r.operations){
  keys(o,['id','path','expect','value']);keys(o.expect,['exists','value']);
  assert(typeof o.id==='string'&&o.id.length>0&&o.id.length<=256,'Invalid ID');
  assert(typeof o.expect.exists==='boolean'&&o.expect.exists===Object.hasOwn(o.expect,'value'),'Exact prior value required');
  if(o.path==='/selection/base_weight')assert(validWeight(o.value),'Invalid weight');
  else if(o.path===familiarityPath){validateFamiliarity(o.value);}
  else if(textFields.has(o.path))assert(typeof o.value==='string'&&o.value.trim()===o.value&&o.value.length>0&&o.value.length<=160,'Invalid morphology text');
  else if(o.path===phoneticReview.PROPOSAL_PATH){assert(o.expect.exists===false,'Existing review cannot be overwritten');phoneticReview.validateProposal(o.value);}
  else assert.fail('Path not enabled for remote modular edits: '+o.path);
 }
 return r;
}
function applyUpdates(db,updates){
 const out=structuredClone(db),byId=new Map(out.entries.map(e=>[e.id,e])),changes=[];
 for(const u of updates){
  if(u.domain==='relation'){
   const index=out.relations.findIndex(r=>r.id===u.id);assert(index>=0||u.value,'Unknown relation '+u.id);
   if(u.value===null)out.relations.splice(index,1);
   else{const value=structuredClone(u.value);for(const key of ['subject','object','child','parent','male','female','offspring'])if(value[key]?.id){const e=byId.get(value[key].id);assert(e,'Unknown relation target');value[key].lemma=e.lemma;}
    if(value.subject&&value.object){value.inverse_type=require('./semantic-review.cjs').relationPolicy(value.type).inverse;value.approval??={status:'automatic',usable_for_generation:true};value.provenance??={source:'zabavograd_editorial',revision:'canonical-data-update-v1'};}
    if(index<0)out.relations.push(value);else out.relations[index]=value;
   }
  }else{
   const e=byId.get(u.id);assert(e,'Unknown entry '+u.id);const field=u.domain==='phonetic'?'phonetic_tags':'morphology',machine=u.domain==='phonetic'?'phonetic':'morphology';
   e[field]=structuredClone(u.value);if(e.machine_analysis){delete e.machine_analysis[machine];if(!Object.keys(e.machine_analysis).length)delete e.machine_analysis;}
  }
  changes.push({id:u.id,domain:u.domain,path:u.domain==='relation'?'/relations/'+u.id:u.domain==='phonetic'?'/phonetic_tags':'/morphology',removed:u.value===null});
 }
 require('./semantic-review.cjs').validateExport(out);return {db:out,changes};
}
function prepare(current,r,{assetDir}={}){
 validate(r);
 assert.equal(r.source_sha256,current.source_sha256,'Stale source; query again');
 const byId=new Map(current.db.entries.map(e=>[e.id,e]));
 for(const o of r.operations.filter(x=>x.path===familiarityPath)){
  const e=byId.get(o.id);assert(e,'Unknown word ID '+o.id);
  const selection=e.selection&&typeof e.selection==='object'?e.selection:{};
  if(o.expect.exists)assert(selection.familiarity&&selection.familiarity.status==='suggested_external_norms','Only a prior suggested familiarity value can be refreshed');
  else assert(!Object.hasOwn(selection,'familiarity'),'Existing familiarity values cannot be overwritten without an exact suggested-value refresh');
 }
 const reviews=r.operations.filter(o=>o.path===phoneticReview.PROPOSAL_PATH).map(o=>{const e=byId.get(o.id);assert(e,'Unknown word ID '+o.id);return phoneticReview.inspect(e,o.value);});
 let planned=r.operations.length?planPatch(current,{version:1,source_sha256:r.source_sha256,operations:r.operations}):{db:current.db,changes:[]};
 if(r.semantic_operations?.length){const next=semanticReview.plan(planned.db,r.semantic_operations);planned={db:next.db,changes:[...planned.changes,...next.changes]};}
 if(r.review_decisions?.length){const next=editorialDecisions.plan(planned.db,r.review_decisions);planned={db:next.db,changes:next.changes};}
 if(r.import_operations?.length)planned=importer.plan(current.db,r.import_operations,undefined,assetDir);
 if(r.updates?.length){const next=applyUpdates(planned.db,r.updates);planned={db:next.db,changes:[...planned.changes,...next.changes]};}
 const newManifest=build(planned.db).manifest,changes=planned.changes;
 const diff=delta(current.manifest,newManifest),target=fingerprint(planned.db);
 const preview={version:1,source_sha256:current.source_sha256,result_source_sha256:target,operations:r.operations,changes,delta:diff};
 if(r.updates?.length)preview.updates=r.updates;
 if(reviews.length)preview.phonetic_reviews=reviews;
 if(r.semantic_operations?.length)preview.semantic_operations=r.semantic_operations;
 if(r.review_decisions?.length)preview.review_decisions=r.review_decisions;
 if(r.import_operations?.length)preview.import_operations=r.import_operations;
 const preview_sha256=digest(preview);
 if(r.mode==='candidate')assert.equal(r.preview_sha256,preview_sha256,'Preview mismatch; generate a new preview');
 return {planned,preview,preview_sha256,newManifest};
}
function run(source,request,output){
 const raw=fs.readFileSync(request);assert(raw.length<=64*1024,'Request too large');
 const r=validate(JSON.parse(raw)),current=load(source),p=prepare(current,r);
 assert(!fs.existsSync(output),'Output exists');
 const report={mode:r.mode,request_sha256:sha(raw),preview_sha256:p.preview_sha256,...p.preview,status:r.mode==='preview'?'preview_not_validated_or_approved':'no_changes'};
 const body=()=>JSON.stringify(report,null,2)+'\n';
 assert(Buffer.byteLength(body())<=90*1024,'Result too large');
 const temp=fs.mkdtempSync(path.join(path.dirname(path.resolve(output)),'.remote-edit-'));
 try{
  const publish=path.join(temp,'publish');fs.mkdirSync(publish);
  if(r.mode==='candidate'&&p.planned.changes.length){
   const dest=path.join(temp,'candidate');
   const verified=stageVerified(current,p.planned.db,dest,{changed:p.planned.changes.length});
   assert.equal(verified.result_source_sha256,p.preview.result_source_sha256,'Candidate hash differs');
   const d=p.preview.delta;
   const dir=path.join(publish,'delta');fs.mkdirSync(dir);
   fs.copyFileSync(path.join(dest,'manifest.json'),path.join(dir,'manifest.json'));
   for(const rel of [...d.added,...d.modified]){
    const target=path.join(dir,rel);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(dest,rel),target);
   }
   report.status='validated_candidate_not_approved';
   report.bundle={manifest:'delta/manifest.json',changed_files:[...d.added,...d.modified],removed_files:d.removed};
  }
  assert.equal(load(source).source_sha256,current.source_sha256,'Source changed during edit');
  assert(Buffer.byteLength(body())<=96*1024,'Result too large');
  fs.writeFileSync(path.join(publish,'result.json'),body(),{flag:'wx'});
  assert(!fs.existsSync(output),'Output exists');fs.renameSync(publish,output);
  return report;
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
module.exports={validate,prepare,run};
if(require.main===module)try{
 const [source,request,output,...rest]=process.argv.slice(2);
 assert(source&&request&&output&&!rest.length,'Usage: library-modular-request.cjs MODULES REQUEST NEW_OUTPUT_DIR');
 const r=run(source,request,output);
 console.log(JSON.stringify({status:r.status,changed:r.changes.length,preview_sha256:r.preview_sha256,result_source_sha256:r.result_source_sha256,delta:r.delta},null,2));
}catch(e){console.error(e.stack);process.exitCode=1;}
