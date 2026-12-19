'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const store=require('./library-store.cjs'),{readSource}=require('./library-source.cjs'),{validateExport}=require('./semantic-review.cjs'),{verifyUpdate}=require('./library-analysis-writer.cjs');
const [semDir,phDir,semReport,phReport,dest,out]=process.argv.slice(2);
const source=readSource(),s=store.load(semDir),p=store.load(phDir),sr=JSON.parse(fs.readFileSync(semReport)),pr=JSON.parse(fs.readFileSync(phReport));
assert.equal(sr.source_sha256,source.sha256);assert.equal(pr.source_sha256,source.sha256);assert.equal(sr.result_source_sha256,s.source_sha256);assert.equal(pr.result_source_sha256,p.source_sha256);
assert.deepEqual(s.db.entries,source.db.entries);verifyUpdate(source.db,p.db,{fields:['morphology','phonetic_tags']});
assert.deepEqual(s.db.relations.slice(0,source.db.relations.length),source.db.relations);
const db=structuredClone(s.db);db.entries=structuredClone(p.db.entries);
const graph=validateExport(db),idx=new Map();for(const e of db.entries.filter(e=>e.kind==='word'&&e.language==='ru'&&!e.same_lexical_meaning_as&&!e.editorial?.disputed&&!['disputed','rejected'].includes(e.editorial?.status))){const k=e.part_of_speech+'|'+e.lemma;const a=idx.get(k)||[];a.push(e);idx.set(k,a);}
const exact=(lemma,pos)=>{const a=idx.get(pos+'|'+lemma)||[];return a.length===1?a[0]:null;};
const has=(v,t)=>graph.relations.some(e=>e.object_id===v.id&&e.type===t&&(!e.characteristicness||e.characteristicness==='characteristic'));
const role=(role,case_,preposition,required,relations)=>({role,case:case_,preposition,required,selector:{relations,inherit:true}});
const added=[],skipped=[];
const transitive='есть,звать,зажигать,лизать,нюхать,прятать,искать,находить,срывать,разрывать,перебирать,сортировать,переливать,разливать,греть,варить,разогревать,тушить,вышивать,зашивать,сшивать,шлифовать,трясти,встречать,провожать,приглашать,обнимать,целовать,благодарить,замечать,исправлять,проверять,повторять,произносить,различать,запоминать,учить,сравнивать,подбирать,соединять,отмечать,обводить,приклеивать,разрезать,склеивать,свернуть,разворачивать,заворачивать,протягивать,передавать,расставлять,размещать,заполнять,размешивать,растирать,везти,возить,обгонять,пасти,поить,выгуливать,надевать,снимать,дарить,рисовать,читать,писать,мыть,вытирать,расчёсывать,поливать,сажать,подметать,пилить,красить,слушать,нести,шить,вязать,копать,застёгивать,завязывать,бросать,ловить,вырезать,раскрашивать,чертить,точить,фотографировать,печь,готовить,наливать,насыпать,натирать,покупать,продавать,выбирать,взвешивать,открывать,закрывать,поднимать,опускать,толкать,держать,сушить,пылесосить,чинить,ремонтировать,забивать,сеять,выращивать'.split(',');
const intransitive='шипеть,шуметь,жевать,грызть,пищать,звенеть,звонить,жужжать,идти,возвращаться,играть,зевать,засыпать,просыпаться,вставать,завтракать,обедать,ужинать,прятаться,кипеть,остывать,замерзать,светиться,мерцать,искриться,блестеть,шелестеть,шагать,маршировать,щебетать,трещать,дрожать,мерзнуть,согреваться,грустить,встречаться,заходить,выходить,тормозить,разгоняться,плыть,порхать,парить,ползти,бегать,прыгать,плавать,летать,танцевать,говорить,спать,цвести,светить,умываться,одеваться,раздеваться,купаться,нырять,кататься,гулять,ходить,ехать,ездить,останавливаться,парковаться,отвечать,спрашивать,шептать,кричать,смеяться,плакать,улыбаться,учиться,расти,созревать,распускаться,увядать,опадать,таять,течь,падать,гореть,дуть,греметь,моросить,жужжать,гудеть,шуршать,скрипеть,мяукать,лаять,рычать,мычать,квакать,каркать,чирикать,кукарекать,кувыркаться,ползать,скакать,красться,охотиться,пастись,отдыхать,лежать,сидеть,стоять,висеть,звенеть,работать'.split(',');
const safeLocation=new Map([['читать','в'],['учиться','в'],['гулять','в'],['плавать','в'],['работать','в'],['поливать','в'],['сажать','в'],['выращивать','в']]);
// Location variants are kept separate until compatibility of actor/object/place
// and government is reviewed; no generic Cartesian product of noun roles.
for(const [list,object] of [[transitive,true],[intransitive,false]])for(const lemma of list){
 const v=exact(lemma,'verb');if(!v||(lemma==='есть'&&require('./library-generation-data.cjs').generationData(v).forms.present_3sg!=='ест')||!has(v,'typically_does')||object&&!has(v,'typical_patient_of')){skipped.push(lemma);continue;}
 const roles=[role('agent','nom','',true,['typically_does'])];if(object)roles.push(role('patient','acc','',true,['typical_patient_of']));
 if(has(v,'typical_manner_of'))roles.push(role('manner','none','',false,['typical_manner_of']));
 // Temporal adjuncts based on time-of-day/season are not unrestricted
 // substitutes for tense; use only for semantically unambiguous routines.
 if(['умываться','спать','цвести','опадать'].includes(lemma)&&has(v,'typical_time_of'))roles.push(role('time','none','',false,['typical_time_of']));
 const id='frame-'+crypto.createHash('sha256').update(JSON.stringify([v.id,roles])).digest('hex').slice(0,24);
 if((db.speech_frames||[]).some(f=>f.id===id))continue;
 (db.speech_frames??=[]).push({id,verb_id:v.id,semantic_intent:lemma,roles,status:'verified',usable_for_generation:true,review:{sense_checked:true,grammar_checked:true,typical_for_children:true,independent_authoring:true,publication_clearance:true,human_reviewed:false},attribution:{source:'editorial',source_revision:'semantic-speech-integration-20261216',editorial_derivation:true},note:'Независимая грамматическая модель; участники из семантического графа. Инструменты и места не комбинируются без проверки совместимости.'});
 added.push(lemma);
}

