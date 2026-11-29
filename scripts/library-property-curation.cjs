'use strict';
// A past correction set; live updates are governed by the current transaction and schema.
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
module.exports={clean,removable,removableProposal};
