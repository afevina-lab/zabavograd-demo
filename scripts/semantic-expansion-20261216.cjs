'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {readSource}=require('./library-source.cjs'),store=require('./library-store.cjs'),{relationPolicy,validateExport}=require('./semantic-review.cjs');
const source=readSource(),db=structuredClone(source.db),seed=require('../editorial/semantic-expansion-20261216.json');
const pos=e=>e?.part_of_speech||e?.legacy_source?.raw?.part_of_speech;
const good=e=>e?.kind==='word'&&e.language==='ru'&&!e.same_lexical_meaning_as&&!e.editorial?.disputed&&!['disputed','rejected'].includes(e.editorial?.status);
const entries=new Map(db.entries.map(e=>[e.id,e])),idx=new Map();
for(const e of db.entries.filter(good)){const key=pos(e)+'|'+e.lemma;const a=idx.get(key)||[];a.push(e);idx.set(key,a);}
const pairs=new Map(),additions=[],draft=[],unresolved=[],contextReview=[],counts={};
for(const r of db.relations){const a=r.subject?.id||r.child?.id,b=r.object?.id||r.parent?.id;if(a&&b)pairs.set([r.type,a,b].join('|'),r);}
const split=s=>s.split(',').map(x=>x.trim()).filter(Boolean);
const resolve=(label,p,context)=>{const a=idx.get(p+'|'+label)||[];if(a.length===1)return a[0];unresolved.push({label,pos:p,context,reason:a.length?'ambiguous_sense':'missing_word',candidate_ids:a.map(x=>x.id)});return null;};
const typeSpec={"typical_time_of":["has_typical_time","adverb","verb"],"typical_manner_of":["has_typical_manner","adverb","verb"],"typical_location_of":["has_typical_location","noun","verb"],"typical_recipient_of":["has_typical_recipient","noun","verb"],"typical_companion_of":["has_typical_companion","noun","verb"],"typical_destination_of":["has_typical_destination","noun","verb"],"typical_source_of":["has_typical_source","noun","verb"],"typical_material_of":["has_typical_material","noun","verb"],"typical_result_of":["has_typical_result","noun","verb"],"typical_food_of":["has_typical_food","noun","verb"],"typical_experiencer_of":["has_typical_experiencer","noun","verb"],"typical_degree_of":["has_typical_degree","adverb","adjective"],"tool_applies_on":["compatible_surface_tool","noun","noun"],"agent_uses_tool":["typical_tool_user","noun","noun"]};
const typePos=t=>typeSpec[t]?.slice(1)||({typically_does:['noun','verb'],typical_patient_of:['noun','verb'],used_for:['noun','verb'],typically_has_property:['noun','adjective'],tool_applies_to:['noun','noun']}[t]);
const scoped=new Set(['tool_applies_to','tool_applies_on','agent_uses_tool']);
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0,24);
function add(type,a,b,origin,actionIds=[]){
 if(!a||!b||a.id===b.id||!good(a)||!good(b))return;
 const [pa,pb]=typePos(type);if(pos(a)!==pa||pos(b)!==pb){unresolved.push({type,subject:a.id,object:b.id,reason:'part_of_speech'});return;}
 const k=[type,a.id,b.id].join('|'),prior=pairs.get(k);
 if(prior){if(scoped.has(type)&&actionIds.some(id=>!prior.action_ids?.includes(id))){if(additions.includes(prior))prior.action_ids=[...new Set([...prior.action_ids,...actionIds])];else contextReview.push({type,subject:a.id,object:b.id,action_ids:actionIds,existing:prior.id});}return;}
 if(scoped.has(type)&&!actionIds.length)return;
 const r={id:'semantic-'+hash([type,a.id,b.id]),type,subject:{id:a.id,lemma:a.lemma},object:{id:b.id,lemma:b.lemma},inverse_type:relationPolicy(type).inverse,characteristicness:'characteristic',approval:{status:'verified',usable_for_generation:true,sense_checked:true,typical_for_children:true},provenance:{source:'zabavograd_editorial',authorship:'independent',revision:'semantic-expansion-20261216',method:origin},...(scoped.has(type)?{action_ids:[...new Set(actionIds)]}:{})};
 pairs.set(k,r);db.relations.push(r);additions.push(r);counts[type]=(counts[type]||0)+1;
}
const roleTypes={agent:'typically_does',patient:'typical_patient_of',instrument:'used_for',location:'typical_location_of',recipient:'typical_recipient_of',companion:'typical_companion_of',destination:'typical_destination_of',source:'typical_source_of',material:'typical_material_of',food:'typical_food_of',result:'typical_result_of',experiencer:'typical_experiencer_of'};
// Frame-specific lists may be narrower than globally typical relations.
// Only propose missing links, even from verified frames; never erase lists
// or lift restrictions from a frame automatically.
for(const [status,frames] of [['verified',db.speech_frames||[]],['suggested',db.speech_frame_candidates||[]]])for(const f of frames)for(const r of f.roles||[])for(const id of r.allowed_entry_ids||[]){
 const t=roleTypes[r.role],a=entries.get(id),v=entries.get(f.verb_id);if(!t||!a||!v||pairs.has([t,id,v.id].join('|')))continue;
 draft.push({type:t,subject_id:id,object_id:v.id,frame_id:f.id,frame_status:status,role:r.role,case:r.case,preposition:r.preposition,requires_context_review:true,usable_for_generation:false});
}
for(const [verb,...groups] of seed.actions){
 const v=resolve(verb,'verb',verb);if(!v)continue;
 const types=['typically_does','typical_patient_of','used_for','typical_location_of','typical_manner_of'];
 groups.forEach((g,i)=>split(g).forEach(label=>add(types[i],resolve(label,i===4?'adverb':'noun',verb+'|'+types[i]),v,'independent_situation_batch')));
}
for(const [noun,attrs] of seed.attributes){const a=resolve(noun,'noun','attributes');if(a)for(const b of split(attrs))add('typically_has_property',a,resolve(b,'adjective',noun),'independent_attribute_batch');}
for(const [type,a,b,actions] of seed.scoped){const ids=split(actions).map(v=>resolve(v,'verb',type));if(ids.some(x=>!x))continue;add(type,resolve(a,'noun',type),resolve(b,'noun',type),'independent_scoped_compatibility',ids.map(x=>x.id));}
for(const [type,a,b] of seed.other){const [pa,pb]=typePos(type);add(type,resolve(a,pa,type),resolve(b,pb,type),'independent_role_batch');}
assert.deepEqual(db.entries,source.db.entries);assert.deepEqual(db.categories,source.db.categories);
assert.deepEqual(db.relations.slice(0,source.db.relations.length),source.db.relations);
const graph=validateExport(db);require('./check-library-v2.cjs').checkLibrary(db);
const manifest=store.create(process.argv[2],db);
const report={status:'validated_editorial_candidate_not_published',source_sha256:source.sha256,result_source_sha256:manifest.source_sha256,added:additions.length,by_type:counts,frame_review_candidates:draft.length,unresolved:unresolved.length,context_review:contextReview.length,lexical_entries:db.entries.length,graph_edges:graph.relations.length,additions,frame_proposals:draft,missing_or_ambiguous:unresolved,scoped_review:contextReview};
fs.writeFileSync(process.argv[3],JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(Object.fromEntries(Object.entries(report).filter(([k,v])=>!Array.isArray(v)))));
