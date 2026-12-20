#!/usr/bin/env node
'use strict';

/** Runtime export from the universal V2 catalogue.
 * Never regenerate phonetics from spelling. Candidate G2P analyses are
 * included in automatic practice by author decision; preserve their draft
 * origin, and exclude any target phoneme whose source letter differs.
 */
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {soundIndex,letterMap}=require('./sound-index.cjs');
const db=require('./library-source.cjs').readSource().db;
const formMaterials=require('./form-materials.cjs').formMaterialExporter(db.entries,exportVariant);
const scoped=require('./semantic-scopes.cjs');
scoped.validate(db,{assetPath:src=>'public'+src});
const scopedIndex=scoped.build(db);
const semantic=require('./semantic-review.cjs').validateExport(db);
const relationById=new Map(db.relations.map(r=>[r.id,r]));
const relationIndex=new Map(),entryIndex=new Map(db.entries.map(e=>[e.id,e]));
const generatedById=new Map(db.entries.map(e=>[e.id,require('./library-generation-data.cjs').generationData(e)]));
function addEdge(subject,target,type,characteristicness){
 const rows=relationIndex.get(subject)||[],entry=entryIndex.get(target);
 if(!entry||rows.some(r=>r.type===type&&r.targetId===target))return;
 rows.push({type,targetId:target,label:entry.lemma,characteristicness,forms:generatedById.get(target).forms});relationIndex.set(subject,rows);
}
for(const r of semantic.relations){
 const characteristicness=relationById.get(r.id)?.characteristicness;
 addEdge(r.subject_id,r.object_id,r.type,characteristicness);
 if(r.inverse_type)addEdge(r.object_id,r.subject_id,r.inverse_type,characteristicness);
}
const pairExclusionIndex=require('./semantic-pair-exclusions.cjs').resolve(db).byId;
const grammarByVerb=new Map();
for(const frame of require('./grammar-review.cjs').validateFrames(db).frames){
 const rows=grammarByVerb.get(frame.verb_id)||[];
 // Selector roles need graph resolution and cannot supply explicit case exercises.
 rows.push(...frame.roles.filter(r=>r.allowed_entry_ids?.length && r.case!=="none" && r.case!=="nom").map(r=>({case:r.case,preposition:r.preposition,role:r.role,participants:r.allowed_entry_ids})));
 grammarByVerb.set(frame.verb_id,rows);
}
for(const family of semantic.families)for(const adult of [...new Set([family.male_id,family.female_id,family.adult_id])])if(adult&&family.offspring_id){const rows=relationIndex.get(adult)||[],target=entryIndex.get(family.offspring_id);rows.push({type:'offspring',targetId:target.id,label:target.lemma,characteristicness:'characteristic'});relationIndex.set(adult,rows);}
function exportVariant(v){const depictedFacts=scopedIndex.variant(v);return {id:v.id,src:v.src,bounds:v.bounds,lexicalContext:v.lexical_context,scopedRelations:v.scoped_relations,depictedCount:require('./library-quantity-observations.cjs').depictedCount(v),...(depictedFacts?{depictedFacts}:{})};}
const genericParents=new Map();
for(const r of db.relations||[]){
 if(r.type!=='is_a'||r.approval?.status==='verified_research_only')continue;
 const child=r.child||r.subject,parent=r.parent||r.object;
 if(!child?.id||!parent?.id)continue;
 if(!genericParents.has(child.id))genericParents.set(child.id,[]);
 genericParents.get(child.id).push({id:parent.id,lemma:parent.lemma});
}
function genusAncestors(id,visited=new Set()){
 if(visited.has(id))throw Error('Cyclic genus hierarchy '+id);
 const next=new Set(visited);next.add(id);
 const result=new Map();
 for(const p of genericParents.get(id)||[]){
  result.set(p.id,p);
  for(const ancestor of genusAncestors(p.id,next))result.set(ancestor.id,ancestor);
 }
 return [...result.values()];
}
const canReadImage=src=>typeof src==='string'&&src.startsWith('/assets/')&&
 !src.includes('..')&&fs.existsSync('public'+src);
