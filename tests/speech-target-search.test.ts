import test from 'node:test';
import assert from 'node:assert/strict';
import {createSpeechConstructor} from '../src/speech-constructor.ts';
import type {Word} from '../src/material-types.ts';
const occ={position:'начало',before:null,after:'а',eligibility:'eligible'};
const w=(id:string,label:string,pos:string,extra:Partial<Word>={}):Word=>({id,label,partOfSpeech:pos,topic:null,subcategory:null,position:'',type:null,opposition:[],weight:100,images:null,...extra});
const hit=(label:string)=>({label,weight:100,ageSource:'unknown' as const,phonemes:['ш'],sounds:{ш:[occ]}});
test('density search uses actual surface forms and can recover a match through agreed attributes',()=>{
 const bad=Array.from({length:80},(_,i)=>w('bad'+i,'слово'+i,'noun',{inflections:{nomn_sing:'слово'+i,accs_sing:'слово'+i}}));
 const a=w('a','кошка','noun',{gender:'ж',inflections:{nomn_sing:'кошка'},phonemes:['ш'],sounds:{ш:[occ]}});
 const b=w('b','мышь','noun',{inflections:{nomn_sing:'мышь',accs_sing:'мышь'},phonemes:['ш'],sounds:{ш:[occ]}});
 const v=w('v','шугать','verb',{inflections:{present_3sg:'шугает'},formMaterials:{шугает:hit('шугает')}});
 const f={id:'f',verb_id:'v',semantic_intent:'test',roles:[{role:'agent',case:'nom' as const,preposition:'',required:true,allowed_entry_ids:[...bad.map(x=>x.id),'a']},{role:'patient',case:'acc' as const,preposition:'',required:true,allowed_entry_ids:[...bad.map(x=>x.id),'b']}]};
 const result=createSpeechConstructor([...bad,a,b,v],{schema:'speech_frames_game_v1',frames:[f]}).generate({kind:'sentence',targetSound:'ш',maxAttempts:3,diagnose:true});
 assert(result.items.some(x=>x.text==='Кошка шугает мышь.'));
 assert((result.diagnostics?.surface_prefix_density_pruned||0)>0);
 assert(result.items.every(x=>x.coverage&&10*x.coverage.sounds!>=7*x.coverage.words));
});
test('identical present and future surface is not mislabeled; use service auxiliary',()=>{
 const a=w('a','ребёнок','noun',{gender:'м',inflections:{nomn_sing:'ребёнок'}});
 const v=w('v','гулять','verb',{inflections:{present_3sg:'гуляет',future_3sg:'гуляет'}});
 const aux=w('aux','быть','verb',{weight:0,inflections:{future_3sg:'будет'}});
 const f={id:'f',verb_id:'v',semantic_intent:'гулять',roles:[{role:'agent',case:'nom' as const,preposition:'',required:true,allowed_entry_ids:['a']}]};
 const items=createSpeechConstructor([a,v,aux],{schema:'speech_frames_game_v1',frames:[f]}).generate({kind:'sentence'}).items;
 assert(items.some(x=>x.tense==='present'&&x.text==='Ребёнок гуляет.'));
 assert(items.some(x=>x.tense==='future'&&x.text==='Ребёнок будет гулять.'));
 assert(!items.some(x=>x.tense==='future'&&x.text==='Ребёнок гуляет.'));
});
