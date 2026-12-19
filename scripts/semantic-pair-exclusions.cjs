'use strict';
const assert=require('node:assert/strict');
const seed=require('../editorial/semantic-pair-exclusions.json');
function resolve(db){
 const byLemma=new Map(),paths=new Set(db.categories.map(c=>c.path)),out=new Map(),skipped=[];
 for(const e of db.entries){
  if(e.kind!=='word'||e.language!=='ru'||e.same_lexical_meaning_as||e.editorial?.disputed||['disputed','rejected'].includes(e.editorial?.status))continue;
  const rows=byLemma.get(e.lemma)||[];rows.push(e);byLemma.set(e.lemma,rows);
 }
 for(const rule of seed.rules){
  assert(rule.type && rule.reason && rule.subject,'Incomplete exclusion rule');
  assert(rule.subject!=='кошка'||rule.type!=='eats'||!(rule.targets||[]).includes('трава'),'Cat grass is not a teaching association');
  const subjects=byLemma.get(rule.subject)||[];
  if(subjects.length!==1||(subjects[0].illustrations?.senses||[]).length>1){skipped.push({subject:rule.subject,reason:'ambiguous_or_missing_subject'});continue;}
  const targetIds=[];
  for(const name of rule.targets||[]){
   const targets=byLemma.get(name)||[];
   if(targets.length!==1||(targets[0].illustrations?.senses||[]).length>1){skipped.push({subject:rule.subject,target:name,reason:'ambiguous_or_missing_target'});continue;}
   targetIds.push(targets[0].id);
  }
  const categories=(rule.targetCategories||[]).filter(p=>{if(paths.has(p))return true;skipped.push({subject:rule.subject,category:p,reason:'missing_category'});return false;});
  const subject=subjects[0],rows=out.get(subject.id)||[];
  if(targetIds.length||categories.length)rows.push({type:rule.type,targetIds:[...new Set(targetIds)],targetCategories:categories});
  out.set(subject.id,rows);
 }
 return {byId:out,skipped};
}
module.exports={resolve};
if(require.main===module){
 const {db}=require('./library-source.cjs').readSource(),r=resolve(db);
 console.log(JSON.stringify({subjects:r.byId.size,rules:[...r.byId.values()].flat().length,targets:[...r.byId.values()].flat().reduce((n,r)=>n+r.targetIds.length,0),skipped:r.skipped}));
}