function category(e){
 const all=e.speech_name?[]:e.categories.filter(c=>c.default_selection||e.lexical_eligible_by_default===false).map(c=>c.path);
 // Primary theme is selected for old game's single-topic UI; full paths are
 // retained as categories for the universal data model.
 const path=(all.sort((a,b)=>b.split('/').length-a.split('/').length||a.localeCompare(b,'ru'))[0]||'');
 const parts=path.split('/').filter(Boolean);
 const depth=['Животный мир','Растительный мир и грибы','Еда и напитки','Человек','Геометрия'].includes(parts[0])?2:1;
 return {
  topic:parts.slice(0,depth).join('/')||null,
  subcategory:parts.slice(depth).join('/')||null,
 };
}
const entries=db.entries.map(e=>{
 const generated=require('./library-generation-data.cjs').generationData(e);
 const editorial=e.phonetic_tags?.data||null;
 const fromEditorial=e.phonetic_tags?.status==='filled_with_explicit_extended_cases'&&
  Array.isArray(editorial?.sound_tokens)&&editorial.sound_tokens.length>0;
 const stored=e.phonetic_tags?.status==='automatic_candidate_needs_review'?
  (e.machine_analysis?.phonetic?.sound_tokens||editorial?.sound_tokens):null;
 const storedCandidate=!fromEditorial&&Array.isArray(stored)&&stored.length>0;
 const candidate=storedCandidate;
 const tokens=fromEditorial?editorial.sound_tokens:storedCandidate?stored:[];
 assert(!tokens.includes('V'),'Old placeholder V present: '+e.lemma);
 const phoneticStatus=fromEditorial?'legacy_editorial':candidate?'candidate_needs_review':'pending';
 const rawSounds=tokens.length?soundIndex(e.lemma,tokens,{approved:fromEditorial||candidate}):{};
 const sounds=Object.fromEntries(Object.entries(rawSounds).map(([key,list])=>[key==='й'?"й'":key,list.map(o=>({...o,before:o.before==='й'?"й'":o.before,after:o.after==='й'?"й'":o.after}))]));
 const senses=e.illustrations?.senses||[];
 const variants=senses.flatMap(s=>s.variants||[]).filter(v=>canReadImage(v.src))
    .map(v=>{const out=exportVariant(v);return {...out,...(require('./library-quantity-policy.cjs').probableUnit(e,v,generated.autoQuantity)?{quantityUnit:'inferred'}:{})};});
 const cat=category(e);
 return {
  id:e.id,label:e.lemma,meaning:e.meaning||null,...(e.speech_name?{speechName:e.speech_name}:{}),...(Number.isSafeInteger(e.numeric_value)?{numericValue:e.numeric_value}:{}),relations:relationIndex.get(e.id)||[],translations:e.translations,
  stressSyllable:editorial?.stress_syllable??null,stressedVowel:editorial?.stressed_vowel?.toLocaleLowerCase('ru')??null,syllableCount:editorial?.syllable_count??null,
  dataDisputed:generated.disputed,
  ...(pairExclusionIndex.has(e.id)?{pairExclusions:pairExclusionIndex.get(e.id)}:{}),
  ...(grammarByVerb.has(e.id)?{government:grammarByVerb.get(e.id)}:{}),
  formMaterials:formMaterials(e),
  ...(scopedIndex.byWord.has(e.id)?{semanticFacts:scopedIndex.byWord.get(e.id)}:{}),
  ...(e.part_of_speech==='adjective'||e.legacy_source?.raw?.part_of_speech==='adjective'?{attributeFacet:scoped.facet(e)}:{}),
  suggestedForms:{diminutive:require('./library-diminutive-policy.cjs').diminutive(e),plural:generated.forms.nomn_plur},
   autoQuantityAllowed:generated.autoQuantity,
  verifiedForms:['verified','approved','editorial_verified'].includes(e.morphology?.data?.review_status)?{diminutive:e.morphology.data.diminutive?require('./library-diminutive-policy.cjs').diminutive(e):undefined,plural:generated.forms.nomn_plur}:{},
  // Exact, undisputed automatic paradigms are usable without a human-review gate.
  // Provenance and disputed analyses remain in the editorial source.
  inflections:generated.forms,inflectionStatus:Object.keys(generated.forms).length?'machine_checked':'not_available',
  inflectionAutomaticCounting:!!generated.countForms,countForms:generated.countForms,gender:generated.gender,
  categories:e.speech_name?[]:e.categories.filter(c=>(c.default_selection||e.lexical_eligible_by_default===false)&&!c.path.includes('/Вспомогательные')).map(c=>c.path),
  phonemes:tokens.length?tokens.map(t=>t==='й'?"й'":t):null,
  ...cat,position:editorial?.selection_position||'',
  type:editorial?.markova_type??(candidate?(editorial?.markova_type_candidate??e.machine_analysis?.phonetic?.markova_type_candidate??null):null),
  opposition:editorial?.opposition_sounds_for_r||[],
  // Source IDs of duplicate public meanings remain addressable, but cannot
  // be drawn again as a second copy of the same meaning in an exercise.
  weight:e.same_lexical_meaning_as?0:(e.selection?.base_weight??0),
  taskWeights:e.selection?.task_overrides||null,
  categoryTypicality:Object.fromEntries(e.categories.filter(c=>c.typicality).map(c=>[c.path,c.typicality])),
  acquisitionAge:e.selection?.familiarity_resolution?.estimated_aoa??e.selection?.familiarity?.components?.aoa?.value??undefined,
  imageability:e.imageability?.level,
  offspringOf:e.selection?.familiarity_resolution?.method==='offspring_80_percent'?e.selection.familiarity_resolution.parent_id:undefined,
  generalization:e.generalization||null,
  kindOf:genericParents.get(e.id)||[], // direct typed semantic relations
  genusAncestors:genusAncestors(e.id), // inferred transitive genus membership for exercises
  images:e.illustrations?.planned_variants??null,
  variants,soundTokens:tokens,sounds,letters:letterMap(e.lemma),
  phoneticStatus,kind:e.kind,scope:e.selection?.scope||'general',
  partOfSpeech:e.part_of_speech||e.legacy_source?.raw?.part_of_speech||e.morphology?.data?.lexical_consensus?.part_of_speech||null,
  grammar:e.morphology?.data?.lexical_consensus?.status==='machine_checked'?{...e.morphology.data.lexical_consensus.features,surface:e.morphology.data.lexical_consensus.surface_features}:undefined,
  lexicalEligibleByDefault:!e.same_lexical_meaning_as&&e.lexical_eligible_by_default!==false,
  ...(e.same_lexical_meaning_as?{aliasOf:e.same_lexical_meaning_as}:{}),
  ...(e.consolidated_form?{formRole:e.consolidated_form.role,formWeight:e.selection?.base_weight??0,diminutiveImageAllowed:e.consolidated_form.diminutive_image_allowed}:{}),
 };
});
const words=[];
for(const word of entries){
 // Only one card per lexeme when it has one sense. Multiple illustrated
 // meanings of a historic shared-ID homonym are independent game cards.
 const v2=db.entries.find(e=>e.id===word.id);
 const senses=v2.illustrations?.senses||[];
 if(senses.length<=1){words.push(word);continue;}
 for(const s of senses){
  const own=(s.variants||[]).filter(v=>canReadImage(v.src)).map(exportVariant);
  const oldNumber=Math.max(1,senses.length);
  const {semanticFacts,...senseWord}=word; // do not apply whole-lemma facts to unresolved homonym senses
  words.push({...senseWord,id:s.id,lemmaId:word.id,meaning:s.meaning||word.meaning,
    label:s.meaning||word.label,variants:own,weight:word.weight/oldNumber,
    topic:s.topic||word.topic,subcategory:s.subcategory||word.subcategory});
 }
}
const riddleCatalog=db.riddle_catalog||[];
const runtimeById=new Map(words.map(w=>[w.id,w]));
for(const r of riddleCatalog){
 const binding=r.game_binding;
 if(r.status!=='accepted'||r.editorial_review?.status!=='accepted'||r.publication_status!=='approved_for_project_publication'||!r.eligible_for_games||!binding||binding.status==='review_required')continue;
 const word=runtimeById.get(binding.runtime_id);
 if(!word||word.aliasOf||word.dataDisputed)continue;
 if(binding.variant_id&&!word.variants.some(v=>v.id===binding.variant_id))continue;
 (word.riddles??=[]).push({id:r.id,text:r.text,answer:r.answer,sourceUrl:r.source_url,textOnly:binding.status==='text_only',...(binding.variant_id?{variantId:binding.variant_id}:{})});
}
fs.writeFileSync('public/riddles.json',JSON.stringify(riddleCatalog)+'\n');
assert.equal(new Set(words.map(w=>w.id)).size,words.length,'Duplicate runtime IDs');
assert(words.length>=db.entries.length,'Lost V2 records');
const arch=words.find(w=>w.label==='археолог');
if(arch&&arch.sounds?.к){
 assert(arch.sounds.к.every(o=>o.eligibility!=='eligible'),'К from Г cannot be used for automation');
}
// Only verified relations from the canonical V2 reach the game.
const {validateExport}=require('./semantic-review.cjs');
const publishedGraph=validateExport(db);
const output='public/library.json';
fs.mkdirSync('public',{recursive:true});
fs.writeFileSync('public/semantic-graph.json',JSON.stringify(publishedGraph)+'\n');
const grammarGame=require('./grammar-review.cjs').validateFrames(db);
fs.writeFileSync('public/grammar-frames.json',JSON.stringify(grammarGame)+'\n');
fs.writeFileSync(output,JSON.stringify(words)+'\n');
console.log(JSON.stringify({
 output,entries:db.entries.length,words:words.length,
 withSoundData:words.filter(x=>Object.keys(x.sounds).length).length,
 pending:words.filter(x=>x.phoneticStatus==='pending').length,
 candidate:words.filter(x=>x.phoneticStatus==='candidate_needs_review').length,
 genusLinks:db.relations.filter(r=>r.type==='is_a').length,
 oldEditorial:words.filter(x=>x.phoneticStatus==='legacy_editorial').length
},null,2));
