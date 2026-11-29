'use strict';
// Topic membership is edited through exact per-entry snapshots. This workflow
// cannot alter phonetics, morphology, images, meanings, IDs or semantic edges.
const assert=require('node:assert/strict');
const {fingerprint}=require('./library-store.cjs');
const importer=require('./library-import.cjs');
function plan(db,packet){
 assert.equal(packet.version,1);assert.equal(packet.source_sha256,fingerprint(db),'Stale topic review');
 assert(packet.import_operations.every(o=>o.type==='create_noun'),'Topic review imports nouns only');
 const out=structuredClone(db),paths=new Set(out.categories.map(c=>c.path));
 for(const category of packet.add_categories){
  assert(!paths.has(category.path),'Category already exists');
  assert.deepEqual(Object.keys(category).sort(),['parent_paths','path']);
  assert(category.parent_paths.every(p=>paths.has(p)),'Unknown category parent');
  out.categories.push(structuredClone(category));paths.add(category.path);
 }
 const entries=new Map(out.entries.map(e=>[e.id,e])),seen=new Set();
 for(const op of packet.category_changes){
  assert.deepEqual(Object.keys(op).sort(),['before','categories','id','lemma']);
  assert(!seen.has(op.id),'Repeated topic edit');seen.add(op.id);
  const e=entries.get(op.id);assert(e&&e.lemma===op.lemma,'Unknown sense');
  assert.deepEqual(e.categories,op.before,'Category snapshot changed');
  assert(op.categories.length&&new Set(op.categories.map(c=>c.path)).size===op.categories.length,'Invalid memberships');
  for(const c of op.categories){assert.deepEqual(Object.keys(c).sort(),['default_selection','path']);assert(paths.has(c.path)&&typeof c.default_selection==='boolean');}
  e.categories=structuredClone(op.categories);
 }
 let next=out;
 for(let i=0;i<packet.import_operations.length;i+=30)next=importer.plan(next,packet.import_operations.slice(i,i+30)).db;
 const oldIds=new Set(db.entries.map(e=>e.id));
 for(const e of next.entries)if(!oldIds.has(e.id)){
  const op=packet.import_operations.find(o=>importer.nounId(o.lemma)===e.id);assert(op);
  e.selection.base_weight=op.proposed_weight;e.lexical_eligible_by_default=true;
  e.categories=e.categories.map(c=>({...c,default_selection:true}));
  e.editorial.note+=' Состав и лексическая тема согласованы автором; формы, фонетика и иллюстрация ожидают отдельной проверки.';
 }
 assert.deepEqual(next.relations,db.relations);
 for(let i=0;i<db.entries.length;i++){
  const original=structuredClone(db.entries[i]),changed=next.entries[i];
  original.categories=changed.categories;assert.deepEqual(changed,original,'Unrelated existing data changed');
 }
 return next;
}
function verifyPublishedCategories(id,before,after,packet){
 if(JSON.stringify(before)===JSON.stringify(after))return;
 const op=packet.runtime_category_changes.find(x=>x.id===id);
 assert(op,'Unreviewed published categories '+id);
 assert.deepEqual(before,op.before,'Published category snapshot differs '+id);
 assert.deepEqual(after,op.after,'Unexpected published category result '+id);
}
function verifyPublishedLabel(id,before,after,packet){
 if(before===after)return;
 const op=packet.import_operations.find(o=>o.proper_name===true&&importer.nounId(o.lemma)===id);
 assert(op&&before===op.lemma.toLocaleLowerCase('ru')&&after===op.lemma,'Unreviewed published label '+id);
}
module.exports={plan,verifyPublishedCategories,verifyPublishedLabel};
