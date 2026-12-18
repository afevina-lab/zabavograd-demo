'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{isDeepStrictEqual:eq}=require('node:util');
const store=require('./library-store.cjs'),{checkLibrary}=require('./check-library-v2.cjs'),plan=require('../editorial/library-consolidation-20261219.json');
const [artifact,reportPath,destination,reportFile]=process.argv.slice(2);
const source=require('./library-source.cjs').readSource(),speech=store.load(artifact),report=JSON.parse(fs.readFileSync(reportPath));
assert.equal(source.sha256,plan.base_fingerprint,'Canonical library changed; restage from current main');
assert.equal(report.source_sha256,source.sha256);assert.equal(report.result_source_sha256,speech.source_sha256);
assert.equal(speech.source_sha256,plan.speech.candidate_fingerprint);assert.equal(speech.db.entries.length,plan.speech.candidate_entries);
assert.equal(report.names.created,130);assert.equal(report.names.profiles,780);assert.equal(report.phonetic_profiles,49241);
const map=(rows,key='id')=>new Map((rows||[]).map(x=>[x[key],x]));
const original=map(source.db.entries),named=map(speech.db.entries);
for(const [id,e] of original){const n=named.get(id);assert(n,'Speech candidate lost existing ID '+id);for(const field of ['lemma','meaning','illustrations','legacy_source','categories','translations'])assert.deepEqual(n[field],e[field],'Speech candidate unexpectedly changed '+id+' '+field);}
checkLibrary(speech.db);
let db=structuredClone(speech.db);
const result={source:source.sha256,speech_source:speech.source_sha256,speech:{names:report.names.created,profiles:report.phonetic_profiles,name_profiles:report.names.profiles,relations:report.semantic_additions,frames:report.frames_total},branches:[],riddles:{},numeric:{}};
const git=(...args)=>execFileSync('git',args,{maxBuffer:256*1024*1024});
function snapshot(ref){const d=fs.mkdtempSync(path.join(os.tmpdir(),'library-snapshot-'));try{const bytes=git('archive',ref,'outputs/library-modules');execFileSync('tar',['-x','-C',d],{input:bytes,maxBuffer:256*1024*1024});return store.load(path.join(d,'outputs/library-modules')).db;}finally{fs.rmSync(d,{recursive:true,force:true});}}
function relationKey(r){return [r.type,r.subject?.id||r.subject_id,r.object?.id||r.object_id,JSON.stringify(r.scope||null)].join('|');}
const identity=(a,b)=>a&&b&&a.lemma===b.lemma&&a.meaning===b.meaning&&a.part_of_speech===b.part_of_speech&&!a.same_lexical_meaning_as&&!a.editorial?.disputed&&!['disputed','rejected'].includes(a.editorial?.status);
for(const spec of plan.older){
 const stats={branch:spec.name,base:spec.base,head:spec.head,applied:0,already:0,conflicts:[],status:'pending'};
 const before=structuredClone(db);
 try{
  const old=snapshot(spec.base),next=snapshot(spec.head),by=map(db.entries),oldBy=map(old.entries),nextBy=map(next.entries),paths=new Set(db.categories.map(c=>c.path));
  const conflict=(id,field,reason)=>stats.conflicts.push({id,field,reason});
  for(const [id,n] of nextBy){
   const o=oldBy.get(id),c=by.get(id);
   if(!o){if(!c)conflict(id,'entry','new_entry_from_old_branch_requires_review');continue;}
   for(const field of spec.fields){
    if(eq(o[field],n[field]))continue;
    if(!identity(c,o)||!identity(n,o)){conflict(id,field,'changed_or_missing_lexical_sense');continue;}
    if(eq(c[field],n[field])){stats.already++;continue;}
    if(field==='categories'){
     if(!n.categories?.length||n.categories.some(x=>!paths.has(x.path))){conflict(id,field,'obsolete_or_unknown_category');continue;}
     if(c.categories?.length){conflict(id,field,'current_classification_retained');continue;}
     if(!o.categories?.length){c.categories=structuredClone(n.categories);stats.applied++;}else conflict(id,field,'old_category_replacement_not_replayed');
     continue;
    }
    if(field==='translations'){
     for(const [lang,v] of Object.entries(n.translations||{})){
      const prev=o.translations?.[lang],cur=c.translations?.[lang];
      if(eq(prev,v))continue;
      if(eq(cur,v)){stats.already++;continue;}
      if(v?.status==='machine_checked'||v?.status==='verified'){
       if(eq(cur,prev)||!cur){c.translations??={};c.translations[lang]=structuredClone(v);stats.applied++;}
       else conflict(id,'translation:'+lang,'newer_translation_retained');
      }else conflict(id,'translation:'+lang,'unapproved_translation');
     }
     continue;
    }
    if(n[field]!==undefined&&eq(c[field],o[field])){c[field]=structuredClone(n[field]);stats.applied++;}
    else conflict(id,field,'newer_or_protected_value_retained');
   }
  }
  for(const [id,o] of oldBy)if(!nextBy.has(id)&&by.has(id))conflict(id,'entry','historical_removal_not_replayed_without_latest_authorization');
  if(spec.relations){
   const prior=map(old.relations),current=map(db.relations),keys=new Set(db.relations.map(relationKey));
   for(const r of next.relations){
    const p=prior.get(r.id);if(p&&eq(p,r))continue;
    if(current.has(r.id)||keys.has(relationKey(r))){if(eq(current.get(r.id),r)||keys.has(relationKey(r)))stats.already++;else conflict(r.id,'relation','existing_relation_retained');continue;}
    const s=r.subject?.id||r.subject_id,t=r.object?.id||r.object_id;
    if(p||r.approval?.status!=='verified'||r.approval?.usable_for_generation!==true||!identity(by.get(s),nextBy.get(s))||!identity(by.get(t),nextBy.get(t))){conflict(r.id,'relation','not_verified_or_changed_participant');continue;}
    db.relations.push(structuredClone(r));current.set(r.id,r);keys.add(relationKey(r));stats.applied++;
   }
  }
  if(spec.frames){
   const prior=map(old.speech_frames),current=map(db.speech_frames);
   for(const f of next.speech_frames||[]){
    if(prior.has(f.id))continue;
    if(current.has(f.id)){stats.already++;continue;}
    if(f.status!=='verified'||!f.usable_for_generation||!identity(by.get(f.verb_id),nextBy.get(f.verb_id))||f.roles.some(r=>(r.allowed_entry_ids||[]).some(id=>!identity(by.get(id),nextBy.get(id))))){conflict(f.id,'frame','unverified_or_changed_participant');continue;}
    db.speech_frames.push(structuredClone(f));stats.applied++;
   }
  }
  checkLibrary(db);stats.status='validated_safe_delta';
 }catch(e){db=before;stats.status='retained_for_review';stats.error=String(e);stats.applied=0;}
 result.branches.push(stats);console.log(JSON.stringify({branch:stats.branch,status:stats.status,applied:stats.applied,already:stats.already,conflicts:stats.conflicts.length,error:stats.error}));
}
const rows=JSON.parse(git('show',plan.riddles+':outputs/riddle-library/candidates.json').toString());
const rejects=JSON.parse(git('show',plan.riddles+':outputs/riddle-library/rejected-riddles.json').toString());
const blockPath='editorial/reviews/riddle-rejection-blocklist.json',block=map(JSON.parse(fs.readFileSync(blockPath)));
for(const r of rejects){assert(r.decision==='rejected');if(!block.has(r.id))block.set(r.id,r);}
fs.writeFileSync(blockPath,JSON.stringify([...block.values()],null,2)+'\n');
const accepted=rows.filter(r=>r.status==='accepted'&&r.editorial_review?.status==='accepted');
result.riddles={accepted:accepted.length,rejections:block.size,pending:rows.length-accepted.length,publication_clearance_missing:accepted.filter(r=>r.eligible_for_games!==true||r.rights_status==='owner_asserted_permission_unverified').length,published_new:0};
for(const r of accepted){if(r.eligible_for_games!==true||!['verified','public_domain','licensed','permission_verified'].includes(r.rights_status))continue;
 const e=db.entries.find(x=>x.id===r.word_id);if(!e||e.same_lexical_meaning_as||e.editorial?.disputed||block.has(r.id))continue;
 if(r.answer_illustration&&!e.illustrations?.senses?.some(s=>s.variants?.some(v=>v.id===r.answer_illustration.variant_id&&v.src===r.answer_illustration.src)))continue;
 if((e.riddles||[]).length>=10||(e.riddles||[]).some(x=>x.id===r.id||x.text===r.text))continue;
 (e.riddles??=[]).push(structuredClone(r));result.riddles.published_new++;
}
const numeric=JSON.parse(fs.readFileSync('editorial/number-notation-migration-20261211.json'));
result.numeric={moved:numeric.moved.length,existing:(db.notation_symbols||[]).length,still_in_lexicon:db.entries.filter(x=>/^\d+$/.test(x.lemma)).length};
assert.equal(result.numeric.still_in_lexicon,0);assert(numeric.moved.every(m=>db.notation_symbols.some(e=>e.id===m.id&&e.lemma===m.label)));
checkLibrary(db);
const manifest=store.create(destination,db);
result.staged=manifest.source_sha256;
fs.writeFileSync(reportFile,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({speech:result.speech,riddles:result.riddles,numeric:result.numeric,staged:result.staged}));