const spatialAdded=[],spatialSkipped=[];
// These patterns are independently authored grammar, not lists of words in frames.
// The preposition is chosen by the reviewed construction; the actual participant
// pool remains in the graph. Guard against adding a frame when a known noun
// does not take this preposition (or a surface inflection is unavailable).
const places=[
 ['гулять','location','prep','в',['парк','лес','двор']],
 ['плавать','location','prep','в',['река','озеро','бассейн']],
 ['учиться','location','prep','в',['школа']],
 ['спать','location','prep','в',['спальня']],
 ['читать','location','prep','в',['библиотека','школа']],
 ['купаться','location','prep','в',['река','озеро']],
 ['идти','destination','acc','в',['школа','магазин','сад','лес','театр','больница']],
 ['ехать','destination','acc','в',['школа','магазин','сад','лес','театр','больница']],
 ['возвращаться','source','gen','из',['школа','магазин','сад','лес','театр','больница']],
 ['гулять','companion','ins','с',['друг','мама','папа']],
 ['играть','companion','ins','с',['друг','мама','папа']]
];
const roleRel={location:'typical_location_of',destination:'typical_destination_of',source:'typical_source_of',companion:'typical_companion_of'};
for(const [lemma,name,case_,prep,admitted] of places){
 const v=exact(lemma,'verb');if(!v||!has(v,'typically_does')){spatialSkipped.push({lemma,name,reason:'no_unique_verb_or_agent'});continue;}
 const r=roleRel[name],pool=graph.relations.filter(e=>e.type===r&&e.object_id===v.id&&(!e.characteristicness||e.characteristicness==='characteristic'));
 if(!pool.length||pool.some(e=>e.inherit_to_subtypes||!admitted.includes(db.entries.find(x=>x.id===e.subject_id)?.lemma))){spatialSkipped.push({lemma,name,reason:'preposition_or_scope_review'});continue;}
 // No extra participant combinations in these simple models. For instance
 // reading location can be used without specifying the reading object.
 const roles=[role('agent','nom','',true,['typically_does']),{...role(name,case_,prep,true,[r]),selector:{relations:[r]}}];
 const id='frame-'+crypto.createHash('sha256').update(JSON.stringify([v.id,roles])).digest('hex').slice(0,24);
 if((db.speech_frames||[]).some(f=>f.id===id))continue;
 (db.speech_frames??=[]).push({id,verb_id:v.id,semantic_intent:lemma+' '+name,roles,status:'verified',usable_for_generation:true,review:{sense_checked:true,grammar_checked:true,typical_for_children:true,independent_authoring:true,publication_clearance:true,human_reviewed:false},attribution:{source:'editorial',source_revision:'semantic-spatial-20261216',editorial_derivation:true},note:'Независимая грамматическая конструкция; участники берутся из семантического графа.'});spatialAdded.push({lemma,name,prep,case:case_});
}


