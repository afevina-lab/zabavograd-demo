'use strict';
// Graph-first audit and candidate migration. Never copy a draft participant
// list into a new approved frame. The modular source remains authoritative.
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const {validateFrames}=require('./grammar-review.cjs');
const {validateCandidates}=require('./check-speech-frame-candidates.cjs');
const {validateExport,relationPolicy}=require('./semantic-review.cjs');
const {readSource}=require('./library-source.cjs');
const store=require('./library-store.cjs');
const roleTypes={agent:['typically_does','typical_voice'],instrument:['used_for'],patient:['typical_patient_of']};
const ordinary=e=>!e.characteristicness||e.characteristicness==='characteristic';
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0,24);
const rev='graph-first-speech-20261215-v1';
function audit(db){
 const graph=validateExport(db),types={},roles={},review=[];
 for(const e of graph.relations)(types[e.type]??={count:0,subjects:new Set(),objects:new Set()}).count++,types[e.type].subjects.add(e.subject_id),types[e.type].objects.add(e.object_id);
 const incoming=new Map();
 for(const e of graph.relations){const k=e.type+'|'+e.object_id;(incoming.get(k)||incoming.set(k,[]).get(k)).push(e);}
 for(const [status,frames] of [['verified',db.speech_frames||[]],['suggested',db.speech_frame_candidates||[]]])for(const f of frames){
  const row={id:f.id,verb_id:f.verb_id,status,roles:[]};
  for(const s of f.roles){
   const types=roleTypes[s.role]||[],pool=new Set(types.flatMap(t=>(incoming.get(t+'|'+f.verb_id)||[]).filter(ordinary).map(e=>e.subject_id)));
   const ids=s.allowed_entry_ids||[],already=ids.filter(id=>pool.has(id)),missing=ids.filter(id=>!pool.has(id)),extra=[...pool].filter(id=>!ids.includes(id));
   const summary=roles[s.role]??={slots:0,links:0,already:0,missing:0,exact:0,unsupported:0};
   summary.slots++;summary.links+=ids.length;summary.already+=already.length;summary.missing+=missing.length;
   if(!types.length)summary.unsupported++;
   if(ids.length&&!missing.length&&!extra.length)summary.exact++;
   row.roles.push({role:s.role,relations:types,already,missing,extra,exact:ids.length>0&&!missing.length&&!extra.length});
  }
  review.push(row);
 }
 return {verified:(db.speech_frames||[]).length,drafts:(db.speech_frame_candidates||[]).length,relations:graph.relations.length,types:Object.fromEntries(Object.entries(types).map(([k,v])=>[k,{count:v.count,subjects:v.subjects.size,objects:v.objects.size}])),roles,review};
}
function plan(db){
 validateFrames(db);validateCandidates(db);
 const report=audit(db),out=structuredClone(db),byId=new Map(out.entries.map(e=>[e.id,e]));
 const good=e=>e&&e.part_of_speech==='noun'&&!e.same_lexical_meaning_as&&!e.editorial?.disputed&&!['disputed','rejected'].includes(e.editorial?.status);
 const exact=lemma=>{const a=out.entries.filter(e=>e.lemma===lemma&&good(e));return a.length===1?a[0].id:null;};
 const expected=(id,lemma,pos)=>{const e=byId.get(id);assert(e&&e.lemma===lemma&&e.part_of_speech===pos,'Sense changed: '+id);return id;};
 const migrated=[],added=[],skipped=[],addedRelations=[];
 // Only replace an established slot when the existing semantic graph
 // has exactly the same participants. Never broaden a sense implicitly.
 for(const f of out.speech_frames){
  const row=report.review.find(x=>x.id===f.id);
  for(const s of f.roles){
   const match=row.roles.find(x=>x.role===s.role);
   if(!s.selector&&match.exact&&!s.preposition&&((s.role==='instrument'&&s.case==='ins')||(s.role==='agent'&&s.case==='nom')||(s.role==='patient'&&s.case==='acc'))){
    delete s.allowed_entry_ids;s.selector={relations:match.relations};migrated.push({frame:f.id,role:s.role});
   }
  }
 }
 function edge(type,subject,object,extra={}){
  const prior=out.relations.find(r=>r.type===type&&(r.subject||r.child)?.id===subject&&(r.object||r.parent)?.id===object);
  if(prior){assert(prior.approval?.usable_for_generation===true,'Existing unresolved semantic fact '+prior.id);return prior.id;}
  const id='semantic-'+hash([type,subject,object]);
  out.relations.push({id,type,subject:{id:subject,lemma:byId.get(subject).lemma},object:{id:object,lemma:byId.get(object).lemma},inverse_type:relationPolicy(type).inverse,approval:{status:'verified',usable_for_generation:true,sense_checked:true,typical_for_children:true},provenance:{source:'zabavograd_editorial',authorship:'independent',revision:rev,method:'editorial_graph_review'},characteristicness:'characteristic',...extra});
  addedRelations.push(id);return id;
 }
 function frame(verbId,intent,roles,constraints){
  const id='frame-'+hash([verbId,intent,roles,constraints||[]]);
  if(out.speech_frames.some(f=>f.id===id))return;
  out.speech_frames.push({id,verb_id:verbId,semantic_intent:intent,roles,...(constraints?{constraints}:{}),status:'verified',usable_for_generation:true,review:{sense_checked:true,grammar_checked:true,typical_for_children:true,independent_authoring:true,publication_clearance:true,human_reviewed:false},attribution:{source:'editorial',source_revision:rev,editorial_derivation:true},note:'Грамматическая модель опирается на проверенный семантический граф, без списков участников.'});added.push(id);
 }
 const role=(role,case_,preposition,required,relations,extra={})=>({role,case:case_,preposition,required,selector:{relations,...extra}});
 // The existing voice graph already supplies cats/kittens and dogs/puppies.
 // Review the grammar only. The draft actor lists are not imported.
 for(const [verbId,lemma] of [['ru-action-20261109-0096','мяукать'],['ru-action-20261109-0080','лаять']]){
  expected(verbId,lemma,'verb');
  frame(verbId,lemma,[role('agent','nom','',true,['typical_voice'])]);
 }
 // Independently checked grammatical patterns: these verb senses permit
 // absolute usage without an expressed complement. Participants come only
 // from the existing verified typically_does graph, never a repeated list.
 const absolute=[
 ['ru-action-20261109-0123','пастись'],['ru-action-20261109-0045','жевать'],
 ['ru-action-20261109-0042','ехать'],['ru-action-20261109-0083','летать'],
 ['ru-action-20261109-0133','плыть'],['ru-action-20261109-0001','бегать'],
 ['ru-new-20261102-0081','прыгать'],['ru-action-20261109-0073','копать'],
 ['ru-action-20261109-0131','плавать'],['ru-action-20261109-0233','умываться'],
 ['ru-action-20261109-0208','спать'],['ru-action-20261109-0071','клевать'],
 ['ru-action-20261109-0139','ползать'],['ru-action-20261109-0132','плакать'],
 ['ru-action-20261109-0040','ездить'],['ru-action-20261109-0168','работать'],
 ['ru-action-20261109-0127','петь'],['ru-action-20261109-0217','танцевать'],
 ['ru-action-20261109-0182','расти'],['ru-action-20261109-0243','цвести'],
 ['ru-action-20261109-0218','таять'],['ru-action-20261109-0122','падать'],
 ['ru-action-20261109-0220','течь'],['ru-action-20261109-0025','гореть'],
 ['ru-action-20261109-0191','светить']
 ];
 for(const [id,lemma] of absolute){expected(id,lemma,'verb');frame(id,lemma,[role('agent','nom','',true,['typically_does'])]);}
 const cut=expected('ru-sem-20261105-8e48d4c','резать','verb');
 const knife=expected('ru-home-20261105-a7f282c0','нож','noun'),scissors=expected('ru-home-20261105-62ced432','ножницы','noun');
 const veg=expected('ru-plant-20261104-d0bed0b2d0bed189','овощ','noun'),fruit=expected('ru-r-add-d184d180d183d0bad182','фрукт','noun');
 const graph=validateExport(db);
 function descendants(root){const ids=new Set([root]);let changed=true;while(changed){changed=false;for(const e of graph.relations)if(e.type==='is_a'&&ids.has(e.object_id)&&!ids.has(e.subject_id)){ids.add(e.subject_id);changed=true;}}return [...ids];}
 // Exclude less characteristic whole targets from the inherited ordinary
 // cutting fact, not from individual generated sentences.
 const avoid=new Set(['фасоль','горох','чеснок','финик','личи','кокос','кукуруза','спаржа','шпинат','укроп','петрушка','хрен']);
 const food=[veg,fruit];
 for(const root of food){
  const exceptions=descendants(root).filter(id=>avoid.has(byId.get(id)?.lemma));
  edge('typical_patient_of',root,cut,{inherit_to_subtypes:true,inherit_exclude_ids:exceptions});
  edge('tool_applies_to',knife,root,{action_ids:[cut],inherit_to_subtypes:true,inherit_exclude_ids:exceptions});
 }
 const bread=exact('хлеб'),paper=exact('бумага');
 if(bread){food.push(bread);edge('typical_patient_of',bread,cut);edge('tool_applies_to',knife,bread,{action_ids:[cut]});}else skipped.push('хлеб: неоднозначный/отсутствующий ID');
 if(paper){edge('typical_patient_of',paper,cut);edge('tool_applies_to',scissors,paper,{action_ids:[cut]});}else skipped.push('бумага: неоднозначный/отсутствующий ID');
 const constraint=[{from_role:'instrument',to_role:'patient',relation:'tool_applies_to',action_scoped:true,inherit_target:true}];
 frame(cut,'резать продукты',[
  role('agent','nom','',true,['typically_does']),
  role('patient','acc','',true,['typical_patient_of'],{inherit:true,category_ids:food}),
  role('instrument','ins','',false,['used_for'])
 ],constraint);
 // No verified paper-cutting subject yet: the corresponding frame supplies
 // phrases only. Do not silently borrow a cook or copy a draft agent list.
 if(paper)frame(cut,'резать бумагу',[
  role('patient','acc','',true,['typical_patient_of'],{category_ids:[paper]}),
  role('instrument','ins','',true,['used_for'])
 ],constraint);
 validateFrames(out);validateCandidates(out);validateExport(out);
 require('./validate-library-contract.cjs').validateLibrary(out);
 assert.deepEqual(out.entries,db.entries);assert.deepEqual(out.categories,db.categories);
 return {db:out,report,migrated,added,addedRelations,skipped,categoryReview:food.map(id=>({id,label:byId.get(id).lemma,members:descendants(id).map(x=>byId.get(x)?.lemma)}))};
}
function stage(current,output){
 const p=plan(current.db),built=store.build(p.db),delta=store.delta(current.manifest,built.manifest);
 assert.deepEqual(delta.added,[]);assert.deepEqual(delta.removed,[]);
 assert(delta.modified.every(f=>f==='metadata.json'||f==='relation-order.json'||f.startsWith('relations/')),'Unexpected data changes');
 if(output)store.create(output,p.db);
 return {audit:p.report,migrated:p.migrated,added:p.added,addedRelations:p.addedRelations,skipped:p.skipped,categoryReview:p.categoryReview,source_sha256:current.source_sha256,result_source_sha256:built.manifest.source_sha256,delta,db:p.db};
}
if(require.main===module){
 const current=readSource();const output=process.argv[2];if(!output)throw Error('Usage: grammar-stage-reviewed-situations.cjs NEW_MODULE_DIRECTORY');
 const loaded=store.load(current.path);assert.equal(loaded.source_sha256,current.sha256);
 const {db,...report}=stage(loaded,output);console.log(JSON.stringify(report,null,2));
}
module.exports={audit,plan,stage};
