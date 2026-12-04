'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const store=require('./library-store.cjs'),{readSource}=require('./library-source.cjs');
const source=readSource(),db=structuredClone(source.db),old=source.db,root=source.path;
const norm=s=>String(s??'').toLocaleLowerCase('ru').replaceAll('ё','е').trim();
const by=new Map(db.entries.map(e=>[e.id,e])),ru=()=>db.entries.filter(e=>e.language==='ru'&&e.kind==='word'&&!e.same_lexical_meaning_as);
const unique=(label)=>{const a=ru().filter(e=>norm(e.lemma)===norm(label));assert.equal(a.length,1,'Expected single entry: '+label);return a[0];};
const rev='author-corrections-20261204';
const report={revision:rev,source_sha256:source.sha256,removed:[],merged:[],renamed:[],weights:[],categories:[],scoped_relations:[],dropped_proposals:[],retained_contextual_relations:[],deferred:[]};
const deleted=new Map(),mergeMap=new Map();
const catIndex=new Map(db.categories.map(c=>[c.path,c]));
function addCat(e,p,status='typical',default_selection=true){
 if(!catIndex.has(p)){const parent=p.slice(0,p.lastIndexOf('/'));assert(catIndex.has(parent),'Missing parent '+parent);const c={path:p,parent_paths:[parent]};db.categories.push(c);catIndex.set(p,c);}
 let c=e.categories.find(c=>c.path===p);if(!c){c={path:p,default_selection};e.categories.push(c);}
 c.typicality=status;c.typicality_origin={revision:rev,method:'editorial_author_correction'};
}
function replaceCat(e,oldP,newP,typicality='typical'){
 e.categories=e.categories.filter(c=>c.path!==oldP);addCat(e,newP,typicality);
 report.categories.push([e.id,e.lemma,oldP,newP]);
}
function weight(e,w,method='author_editorial_override'){
 report.weights.push([e.id,e.lemma,e.selection.base_weight,w]);
 e.selection.base_weight=w;
 e.selection.familiarity_resolution={...e.selection.familiarity_resolution,revision:rev,method,weight:w,review_required:false};
 // Editorial correction changes the operational score, never measured raw AoA/Zipf.
}
for(const [id,w] of [
 ['ru-plant-20261104-d0bad0bed181d182d0bed187d0bad0b03ad0bad0bed181d182d0bed187d0bad0b020d0bfd0bbd0bed0b4d0b0',38.5],
 ['ru-home-20261105-725a8734',45.4],['modular-noun-87903bf976af58e5d5e455d6',44.8],['modular-noun-228a01b156d507f13e7d632d',44.4]
])weight(by.get(id),w);
// Revert the corresponding estimated age from the first report (not an empirical norm).
const previous=JSON.parse(fs.readFileSync('editorial/reports/pedagogical-revision-20261204.json','utf8'));
for(const [id] of report.weights){const e=by.get(id),p=previous.weights.find(w=>w.id===id);if(p&&Number.isFinite(p.estimated_aoa))e.selection.familiarity_resolution.estimated_aoa=p.estimated_aoa;}
for(const label of ['сансевиерия','скалярия','спатифиллум','хлорофитум']){const e=unique(label);deleted.set(e.id,e);}
const hardware=by.get('ru-home-20261105-e263753');assert.equal(hardware.lemma,'шайба');deleted.set(hardware.id,hardware);
const lilac=unique('сирень');replaceCat(lilac,'Растительный мир и грибы/Деревья','Растительный мир и грибы/Кустарники и заросли','prototype');
const heads='Человек/Одежда, обувь и аксессуары/Головные уборы',clothes='Человек/Одежда, обувь и аксессуары/Одежда',acc='Человек/Одежда, обувь и аксессуары/Аксессуары';
for(const e of ru().filter(e=>['каска','шлем','шапка','кепка','берет','косынка','шляпа','панама','платок','колпак','праздничный колпак'].includes(norm(e.lemma)))){
 e.categories=e.categories.filter(c=>![clothes,acc].includes(c.path));
 addCat(e,heads,['шапка','кепка','шляпа','панама'].includes(norm(e.lemma))?'prototype':'typical');
 report.categories.push([e.id,e.lemma,'clothes/accessories',heads]);
}
// Keep the scientific fish category, add pedagogical habitat membership separately.
const fish='Животный мир/Рыбы',marine='Животный мир/Морские обитатели',fresh='Животный мир/Пресноводные обитатели';
const sea=new Set('акула|скат|рыба-меч|рыба-клоун|морской конёк|сельдь|треска|камбала'.split('|').map(norm));
const river=new Set('щука|карась|окунь|сом|карп|лещ|плотва|ёрш|пиранья|гуппи|золотая рыбка'.split('|').map(norm));
const mixed=new Set('угорь|лосось|форель|осётр'.split('|').map(norm));
for(const e of ru().filter(e=>e.categories.some(c=>c.path===fish)&&!deleted.has(e.id))){
 const w=norm(e.lemma);
 for(const p of sea.has(w)?[marine]:river.has(w)?[fresh]:mixed.has(w)?[marine,fresh]:[]){
  addCat(e,p,mixed.has(w)?'conditional':(['акула','рыба-клоун','щука','карась','окунь'].map(norm).includes(w)?'prototype':'typical'));
  report.categories.push([e.id,e.lemma,fish,p]);
 }
 if(!sea.has(w)&&!river.has(w)&&!mixed.has(w))report.deferred.push(['fish_habitat',e.id,e.lemma]);
}
function endpoint(e){return {id:e.id,lemma:e.lemma,meaning:e.meaning??null};}
function contextFor(e,label,role,target,scope){
 const targetEntry=target?unique(target):null;
 for(const s of e.illustrations?.senses||[])for(const v of s.variants||[]){
  const c={label,role,...(targetEntry?{target_id:targetEntry.id,target_label:targetEntry.lemma}:{}),...(scope?{category_path:scope}:{})};
  (v.lexical_context??=[]).push(c);report.scoped_relations.push([e.id,v.id,c]);
 }
}
function rename(e,label,meaning,w,donor,tokens,stress,type,gender){
 const prior=e.lemma;
 e.normalization_history={revision:rev,previous_label:prior,previous_meaning:e.meaning??null,previous_selection:structuredClone(e.selection)};
 e.lemma=label;e.meaning=meaning;
 for(const s of e.illustrations?.senses||[]){s.label=label;s.meaning=meaning||label;}
 // Compound phonetics and grammar must never survive as phonetics of a different spoken word.
 delete e.machine_analysis;delete e.syllable_structure;delete e.syllable_tags;delete e.phonetics;delete e.translations;delete e.multilingual;delete e.foreign_languages;
 if(donor){
  e.phonetic_tags=structuredClone(donor.phonetic_tags);
  if(donor.machine_analysis?.phonetic)e.machine_analysis={phonetic:structuredClone(donor.machine_analysis.phonetic)};
  e.morphology=structuredClone(donor.morphology);
 }else{
  const v=new Set(['а','о','у','ы','э','и']);
  const syllables=tokens.filter(t=>v.has(t)).length;
  e.phonetic_tags={status:'filled_with_explicit_extended_cases',data:{sound_tokens:tokens,syllable_count:syllables,stress_syllable:stress,stressed_vowel:tokens.filter(t=>v.has(t))[stress-1],markova_type:type,selection_position:'',opposition_sounds_for_r:[]}};
  e.morphology={status:'partial_editorial',data:{gender}};
 }
 e.selection.familiarity={schema_version:1,status:'suggested_external_norms',familiarity_score:null,components:{aoa:{status:'unavailable'},zipf:{status:'unavailable'}},age_bands:{},forms:{}};
 weight(e,w);
 report.renamed.push({id:e.id,from:prior,to:label,meaning});
}
function merge(e,target,context,role,object,scope){
 assert(e.id!==target.id);
 contextFor(e,context,role,object,scope);
 const list=target.illustrations.senses??=[];
 // Exactly one sense per lexical meaning, any number of image variants.
 assert(list.length<=1,'Ambiguous target senses '+target.id);
 const existing=list[0]??{id:target.id+'-sense',word_id:target.id,label:target.lemma,meaning:target.meaning||target.lemma,variants:[]};
 if(!list.length)list.push(existing);
 existing.variants??=[];
 for(const s of e.illustrations?.senses||[])for(const v of s.variants||[]){
  const same=existing.variants.find(x=>x.id===v.id);
  if(same){assert.equal(same.src,v.src);continue;}
  existing.variants.push(v);
 }
 target.illustrations.senses=list;
 for(const c of e.categories)if(!target.categories.some(t=>t.path===c.path)){
  // These memberships identify a subtype/variant, not a new unconditional fact of all images.
  if(scope&&c.path!==scope)continue;
  if(scope)addCat(target,c.path,scope.includes('Части предметов/')?'typical':'conditional',true);
 }
 deleted.set(e.id,e);mergeMap.set(e.id,target.id);
 report.merged.push({id:e.id,from:e.lemma,target_id:target.id,to:target.lemma,variants:(e.illustrations?.senses||[]).flatMap(s=>s.variants||[]).map(v=>v.id)});
}
const track=unique('след медведя');contextFor(track,'след медведя','belongs_to','медведь');rename(track,'след','Отпечаток, оставленный на поверхности.',75,null,['с',"л'",'э','т'],1,11,'м');
const key=unique('гаечный ключ');contextFor(key,'гаечный ключ','subtype',null);rename(key,'ключ','Гаечный ключ — инструмент для гайки.',70,unique('ключ'));
const mushroom=unique('бледная поганка');contextFor(mushroom,'бледная поганка','subtype',null);rename(mushroom,'поганка','Ядовитый гриб; на изображении бледная поганка.',38,null,['п','а','г','а','н','к','а'],2,8,'ж');
const doorHandle=unique('дверная ручка');contextFor(doorHandle,'дверная ручка','part_of','дверь');const writingHandle=by.get('ru-r-070');
rename(doorHandle,'ручка','Деталь предмета, за которую его держат.',70,writingHandle);
merge(unique('ручка чашки'),doorHandle,'ручка чашки','part_of','чашка','Дом и быт/Части предметов/Части посуды');
const spout=unique('носик чайника');contextFor(spout,'носик чайника','part_of',null);rename(spout,'носик','Часть сосуда, через которую наливают жидкость.',55,null,['н','о',"с'",'и','к'],1,4,'м');
const balloon=unique('воздушный шар');contextFor(balloon,'воздушный шар','subtype',null);rename(balloon,'шар','Надувная игрушка для игры и украшения праздника.',85,by.get('ru-r-009'));
merge(unique('пожарный шланг'),unique('шланг'),'пожарный шланг','purpose','пожар','Общество и окружающая среда/Безопасность');
addCat(unique('шланг'),'Общество и окружающая среда/Безопасность','conditional',true);
merge(unique('письменный стол'),unique('стол'),'письменный стол','purpose',null,'Дом и быт/Мебель');
merge(unique('книжный шкаф'),unique('шкаф'),'книжный шкаф','purpose','книга','Дом и быт/Мебель');
merge(unique('северный олень'),unique('олень'),'северный олень','subtype',null,'Животный мир/Дикие животные/Севера');
merge(unique('чайная ложка'),unique('ложка'),'чайная ложка','subtype',null,'Дом и быт/Посуда и кухонные принадлежности/Столовые приборы');
merge(unique('кухонные весы'),unique('весы'),'кухонные весы','subtype',null,'Дом и быт/Бытовая техника и электроника/Кухонная техника');
const removedIds=new Set(deleted.keys());
const oldBy=new Map(old.entries.map(e=>[e.id,e]));
const targetId=id=>mergeMap.get(id)||id;
const removedRelations=[];
db.relations=db.relations.filter(r=>{
 const endpoints=['subject','object','child','parent','male','female','offspring'].filter(k=>r[k]?.id);
 const lost=endpoints.filter(k=>removedIds.has(r[k].id));
 if(!lost.length){
  // Re-label stable IDs renamed in place. Old phrases remain per-image context.
  for(const k of endpoints){const e=by.get(r[k].id);if(e&&e.normalization_history&&r[k].lemma!==e.lemma){
   // Relation to a particular depicted handle or spout must not become a whole-word fact.
   if(['part_of','has_part'].includes(r.type)&&['ручка','носик'].includes(e.lemma)){
    const other=endpoints.find(x=>x!==k),otherId=other&&targetId(r[other].id);
    if(otherId&&!removedIds.has(otherId))for(const s of e.illustrations.senses||[])for(const v of s.variants||[])if(v.lexical_context?.some(x=>x.label===e.normalization_history.previous_label)){
     (v.scoped_relations??=[]).push({source_relation_id:r.id,type:r.type,direction:k==='subject'?'forward':'inverse',target_id:otherId,target_label:by.get(otherId)?.lemma??r[other].lemma,characteristicness:'contextual'});
    }
    removedRelations.push(r);report.retained_contextual_relations.push(r.id);return false;
   }
   r[k]={...r[k],lemma:e.lemma,...('meaning'in r[k]?{meaning:e.meaning}: {})};
  }}return true;
 }
 // Scope source-specific relations to the exact moved images rather than all images of the word.
 for(const k of lost){
  const eid=r[k].id,tid=mergeMap.get(eid);
  if(!tid)continue;
  const target=by.get(tid),original=deleted.get(eid);
  const variants=new Set((original.illustrations?.senses||[]).flatMap(s=>s.variants||[]).map(v=>v.id));
  const other=endpoints.find(x=>x!==k),otherId=other&&targetId(r[other].id);
  if(otherId&&!removedIds.has(otherId)&&otherId!==tid){
   for(const s of target.illustrations.senses||[])for(const v of s.variants||[])if(variants.has(v.id)){
    (v.scoped_relations??=[]).push({source_relation_id:r.id,type:r.type,direction:k==='subject'||k==='child'?'forward':'inverse',target_id:otherId,target_label:by.get(otherId)?.lemma??r[other].lemma,characteristicness:r.characteristicness??'contextual'});
   }
   report.retained_contextual_relations.push(r.id);
  }
 }
 removedRelations.push(r);return false;
});
// Remove the erroneous lilac -> tree genus assertion if present, not the shrub itself.
db.relations=db.relations.filter(r=>{
 if(r.type==='is_a'&&r.child?.id===lilac.id&&norm(r.parent?.lemma)==='дерево'){removedRelations.push(r);return false;}return true;
});
// Preserve factual scope for the orphaned family via a species-level adult reference.
const family=db.relations.find(r=>r.id==='family-015');if(family){const hedgehog=unique('ёж');family.adult=endpoint(hedgehog);}
// Explicitly remove only approved records and the normalized redundant labels.
db.entries=db.entries.filter(e=>!removedIds.has(e.id));
function mentionsRemoved(x){if(typeof x==='string')return removedIds.has(x);if(Array.isArray(x))return x.some(mentionsRemoved);if(x&&typeof x==='object')return Object.values(x).some(mentionsRemoved);return false;}
for(const e of db.entries){
 for(const k of ['external_linguistic_proposals','semantic_review_proposals','speech_frame_candidates']){
  if(Array.isArray(e[k])){const bad=e[k].filter(mentionsRemoved);if(bad.length){report.dropped_proposals.push(...bad.map(x=>({owner:e.id,field:k,proposal:x})));e[k]=e[k].filter(x=>!mentionsRemoved(x));}}
 }
 assert(!removedIds.has(e.same_lexical_meaning_as),'Alias points to removed entry '+e.id);
}
if(Array.isArray(db.review_queue))db.review_queue=db.review_queue.filter(x=>!mentionsRemoved(x));
if(Array.isArray(db.speech_frame_candidates))db.speech_frame_candidates=db.speech_frame_candidates.filter(x=>!mentionsRemoved(x));
for(const f of db.speech_frames||[]){
 assert(!removedIds.has(f.verb_id),'Unexpected removed verb');
 for(const role of f.roles||[]){role.allowed_entry_ids=[...new Set(role.allowed_entry_ids.map(targetId).filter(x=>!removedIds.has(x)))];assert(role.allowed_entry_ids.length,'Would leave empty speech-frame role');}
}
report.removed=[...deleted.values()].filter(e=>!mergeMap.has(e.id)).map(e=>({id:e.id,lemma:e.lemma,meaning:e.meaning??null}));
report.removed_relations=removedRelations;
const registry=JSON.parse(fs.readFileSync('outputs/image-library.json','utf8'));
registry.senses=db.entries.flatMap(e=>e.illustrations?.senses||[]).filter(s=>s.variants?.length);
const imageKeys=d=>new Set(d.entries.flatMap(e=>(e.illustrations?.senses||[]).flatMap(s=>(s.variants||[]).map(v=>v.id+'|'+v.src))));
const retained=imageKeys(db),oldKeys=imageKeys(old),allowedLoss=imageKeys({entries:[...deleted.values()].filter(e=>!mergeMap.has(e.id))});
for(const k of oldKeys)assert(retained.has(k)||allowedLoss.has(k),'Unexpected lost image '+k);
for(const e of db.entries)if(oldBy.has(e.id))assert.deepEqual(e.legacy_source,oldBy.get(e.id).legacy_source,'Changed historical archive '+e.id);
require('./validate-library-contract.cjs').validateLibrary(db);
require('./semantic-review.cjs').validateExport(db);require('./grammar-review.cjs').validateFrames(db);
const out=process.argv[2];assert(out,'candidate output required');fs.mkdirSync(out,{recursive:true});
const m=store.create(path.join(out,'candidate-source'),db);
report.result_source_sha256=m.source_sha256;report.entries_before=old.entries.length;report.entries_after=db.entries.length;report.relations_before=old.relations.length;report.relations_after=db.relations.length;report.images_before=oldKeys.size;report.images_after=retained.size;
fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
fs.writeFileSync(path.join(out,'image-library.json'),JSON.stringify(registry,null,2)+'\n');
// Narrow publication allowlist: exact old ID, label/meaning and merge target; no blanket deletion exception.
const migration={version:1,revision:rev,removed:[]};
for(const e of deleted.values()){
 const target=mergeMap.get(e.id),senses=e.illustrations?.senses||[];
 const runtime=senses.length>1?senses.map(s=>({id:s.id,label:s.meaning||e.lemma,meaning:s.meaning||e.meaning||null})):[{id:e.id,label:e.lemma,meaning:e.meaning||null}];
 for(const row of runtime)migration.removed.push({...row,...(target?{target_id:target,target_label:by.get(target).lemma}:{reason:'explicit_author_removal'})});
}
fs.writeFileSync(path.join(out,'migration.json'),JSON.stringify(migration,null,2)+'\n');
const baseline=JSON.parse(fs.readFileSync('editorial/library-archive-baseline.json','utf8')),archive=require('./library-archive-guard.cjs').fingerprint(db);
fs.writeFileSync(path.join(out,'archive-baseline.json'),JSON.stringify({...baseline,...archive,source_commit:'author-approved-removal-20261204',previous_baseline:{entries:baseline.entries,sha256:baseline.sha256}},null,2)+'\n');
console.log(JSON.stringify({entries:[old.entries.length,db.entries.length],relations:[old.relations.length,db.relations.length],images:[oldKeys.size,retained.size],removed:report.removed.length,merged:report.merged.length,renamed:report.renamed.length,category_changes:report.categories.length,scoped:report.scoped_relations.length},null,2));
