'use strict';
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {readSource}=require('./library-source.cjs'),{validateExport}=require('./semantic-review.cjs'),store=require('./library-store.cjs');
const source=readSource(),db=process.env.SEMANTIC_CANDIDATE?store.load(process.env.SEMANTIC_CANDIDATE).db:source.db;
const words=new Map(db.entries.map(e=>[e.id,e]));
const pos=e=>e?.part_of_speech||e?.legacy_source?.raw?.part_of_speech||'unknown';
const valid=e=>e?.kind==='word'&&e.language==='ru'&&!e.same_lexical_meaning_as&&!e.editorial?.disputed&&!['disputed','rejected'].includes(e.editorial?.status);
const count=(o,k)=>{o[k]=(o[k]||0)+1;};
const key=(t,a,b)=>['synonym','antonym'].includes(t)?[t,...[a,b].sort()].join('|'):t==='has_part'?['part_of',b,a].join('|'):[t,a,b].join('|');
const graph=validateExport(db),active=new Set(graph.relations.map(r=>key(r.type,r.subject_id,r.object_id)));
const parents=new Map(),edgesByWord=new Map();
for(const e of graph.relations){for(const id of [e.subject_id,e.object_id]){const a=edgesByWord.get(id)||[];a.push(e);edgesByWord.set(id,a);}if(e.type==='is_a'){const a=parents.get(e.subject_id)||[];a.push(e.object_id);parents.set(e.subject_id,a);}}
const memo=new Map();function ancestors(id){if(memo.has(id))return memo.get(id);const seen=new Set(),pending=[...(parents.get(id)||[])];while(pending.length){const a=pending.pop();if(seen.has(a))continue;seen.add(a);pending.push(...(parents.get(a)||[]));}memo.set(id,seen);return seen;}
const frameBy=new Map();for(const f of [...(db.speech_frames||[]),...(db.speech_frame_candidates||[])]){const a=frameBy.get(f.verb_id)||[];a.push(f);frameBy.set(f.verb_id,a);}
const byParent=new Map();for(const r of graph.relations.filter(r=>r.type==='is_a')){const a=byParent.get(r.object_id)||[];a.push(r.subject_id);byParent.set(r.object_id,a);}
const effective=new Map(),inheritedPairs=new Set(),proofs=[];
for(const r of graph.relations){
 if(!r.inherit_to_subtypes)continue;
 const targetScoped=['tool_applies_to','tool_applies_on','agent_uses_tool'].includes(r.type),root=targetScoped?r.object_id:r.subject_id,blocked=new Set(r.inherit_exclude_ids||[]),pending=[...(byParent.get(root)||[])],seen=new Set();
 while(pending.length){const id=pending.pop();if(seen.has(id)||blocked.has(id)||[...ancestors(id)].some(p=>blocked.has(p)))continue;seen.add(id);pending.push(...(byParent.get(id)||[]));if(!valid(words.get(id)))continue;
 const a=targetScoped?r.subject_id:id,b=targetScoped?id:r.object_id,k=key(r.type,a,b)+'|'+(r.action_ids||[]).slice().sort().join(',');
 inheritedPairs.add(k);const arr=effective.get(id)||[];arr.push(r);effective.set(id,arr);
 if(active.has(key(r.type,a,b)))proofs.push({type:r.type,subject_id:a,object_id:b,covered_by:r.id,action_ids:r.action_ids||[],disposition:'preserve_canonical_until_dependency_review'});
 }
}
function coverage(out){const byPos={},missing=[];for(const e of words.values()){if(!valid(e))continue;const p=pos(e),s=byPos[p]??={entries:0,withRelations:0,withEffectiveRelations:0,withInheritedFacts:0,withFrames:0,relations:{},effectiveRelations:{}};s.entries++;const a=edgesByWord.get(e.id)||[];if(a.length)s.withRelations++;const inherited=effective.get(e.id)||[];if(inherited.length)s.withInheritedFacts++;if(a.length||inherited.length)s.withEffectiveRelations++;for(const t of new Set([...a,...inherited].map(r=>r.type)))count(s.effectiveRelations,t);if(frameBy.has(e.id))s.withFrames++;for(const t of new Set(a.map(r=>r.type)))count(s.relations,t);if(!(a.length||inherited.length)||p==='verb'&&!frameBy.has(e.id))missing.push({id:e.id,lemma:e.lemma,pos:p,relations:a.length,inherited_facts:inherited.length,has_frame:frameBy.has(e.id),categories:e.categories?.map(c=>c.path)||[]});}const report={source_sha256:source.sha256,by_pos:byPos,effective_inherited_pairs:inheritedPairs.size,overlap_review:proofs,missing};fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({by_pos:byPos,effective_inherited_pairs:inheritedPairs.size,overlap_review:proofs.length,missing:missing.length}));}
function ruwordnet(bundle){const disposition={},byType={},seen=new Set();for(const r of bundle.records){let d='requires_sense_review';const a=words.get(r.subject_id),b=words.get(r.object_id),k=key(r.relation_type,r.subject_id,r.object_id);if(seen.has(k))d='duplicate';else if(!valid(a)||!valid(b)||a.id===b.id)d='invalid_endpoint';else if(active.has(k))d='already_in_graph';else if(['synonym','antonym','is_a','instance_of'].includes(r.relation_type)&&pos(a)!==pos(b))d='part_of_speech_conflict';else if(r.relation_type==='is_a'&&ancestors(b.id).has(a.id))d='taxonomy_cycle';else if(r.relation_type==='is_a'&&ancestors(a.id).has(b.id))d='already_inherited';else if(r.match_status==='ambiguous_sense_requires_manual_review')d='ambiguous_sense';seen.add(k);count(disposition,d);count(byType[r.relation_type]??={},d);}
return {source:'ruwordnet',total:bundle.records.length,disposition,by_type:byType,published:false};}
function grammar(bundle){const disposition={},byPos={},coverage=new Set(),seen=new Set(),review=[];for(const r of bundle.records){const matches=(r.entry_candidates||[]).map(c=>words.get(c.id)).filter(valid),a=matches.length===1?matches[0]:null;let d='requires_sense_and_grammar_review';const k=[r.source_record_id,r.anchor_lemma,r.entry_id||''].join('|');if(seen.has(k))d='duplicate';else if(!matches.length)d='no_valid_entry';else if(matches.length>1||!r.entry_id||a.id!==r.entry_id)d='ambiguous_sense';else if(bundle.source==='framebank'&&!r.slots?.length)d='no_role_slots';else if(!r.pattern&&!r.slots?.length)d='no_pattern';else if(pos(a)==='verb'&&frameBy.has(a.id))d='compare_existing_frames';else if(pos(a)!=='verb')d='nonverb_construction_review';seen.add(k);count(disposition,d);count(byPos[a?pos(a):'ambiguous_or_missing']??={},d);if(a)coverage.add(a.id);if(bundle.source==='constructicon'&&!['duplicate','no_valid_entry','no_pattern'].includes(d))review.push({source_record_id:r.source_record_id,source_revision:bundle.source_revision,anchor_lemma:r.anchor_lemma,entry_id:a?.id??null,entry_candidates:matches.map(x=>x.id),pattern:r.pattern,morphology:r.morphology,semantic_role:r.semantic_role,disposition:d,status:'suggested',usable_for_generation:false});}
return {source:bundle.source,total:bundle.records.length,disposition,by_pos:byPos,distinct_matched_entries:coverage.size,review};}
const [mode,input,output]=process.argv.slice(2);
if(mode==='coverage'){coverage(input);process.exit(0);}
const bundle=JSON.parse(fs.readFileSync(input,'utf8'));assert(Array.isArray(bundle.records)&&bundle.library_source?.sha256===source.sha256,'Source mismatch');
const report=mode==='ruwordnet'?ruwordnet(bundle):grammar(bundle);
assert.equal(Object.values(report.disposition).reduce((a,b)=>a+b,0),report.total);
const {review,...summary}=report;
if(mode==='constructicon'){fs.writeFileSync(output,JSON.stringify({...summary,license:bundle.license,source_revision:bundle.source_revision,attribution:'Russian Constructicon contributors — https://github.com/constructicon/russian-data',source_sha256:source.sha256,review},null,2));}
console.log(JSON.stringify(summary));
