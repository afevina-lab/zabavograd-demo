'use strict';
// Independently checked ordinary facts, exact sense IDs; not a general automatic
// approval of dictionary matches. Only these facts can use this provenance.
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const facts=[...require('../editorial/semantic-scope-seed.json').facts,
  [
    "is_a",
    "ru-new-20261102-0089",
    "пятиугольник",
    "ru-new-20261102-0091",
    "многоугольник"
  ],
  [
    "is_a",
    "ru-new-20261102-0085",
    "треугольник",
    "ru-new-20261102-0091",
    "многоугольник"
  ],
  [
    "is_a",
    "ru-new-20261102-0090",
    "шестиугольник",
    "ru-new-20261102-0091",
    "многоугольник"
  ],
  [
    "instance_of",
    "ru-r-add-d0b2d0b5d0bdd0b5d180d0b0",
    "венера",
    "ru-new-20261108-70a763e9e7",
    "планета"
  ],
  [
    "instance_of",
    "ru-r-add-d181d0b0d182d183d180d0bd",
    "сатурн",
    "ru-new-20261108-70a763e9e7",
    "планета"
  ],
  [
    "instance_of",
    "ru-r-add-d0bcd0b5d180d0bad183d180d0b8d0b9",
    "меркурий",
    "ru-new-20261108-70a763e9e7",
    "планета"
  ],
  [
    "instance_of",
    "ru-r-add-d0bcd0b0d180d181",
    "марс",
    "ru-new-20261108-70a763e9e7",
    "планета"
  ],
  [
    "is_a",
    "ru-r-add-d0b1d0bed180d189",
    "борщ",
    "ru-noun-20261109-0061",
    "суп"
  ],
  [
    "is_a",
    "ru-new-20261102-0039",
    "сарафан",
    "ru-noun-20261109-0001",
    "платье"
  ],
  [
    "is_a",
    "ru-noun-20261109-0004",
    "джинсы",
    "ru-noun-20261109-0003",
    "брюки"
  ],
  [
    "is_a",
    "modular-noun-d94e5d30943ddc81fc29dcd2",
    "джип",
    "ru-noun-20261109-0067",
    "автомобиль"
  ],
  [
    "is_a",
    "ru-r-add-d0b3d180d183d0bed0b2d0b8d0ba",
    "грузовик",
    "ru-noun-20261109-0067",
    "автомобиль"
  ],
  [
    "synonym",
    "ru-new-20261108-53796f6d09",
    "штаны",
    "ru-noun-20261109-0003",
    "брюки"
  ],
  [
    "part_of",
    "ru-new-20261102-0022",
    "рог",
    "ru-r-004",
    "баран"
  ],
  [
    "part_of",
    "ru-new-20261102-0023",
    "крыло",
    "ru-r-extra-007",
    "сорока"
  ]
];
const key=(t,a,b)=>JSON.stringify([t,...(t==='synonym'||t==='antonym'?[a,b].sort():[a,b])]);
const hash=x=>crypto.createHash('sha256').update(x).digest('hex').slice(0,24);
const inverse={is_a:'has_instance',instance_of:'has_instance',part_of:'has_part',synonym:'synonym',used_for:'purpose_of',typically_contains:'typically_found_in',made_from:'ingredient_for',typically_has_property:'typical_property_of',contrasts_with:'contrasts_with',possibly_has_property:'possible_property_of',possibly_does:'possible_action_of',typically_does:'typical_action_of',typical_voice:'voice_of',eats:'food_of',needs_tool:'tool_for',belongs_to:'has_owned_part',dwells_in:'dwelling_of',produces:'produced_by',made_of:'material_of',antonym:'antonym'};
const bulk=require('./library-semantic-bulk.cjs');
const extra=require('../editorial/priority-standard-relations.json').facts;
const extraKey=(t,a,b)=>JSON.stringify([t,a,b]);
const extraSet=new Set(extra.map(f=>extraKey(...f)));
function resolvedFacts(db,target){const index=new Map();for(const e of db.entries){if(e.kind!=='word'||e.language!=='ru'||e.same_lexical_meaning_as||e.editorial?.disputed||['disputed','rejected'].includes(e.editorial?.status))continue;const arr=index.get(e.lemma)||[];arr.push(e);index.set(e.lemma,arr);}return extra.flatMap(([t,al,bl])=>{const a=index.get(al)||[],b=index.get(bl)||[];if(a.length!==1||b.length!==1||(a[0].illustrations?.senses||[]).length>1||(b[0].illustrations?.senses||[]).length>1||a[0].id===b[0].id||!target.has(a[0].id)&&!target.has(b[0].id))return [];if(['used_for','typically_does'].includes(t)&&b[0].part_of_speech!=='verb'&&b[0].legacy_source?.raw?.part_of_speech!=='verb')return [];return [[t,a[0].id,al,b[0].id,bl]];});}
const byFact=new Map(facts.map(([t,a,al,b,bl])=>[key(t,a,b),[t,a,al,b,bl]]));
function verify(db,r){
 const f=byFact.get(key(r.type,r.subject?.id,r.object?.id))||(extraSet.has(extraKey(r.type,r.subject?.lemma,r.object?.lemma))?[r.type,r.subject.id,r.subject.lemma,r.object.id,r.object.lemma]:null);if(!f&&!bulk.resolve(db).keys.has(bulk.pairKey(r.type,r.subject?.id,r.object?.id)))return false;
 const checked=f||[r.type,r.subject.id,r.subject.lemma,r.object.id,r.object.lemma];
 const [t,a,al,b,bl]=checked;
 const entries=new Map(db.entries.map(e=>[e.id,e]));
 return r.id==='semantic-standard-'+hash(key(t,a,b))&&r.subject.id===a&&r.subject.lemma===al&&r.object.id===b&&r.object.lemma===bl&&entries.get(a)?.lemma===al&&entries.get(b)?.lemma===bl&&r.inverse_type===inverse[t]&&r.provenance?.source==='zabavograd_editorial'&&r.provenance.authorship==='independent'&&r.provenance.revision==='machine-standard-lexical-v1'&&r.approval?.review_method==='exact_standard_fact'&&r.approval.human_reviewed===false;
}
function apply(db,target=null,{includeBulk=false}={}){
 const cleanup=includeBulk?require("./library-property-curation.cjs").clean(db):{db:structuredClone(db),stats:{removed:0,removedProposals:0}};
 const out=cleanup.db,entries=new Map(out.entries.map(e=>[e.id,e]));
 const active=new Set(out.relations.flatMap(r=>{
  const a=r.subject?.id??r.child?.id,b=r.object?.id??r.parent?.id;if(!a||!b)return[];
  return [r.type==='has_part'?key('part_of',b,a):key(r.type,a,b)];
 }));
 const batch=includeBulk?bulk.resolve(out):null;
 let added=0,resolved=0;const addedRecords=[];
 for(const [t,a,al,b,bl] of [...facts,...(target?resolvedFacts(db,target):[]),...(batch?batch.facts:[])]){
  const x=entries.get(a),y=entries.get(b);
  if(!x||!y||x.lemma!==al||y.lemma!==bl||x.same_lexical_meaning_as||y.same_lexical_meaning_as)continue;
  const k=key(t,a,b);
  if(!active.has(k)){
   const r={id:'semantic-standard-'+hash(k),type:t,subject:{id:a,lemma:al},object:{id:b,lemma:bl},inverse_type:inverse[t],approval:{status:'verified',usable_for_generation:true,sense_checked:true,typical_for_children:true,review_method:'exact_standard_fact',human_reviewed:false},provenance:{source:'zabavograd_editorial',authorship:'independent',revision:'machine-standard-lexical-v1'}};
   assert(verify(out,r));out.relations.push(r);active.add(k);added++;addedRecords.push([al,t,bl]);
  }
  for(const e of [x,y]){
   if(!e.external_linguistic_proposals)continue;
   const n=e.external_linguistic_proposals.length;
   e.external_linguistic_proposals=e.external_linguistic_proposals.filter(p=>p.source!=='ruwordnet'||key(p.relation_type,p.entry_id,p.object_id)!==k);
   resolved+=n-e.external_linguistic_proposals.length;
   if(!e.external_linguistic_proposals.length)delete e.external_linguistic_proposals;
  }
 }
 const reviewed=batch?bulk.addReview(out,batch.ambiguous):{db:out,added:0};
 return {db:reviewed.db,stats:{added,resolved,addedRecords,curation:cleanup.stats,...(batch?{bulk:{resolved:batch.facts.length,ambiguous:batch.ambiguous.length,manual_added:reviewed.added,missing_pairs:batch.missing.length,affected_subjects:new Set(addedRecords.map(r=>r[0])).size,by_type:addedRecords.reduce((a,r)=>(a[r[1]]=(a[r[1]]||0)+1,a),{})}}:{})}};
}
module.exports={apply,verify};
