'use strict';
// Exact retirement ledger: this is not a general permission to delete edges.
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const ledger=require('../editorial/semantic-property-retirements.json');
const additions=require('../editorial/semantic-scope-seed.json').entries||[];
const properties=new Set(['possibly_has_property','typically_has_property']);
const digest=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const retired=new Map(ledger.relations.map(r=>[r.id,r]));
const proposals=new Map(ledger.proposals.map(p=>[p.entry_id+'\0'+p.id,p]));
function removable(r){
 const approved=retired.get(r.id);
 return Boolean(approved&&approved.sha256===digest(r)&&properties.has(r.type)&&
  r.provenance?.revision==='machine-standard-lexical-v1'&&r.provenance.source==='zabavograd_editorial'&&
  r.approval?.human_reviewed===false&&r.approval.review_method==='exact_standard_fact');
}
function removableProposal(e,p){
 const approved=proposals.get(e.id+'\0'+p.id);
 return Boolean(approved&&approved.sha256===digest(p)&&properties.has(p.type)&&
  p.source==='zabavograd_editorial'&&p.status==='suggested'&&p.usable_for_generation===false);
}
function clean(db){
 const out=structuredClone(db),removed=out.relations.filter(removable);
 out.relations=out.relations.filter(r=>!removable(r));
 let removedProposals=0;
 for(const e of out.entries)if(e.semantic_review_proposals){
  e.semantic_review_proposals=e.semantic_review_proposals.filter(p=>{if(!removableProposal(e,p))return true;removedProposals++;return false;});
  if(!e.semantic_review_proposals.length)delete e.semantic_review_proposals;
 }
 for(const e of additions){
  const existing=out.entries.find(x=>x.id===e.id||x.lemma===e.lemma);
  if(existing){assert.equal(existing.id,e.id,'Curated spelling collision');assert.equal(existing.lemma,e.lemma);assert.equal(existing.part_of_speech,e.part_of_speech);}
  else out.entries.push(structuredClone(e));
 }
 return {db:out,stats:{removed:removed.length,removedProposals,removedRecords:removed.map(r=>[r.subject.lemma,r.type,r.object.lemma])}};
}
function verifyRelations(before,after){
 const oldIds=new Set(before.relations.map(r=>r.id));
 const afterIds=new Set(after.relations.map(r=>r.id));
 const survivors=before.relations.filter(r=>afterIds.has(r.id)||!removable(r));
 assert.deepEqual(after.relations.slice(0,survivors.length),survivors,'Protected relation removed, modified or reordered');
 for(const r of after.relations.slice(survivors.length)){
  assert(!oldIds.has(r.id),'Old or retired relation reinserted');
  assert(require('./library-standard-relations.cjs').verify(after,r),'Unapproved added relation');
 }
}
function verifyEntries(before,after){
 const appended=after.entries.slice(before.entries.length);
 const existing=new Set(before.entries.map(e=>e.id));
 assert.deepEqual(appended,additions.filter(e=>!existing.has(e.id)&&appended.some(x=>x.id===e.id)),'Unapproved entry addition');
 assert.deepEqual(after.entries.slice(0,before.entries.length).map(e=>e.id),before.entries.map(e=>e.id),'Entry deleted or reordered');
}
function verifyPlan(before,after){
 assert.deepEqual(after,require('./library-standard-relations.cjs').apply(before,null,{includeBulk:true}).db,'Candidate differs from exact curated plan');
 verifyRelations(before,after);verifyEntries(before,after);
}
function entryCount(db){
 let count=0;
 for(const entry of additions){const e=db.entries.find(x=>x.id===entry.id);if(e){assert.equal(e.lemma,entry.lemma);assert.equal(e.part_of_speech,'adjective');count++;}}
 return count;
}
function verifyPublishedRelations(before,after){
 const next=new Map(after.relations.map(r=>[r.id,r]));let removed=0;
 assert.equal(next.size,after.relations.length,'Duplicate published edge');
 for(const r of before.relations){
  if(next.has(r.id)){assert.deepEqual(next.get(r.id),r,'Existing game relation changed '+r.id);continue;}
  const pinned=retired.get(r.id);
  assert(pinned&&pinned.game_sha256===digest(r)&&properties.has(r.type)&&r.provenance?.revision==='machine-standard-lexical-v1','Protected published relation removed '+r.id);
  removed++;
 }
 return {removed,added:after.relations.filter(r=>!before.relations.some(p=>p.id===r.id)).length};
}
module.exports={clean,removable,removableProposal,verifyRelations,verifyEntries,verifyPlan,entryCount,verifyPublishedRelations};
