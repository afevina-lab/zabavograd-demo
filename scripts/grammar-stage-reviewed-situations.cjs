'use strict';
// Reusable editorial stage: verify existing candidate role labels and senses,
// approve only explicitly reviewed situations, and build a canonical candidate.
// No game consumes this review packet; the sole source stays library-modules.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {prepare,validateFrames}=require('./grammar-review.cjs');
const {validateCandidates}=require('./check-speech-frame-candidates.cjs');
const {readSource}=require('./library-source.cjs');
const store=require('./library-store.cjs');
const revision='speech-situation-review-20261215-v1';
const decisions=[
 ['feed-cat','кормить','кормить кошку рыбой',[['agent','nom','',true,['девочка','мальчик','мама']],['recipient','acc','',true,['кошка','кот']],['food','ins','',false,['рыба']]]],
 ['cut-vegetables','резать','резать продукты ножом',[['agent','nom','',true,['повар','мама','папа']],['patient','acc','',true,['огурец','морковь','яблоко']],['instrument','ins','',false,['нож']]]],
 ['wash-dishes','мыть','мыть посуду губкой',[['agent','nom','',true,['папа','мама','мальчик']],['patient','acc','',true,['тарелка','чашка','кружка']],['instrument','ins','',false,['губка']]]],
 ['wash-face','мыть','мыть лицо или руки',[['agent','nom','',true,['девочка','мальчик','мама']],['patient','acc','',true,['лицо','рука']],['instrument','ins','',false,['мыло']]]],
 ['draw-picture','рисовать','рисовать предмет инструментом',[['agent','nom','',true,['девочка','мальчик','мама']],['patient','acc','',true,['дом','роза','кошка']],['instrument','ins','',false,['карандаш','фломастер','кисть']]]],
 ['give-gift','дарить','дарить вещь кому-либо',[['agent','nom','',true,['мальчик','девочка','мама']],['patient','acc','',true,['роза','тюльпан','игрушка']],['recipient','dat','',true,['мама','бабушка','папа']]]],
 ['meow','мяукать','издавать мяуканье',[['agent','nom','',true,['кошка','кот']]]],
 ['bark','лаять','издавать лай',[['agent','nom','',true,['собака']]]],
 ['stroke-pet','гладить','поглаживать животное рукой',[['agent','nom','',true,['девочка','мальчик','мама']],['patient','acc','',true,['кот','кошка','собака']]]],
 ['iron-clothes','гладить','разглаживать одежду утюгом',[['agent','nom','',true,['мама','папа']],['patient','acc','',true,['рубашка','куртка']],['instrument','ins','',false,['утюг']]]]
];
function plan(db){
 validateCandidates(db);
 const byId=new Map(db.entries.map(e=>[e.id,e]));
 const label=id=>byId.get(id)?.lemma;
 const valid=id=>{const e=byId.get(id);return e&&e.part_of_speech==='noun'&&!e.same_lexical_meaning_as&&!e.editorial?.disputed&&!['disputed','rejected'].includes(e.editorial?.status);};
 const exact=word=>{const rows=db.entries.filter(e=>e.lemma===word&&valid(e.id));return rows.length===1?rows[0].id:null;};
 const records=[],approved=[],skipped=[];
 function add(key,verbId,intent,roles,note){
  assert(roles.every(r=>r.allowed_entry_ids.every(valid)),'Ambiguous or rejected participant in '+key);
  const rec={source:'editorial',source_record_id:key,candidate_type:'valency_pattern',entry_id:verbId,review_status:'suggested',usable_for_generation:false};
  records.push(rec);
  approved.push({key:require('./grammar-review.cjs').candidateKey(rec),action:'accept',verb_id:verbId,semantic_intent:intent,roles,review:{sense_checked:true,grammar_checked:true,typical_for_children:true,independent_authoring:true,publication_clearance:true},note});
 }
 for(const [suffix,lemma,intent,expected] of decisions){
  const key='frame-candidate-20261109-'+suffix,source=db.speech_frame_candidates.find(f=>f.id===key);
  assert(source,'Missing source '+key);
  assert.equal(label(source.verb_id),lemma);assert.equal(source.semantic_intent,intent);
  assert.deepEqual(source.roles.map(r=>[r.role,r.case,r.preposition,r.required,r.allowed_entry_ids.map(label)]),expected,'Reviewed participants changed: '+key);
  if(suffix==='stroke-pet')assert.equal(byId.get(source.verb_id).meaning,'поглаживать рукой человека или животное');
  if(suffix==='iron-clothes')assert.equal(byId.get(source.verb_id).meaning,'разглаживать одежду или бельё утюгом');
  const roles=structuredClone(source.roles);
  // Ordinary educational material: avoid generic singular hand-washing,
  // toy gifts to adults and ironing jackets without a material qualification.
  if(suffix==='wash-face')roles[1].allowed_entry_ids=roles[1].allowed_entry_ids.filter(id=>label(id)==='лицо');
  if(suffix==='give-gift')roles[1].allowed_entry_ids=roles[1].allowed_entry_ids.filter(id=>label(id)!=='игрушка');
  if(suffix==='iron-clothes')roles[1].allowed_entry_ids=roles[1].allowed_entry_ids.filter(id=>label(id)==='рубашка');
  if(suffix==='cut-vegetables'){
   const bread=exact('хлеб');if(bread)roles[1].allowed_entry_ids.push(bread);else skipped.push('хлеб: нет единственного пригодного ID');
   // The existing partial instrument frame also lists scissors. Never add
   // scissors here; cutting paper is a separate independently reviewed sense.
   assert(roles[2].allowed_entry_ids.every(id=>label(id)==='нож'));
   const paper=exact('бумага'),scissors=exact('ножницы');
   const boy=exact('мальчик'),girl=exact('девочка');
   if(paper&&scissors&&boy&&girl){
    add('cut-paper-20261215',source.verb_id,'резать бумагу ножницами',[
     {role:'agent',case:'nom',preposition:'',required:true,allowed_entry_ids:[boy,girl]},
     {role:'patient',case:'acc',preposition:'',required:true,allowed_entry_ids:[paper]},
     {role:'instrument',case:'ins',preposition:'',required:false,allowed_entry_ids:[scissors]}
    ],'Отдельная бытовая ситуация: ножницы не допускаются в пищевой рамке.');
   }else skipped.push('резать бумагу ножницами: неоднозначный или отсутствующий ID');
  }
  add(key,source.verb_id,source.semantic_intent,roles,'Редакторская автоматизированная проверка точных значений, типичности и совместимости участников; не ручное утверждение автора.');
 }
 const result=prepare(db,[{schema:'linguistic_suggestions_v1',source:'editorial',purpose:'review_only',source_revision:revision,records}],{schema:'speech_frame_decisions_v1',decisions:approved});
 for(const f of result.speech_frames)if(f.attribution?.source_revision===revision)f.review.human_reviewed=false;
 validateFrames(result);validateCandidates(result);
 assert.deepEqual(result.entries,db.entries);assert.deepEqual(result.relations,db.relations);assert.deepEqual(result.categories,db.categories);
 require('./validate-library-contract.cjs').validateLibrary(result);
 return {db:result,reviewed:approved.length,skipped,added:result.speech_frames.length-(db.speech_frames||[]).length};
}
function stage(current,output){
 const p=plan(current.db),built=store.build(p.db),delta=store.delta(current.manifest,built.manifest);
 assert.deepEqual(delta.added,[]);assert.deepEqual(delta.removed,[]);
 assert(delta.modified.every(f=>f==='metadata.json'),'Unexpected data changes');
 if(output)store.create(output,p.db);
 return {reviewed:p.reviewed,added:p.added,skipped:p.skipped,source_sha256:current.source_sha256,result_source_sha256:built.manifest.source_sha256,delta,metadata:built.manifest.files['metadata.json'],top_keys:built.manifest.top_keys,added_frames:p.db.speech_frames.filter(f=>!current.db.speech_frames.some(x=>x.id===f.id)),new_history:(p.db.speech_frame_review_history||[]).filter(f=>!(current.db.speech_frame_review_history||[]).some(x=>x.id===f.id))};
}
if(require.main===module){
 const current=readSource();const output=process.argv[2];if(!output)throw Error('Usage: grammar-stage-reviewed-situations.cjs NEW_MODULE_DIRECTORY');
 const loaded=store.load(current.path);assert.equal(loaded.source_sha256,current.sha256);
 console.log(JSON.stringify(stage(loaded,output),null,2));
}
module.exports={plan,stage};
