'use strict';
const assert=require('node:assert/strict');
const input=require('../editorial/semantic-scope-bulk.json');
const types=new Set(['possibly_has_property','typically_has_property','possibly_does','typically_does','typical_voice']);
const pairKey=(t,a,b)=>JSON.stringify([t,a,b]);
const cache=new WeakMap();
function resolve(db){
 if(cache.has(db))return cache.get(db);
 assert.equal(input.schema,'semantic_scope_bulk_v1');
 const index=new Map();
 for(const e of db.entries){if(e.kind!=='word'||e.language!=='ru'||e.same_lexical_meaning_as)continue;(index.get(e.lemma)||index.set(e.lemma,[]).get(e.lemma)).push(e);}
 const pos=e=>e.part_of_speech||e.legacy_source?.raw?.part_of_speech;
 const facts=new Map(),ambiguous=new Map(),missing=new Set();
 for(const g of input.groups){
  assert(types.has(g.type)&&Array.isArray(g.subjects)&&Array.isArray(g.values));
  const property=g.type.endsWith('_property');
  for(const label of g.subjects)for(const value of g.values){
   const aa=(index.get(label)||[]).filter(e=>!['verb','adjective','adverb','preposition','pronoun'].includes(pos(e))&&(!g.category||e.categories.some(c=>c.path===g.category||c.path.startsWith(g.category+'/'))));
   const bb=(index.get(value)||[]).filter(e=>pos(e)===(property?'adjective':'verb'));
   if(!aa.length||!bb.length){missing.add(JSON.stringify([g.type,label,value,g.category||'']));continue;}
   const senseAmbiguous=e=>(e.illustrations?.senses||[]).length>1;
   for(const a of aa)for(const b of bb){
    if(a.id===b.id)continue;
    const k=pairKey(g.type,a.id,b.id),row=[g.type,a.id,a.lemma,b.id,b.lemma];
    if(aa.length===1&&bb.length===1&&!senseAmbiguous(a)&&!senseAmbiguous(b)){facts.set(k,row);ambiguous.delete(k);}
    else if(!facts.has(k))ambiguous.set(k,{type:g.type,subject:{id:a.id,lemma:a.lemma,meaning:a.meaning??null},object:{id:b.id,lemma:b.lemma,meaning:b.meaning??null},reason:'Неоднозначное сопоставление слова или значения; подтвердить применимость признака/действия вручную.'});
   }
  }
 }
 const out={facts:[...facts.values()],keys:new Set(facts.keys()),ambiguous:[...ambiguous.values()],missing:[...missing]};
 cache.set(db,out);return out;
}
function addReview(db,ops){
 const helper=require('./library-semantic-proposals.cjs'),seen=new Set();
 for(const r of db.relations){const a=r.subject?.id??r.child?.id,b=r.object?.id??r.parent?.id;if(a&&b&&types.has(r.type))seen.add(helper.pairKey(r.type,a,b));}
 for(const e of db.entries)for(const p of e.semantic_review_proposals||[])if(types.has(p.type))seen.add(helper.pairKey(p.type,p.subject.id,p.object.id));
 const chosen=[];
 for(const p of ops){const k=helper.pairKey(p.type,p.subject.id,p.object.id);if(seen.has(k))continue;seen.add(k);chosen.push(p);}
 let out=db;
 for(let i=0;i<chosen.length;i+=30)out=helper.plan(out,chosen.slice(i,i+30)).db;
 return {db:out,added:chosen.length};
}
module.exports={resolve,addReview,pairKey};
