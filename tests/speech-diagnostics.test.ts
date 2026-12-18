import test from 'node:test';
import assert from 'node:assert/strict';
import {createSpeechConstructor} from '../src/speech-constructor.ts';
import type {Word} from '../src/material-types.ts';
const w=(id:string,label:string,pos:string,extra:Partial<Word>={}):Word=>({id,label,partOfSpeech:pos,topic:null,subcategory:null,position:'',type:null,opposition:[],weight:100,images:null,...extra});
const occ={position:'начало',before:null,after:'а',eligibility:'eligible'};
test('always-soft spelling aliases are one phoneme and do not bypass eligibility',()=>{
 const a=w('a','чаша','noun',{gender:'ж',inflections:{nomn_sing:'чаша'},phonemes:['ч','а','ш','а'],sounds:{ч:[occ]},semanticFacts:{typicalAttributes:[{id:'b',label:'чистый'}]}});
 const b=w('b','чистый','adjective',{inflections:{femn_nomn_sing:'чистая'},formMaterials:{чистая:{label:'чистая',weight:100,ageSource:'unknown',phonemes:["ч'",'и','с','т','а','й','а'],sounds:{"ч'":[occ]}}}}); 
 const g=createSpeechConstructor([a,b],{schema:'speech_frames_game_v1',frames:[]});
 assert.deepEqual(g.generate({kind:'phrase',targetSound:'ч'}).items.map(x=>x.text),['чистая чаша']);
 assert.deepEqual(g.generate({kind:'phrase',targetSound:"ч'"}).items.map(x=>x.text),['чистая чаша']);
 assert.equal(g.generate({kind:'phrase',targetSound:'ч',excludeSounds:["ч'"]}).items.length,0);
});
test('second locative and already admitted auxiliary forms are used',()=>{
 const a=w('a','ребёнок','noun',{gender:'м',inflections:{nomn_sing:'ребёнок'}});
 const v=w('v','гулять','verb',{inflections:{present_3sg:'гуляет'}});
 const p=w('p','лес','noun',{inflections:{loct_sing:'лесе',loct2_sing:'лесу'}});
 const aux=w('aux','быть','verb',{weight:0,inflections:{future_3sg:'будет'}});
 const data={schema:'speech_frames_game_v1' as const,frames:[{id:'f',verb_id:'v',semantic_intent:'гулять',roles:[{role:'agent',case:'nom' as const,preposition:'',required:true,allowed_entry_ids:['a']},{role:'location',case:'prep' as const,preposition:'в',required:true,allowed_entry_ids:['p']}]}]};
 const texts=createSpeechConstructor([a,v,p,aux],data).generate({kind:'sentence',limit:20}).items.map(x=>x.text);
 assert(texts.includes('Ребёнок гуляет в лесу.'));assert(texts.includes('Ребёнок будет гулять в лесу.'));
 assert(!texts.some(x=>x.includes('в лесе')));
});
