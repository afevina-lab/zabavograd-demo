import {createRequire as createCanonicalRequire} from 'node:module';
const canonicalLibrary=()=>createCanonicalRequire(import.meta.url)('../scripts/library-source.cjs').readSource().db;
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=(p:string)=>JSON.parse(fs.readFileSync(p,'utf8'));
const db=canonicalLibrary();
const runtime=read('public/library.json');
const report=read('outputs/EDITORIAL_GAPS_20261123.json');
const active=read('outputs/ACTIVE_FORMS_20261123.json');
test('missing furniture parts, animal dwellings and products have concrete canonical IDs',()=>{
 const ids=new Set(db.entries.map((e:any)=>e.id));
 assert.equal(ids.size,db.entries.length);
 for(const lemma of ['дверца','сиденье','спинка','подлокотник','ножка','конюшня',
  'курятник','коровник','свинарник','крольчатник','улей','муравейник','скворечник',
  'яйцо','мёд','шерсть','мука','яичница']){
  assert(db.entries.some((e:any)=>e.lemma===lemma),'Missing '+lemma);
 }
 assert(report.words_added>=0);
});
test('new relationships are verified independently, bidirectional and never copied from FrameBank',()=>{
 const graph=read('public/semantic-graph.json');
 const migration=read('editorial/reports/library-normalization-20261204.json');
 const merged=new Map(migration.merged.map((r:any)=>[r.id,r.target_id]));
 for(const row of report.new_relations){
  const r=db.relations.find((r:any)=>r.id===row.id);
  if(!r){
   const old=migration.removed_relations.find((x:any)=>x.id===row.id);assert(old&&old.approval?.usable_for_generation===true&&old.provenance?.source==='zabavograd_editorial',row.id);
   const endpoints=[old.subject?.id,old.object?.id];
   const owners=db.entries.filter((e:any)=>endpoints.includes(e.id)||endpoints.some(id=>merged.get(id)===e.id));
   const scopes=owners.flatMap((e:any)=>[...(e.illustrations?.senses||[]).flatMap((s:any)=>(s.variants||[]).flatMap((v:any)=>v.scoped_relations||[])),...(e.variant_context_templates||[]).flatMap((v:any)=>v.scoped_relations||[])]);
   assert(scopes.some((s:any)=>s.source_relation_id===row.id&&endpoints.some(id=>(merged.get(id)??id)===s.target_id)), 'Migrated scoped relation missing '+row.id);
   continue;
  }
  assert.equal(r?.approval?.usable_for_generation,true,row.id);
  assert.equal(r?.provenance?.source,'zabavograd_editorial');
  assert(graph.by_entry[r.subject.id].some((l:any)=>l.relation_id===r.id&&l.target_id===r.object.id));
  assert(graph.by_entry[r.object.id].some((l:any)=>l.relation_id===r.id&&l.target_id===r.subject.id));
 }
 assert(!db.relations.some((r:any)=>r.provenance?.source==='framebank'&&r.approval?.usable_for_generation===true));
});
test('published paradigms match safe generation projection, preserving explicit disputes',()=>{
 const byId=new Map(runtime.map((w:any)=>[w.id,w]));
 const activeEntries=db.entries.filter((e:any)=>e.morphology?.data?.approved_form_subset?.usable_for_generation===true);
 assert(activeEntries.length>0);
 for(const row of activeEntries){
  const entry:any=byId.get(row.id);
  assert(entry,'Not in runtime '+row.id);
  assert.equal(entry.inflectionStatus,'machine_checked');
  const expected=createCanonicalRequire(import.meta.url)('../scripts/library-generation-data.cjs').generationData(row);
  assert.deepEqual(entry.inflections,expected.forms);
  assert.equal(entry.inflectionAutomaticCounting,!!expected.countForms);
 }
 assert(active.statistics.active_forms_existing>=0);
});