// "Быть" is a single service lexeme, not a new entry for every conjugated form.
// Reuse the canonical entry if it exists. Only create a service entry when
// the exact lemma is wholly absent; it has zero independent exercise weight.
const auxiliaryMatches=db.entries.filter(e=>e.language==='ru'&&e.lemma==='быть'&&!e.same_lexical_meaning_as);
let auxiliaryReport={status:'already_present_or_requires_review',ids:auxiliaryMatches.map(e=>e.id)};
if(!auxiliaryMatches.length){
 const profile=(label,tokens,count,stress,stressed)=>{const p={form_label:label,source:'editorial_service_grammar',status:'automatic_candidate_needs_review',sound_tokens:tokens,syllable_count:count,stress_syllable:stress,stressed_vowel:stressed};require('./library-phonetic-review.cjs').validateSoundData(p);return p;};
 const forms={future_1sg:'буду',future_2sg:'будешь',future_3sg:'будет',future_1pl:'будем',future_2pl:'будете',future_3pl:'будут'};
 const phon={
  future_1sg:profile('буду',['б','у','д','у'],2,1,'у'),
  future_2sg:profile('будешь',['б','у',"д'",'и','ш'],2,1,'у'),
  future_3sg:profile('будет',['б','у',"д'",'и','т'],2,1,'у'),
  future_1pl:profile('будем',['б','у',"д'",'и','м'],2,1,'у'),
  future_2pl:profile('будете',['б','у',"д'",'и',"т'",'и'],3,1,'у'),
  future_3pl:profile('будут',['б','у','д','у','т'],2,1,'у')
 };
 const id='ru-service-verb-byt';
 assert(!db.entries.some(e=>e.id===id),'Service ID collision');
 db.entries.push({id,lemma:'быть',meaning:'Вспомогательный глагол составного будущего времени',language:'ru',kind:'word',part_of_speech:'verb',lexical_eligible_by_default:false,categories:[],selection:{base_weight:0,scope:'general',weight_source:'editorial_service_grammar'},morphology:{status:'filled',data:{lexical_consensus:{status:'machine_checked',part_of_speech:'verb',forms,features:{aspect:'impf'}},form_profiles:phon}},phonetic_tags:{status:'filled_with_explicit_extended_cases',data:profile('быть',['б','ы',"т'"],1,1,'ы')},illustrations:{policy:'no_illustration_required',planned_variants:0,art_status:'not_assigned',senses:[]},legacy_source:null,editorial:{source:'independent_editorial_service_grammar',status:'verified',note:'Только служебная грамматика; не включать в обычные подборки.'}});
 auxiliaryReport={status:'one_service_lemma_added',id,forms:Object.keys(forms).length,phonetic_profiles:Object.keys(phon).length};
}

const nameReport=process.env.SPEECH_NAME_PROFILES?require('./speech-name-stage.cjs').stage(db,process.env.SPEECH_NAME_PROFILES):null;
require('./check-library-v2.cjs').checkLibrary(db);
const m=store.create(dest,db);
const report={source_sha256:source.sha256,result_source_sha256:m.source_sha256,semantic_additions:sr.added,phonetic_profiles:pr.stored,frames_added:added.length+spatialAdded.length,spatial_frames:spatialAdded.length,frames_total:db.speech_frames.length,added,skipped,auxiliary:auxiliaryReport,names:nameReport,spatial_added:spatialAdded,spatial_skipped:spatialSkipped,publication:false};
fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify(report));
