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

// Explicit editorial class rules, never infer a class fact from a few member facts.
// Only true is_a edges in the canonical graph; theme/category labels are not taxonomy.
// Independently reviewed genus mappings. Use only a single exact lexical sense
// and an existing approved generalizing entry. Never infer taxonomy from themes.
const oldTaxonomy=validateExport(source.db).relations.filter(e=>e.type==='is_a');
const taxParents=new Map();for(const e of oldTaxonomy){const a=taxParents.get(e.subject_id)||[];a.push(e.object_id);taxParents.set(e.subject_id,a);}
function ancestors(id){const seen=new Set(),pending=[...(taxParents.get(id)||[])];while(pending.length){const a=pending.pop();if(seen.has(a))continue;seen.add(a);pending.push(...(taxParents.get(a)||[]));}return seen;}
const taxonomyAdded=[],taxonomyReview=[];
for(const group of seed.taxonomy||[]){
 const parent=resolve(group.parent,'noun','taxonomy root');if(!parent)continue;
 if(parent.generalization?.is_generalizing_word!==true){taxonomyReview.push({parent:parent.id,reason:'root_not_approved_generalizing_word'});continue;}
 for(const label of group.children){const child=resolve(label,'noun','taxonomy '+group.parent);if(!child||child.id===parent.id)continue;
  if(ancestors(child.id).has(parent.id))continue;
  if(ancestors(parent.id).has(child.id)){taxonomyReview.push({child:child.id,parent:parent.id,reason:'cycle'});continue;}
  // Existing narrower taxonomic assignments are not replaced. A second parent
  // is staged only when it is a separate, independently reviewed genus claim.
  const key=['is_a',child.id,parent.id].join('|');if(pairs.has(key))continue;
  const edge={id:'semantic-'+hash(['is_a',child.id,parent.id]),type:'is_a',subject:{id:child.id,lemma:child.lemma},object:{id:parent.id,lemma:parent.lemma},inverse_type:relationPolicy('is_a').inverse,approval:{status:'verified',usable_for_generation:true,sense_checked:true,typical_for_children:true},provenance:{source:'zabavograd_editorial',authorship:'independent',revision:'semantic-expansion-20261216',method:'independent_taxonomy_review'}};
  pairs.set(key,edge);db.relations.push(edge);additions.push(edge);counts.is_a=(counts.is_a||0)+1;taxonomyAdded.push(edge.id);taxParents.set(child.id,[...(taxParents.get(child.id)||[]),parent.id]);
 }
}
const taxonomy=validateExport(db).relations.filter(e=>e.type==='is_a');
const children=new Map();for(const e of taxonomy){const a=children.get(e.object_id)||[];a.push(e.subject_id);children.set(e.object_id,a);}
function down(id){const seen=new Set([id]),todo=[id];while(todo.length)for(const child of children.get(todo.pop())||[])if(!seen.has(child)){seen.add(child);todo.push(child);}return seen;}
const inherited=[],redundant=[],canonicalReview=[];
for(const rule of seed.inheritance||[]){
 const [pa,pb]=typePos(rule.type),root=resolve(rule.root,pa,'inheritance root'),target=resolve(rule.target,pb,'inheritance target');
 if(!root||!target)continue;
 const family=down(root.id),members=[...family].filter(id=>id!==root.id&&good(entries.get(id))&&pos(entries.get(id))===pa);
 if(!members.length){unresolved.push({label:rule.root,type:rule.type,target:rule.target,reason:'no_verified_taxonomy_descendants'});continue;}
 // Verify the exclusion against actual descendants. Unmatched exclusion labels
 // are retained in the rule file for future reprocessing, never made into words.
 const excluded=members.filter(id=>rule.exclude.includes(entries.get(id).lemma));
 const blocked=new Set(excluded.flatMap(id=>[...down(id)]));
 const k=[rule.type,root.id,target.id].join('|');
 if(!pairs.has(k))add(rule.type,root,target,'independent_class_rule');
 const edge=pairs.get(k);
 if(!edge||!additions.includes(edge)){canonicalReview.push({type:rule.type,root:root.id,target:target.id,reason:'canonical_root_preserved',existing:edge?.id});continue;}
 edge.inherit_to_subtypes=true;edge.inherit_exclude_ids=excluded;
 const covered=members.filter(id=>!blocked.has(id));
 for(const id of covered){
  const childKey=[rule.type,id,target.id].join('|'),child=pairs.get(childKey);
  if(!child||child===edge||child.inherit_to_subtypes||child.action_ids)continue;
  if(!additions.includes(child)){canonicalReview.push({type:rule.type,subject:id,object:target.id,reason:'canonical_direct_fact_preserved',existing:child.id,covered_by:edge.id});continue;}
  // Remove only redundant facts from this unpublished batch, preserving canonical
  // explicit evidence, stronger individual exceptions and independently scoped facts.
  const at=additions.indexOf(child);if(at>=0){additions.splice(at,1);db.relations.splice(db.relations.indexOf(child),1);pairs.delete(childKey);counts[rule.type]--;redundant.push({id:child.id,covered_by:edge.id,lemma:entries.get(id).lemma});}
 }
 inherited.push({relation_id:edge.id,root:root.lemma,target:target.lemma,type:rule.type,descendants:covered.map(id=>({id,lemma:entries.get(id).lemma})),excluded:excluded.map(id=>({id,lemma:entries.get(id).lemma})),unmatched_exclusions:rule.exclude.filter(x=>!excluded.some(id=>entries.get(id).lemma===x))});
}
// Recalculate missing frame proposals against actual direct + inherited facts.
const coveredByClass=(type,id,target)=>inherited.some(x=>x.type===type&&pairs.get([type,entries.get(id)?.id,target].join('|'))===undefined&&x.descendants.some(d=>d.id===id)&&db.relations.some(r=>r.id===x.relation_id&&r.object?.id===target));
for(let i=draft.length-1;i>=0;i--){const d=draft[i];if(pairs.has([d.type,d.subject_id,d.object_id].join('|'))||coveredByClass(d.type,d.subject_id,d.object_id))draft.splice(i,1);}

assert.deepEqual(db.entries,source.db.entries);assert.deepEqual(db.categories,source.db.categories);
assert.deepEqual(db.relations.slice(0,source.db.relations.length),source.db.relations);
const graph=validateExport(db);require('./check-library-v2.cjs').checkLibrary(db);
const manifest=store.create(process.argv[2],db);
const report={status:'validated_editorial_candidate_not_published',source_sha256:source.sha256,result_source_sha256:manifest.source_sha256,added:additions.length,by_type:counts,taxonomy_added:taxonomyAdded.length,taxonomy_review:taxonomyReview.length,inherited_rules:inherited.length,redundant_new_links_removed:redundant.length,canonical_overlap_for_review:canonicalReview.length,frame_review_candidates:draft.length,unresolved:unresolved.length,context_review:contextReview.length,lexical_entries:db.entries.length,graph_edges:graph.relations.length,additions,frame_proposals:draft,missing_or_ambiguous:unresolved,scoped_review:contextReview,inherited,removed_redundant:redundant,canonical_review:canonicalReview,taxonomy_added_ids:taxonomyAdded,taxonomy_review_rows:taxonomyReview};
fs.writeFileSync(process.argv[3],JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(Object.fromEntries(Object.entries(report).filter(([k,v])=>!Array.isArray(v)))));
