import test from 'node:test';
import assert from 'node:assert/strict';
import {createSpeechConstructor} from '../src/speech-constructor.ts';
import type {Word} from '../src/material-types.ts';
import type {SpeechGraph} from '../src/speech-semantics.ts';
const w=(id:string,label:string,partOfSpeech:string,extra:Partial<Word>={}):Word=>({id,label,partOfSpeech,topic:null,subcategory:null,position:'',type:null,opposition:[],weight:100,images:null,...extra});
test('one class relation produces singular/plural descendants without duplicating lexical facts',()=>{
 const words=[w('child','ребёнок','noun',{inflections:{nomn_sing:'ребёнок'}}),w('eat','есть','verb',{inflections:{present_3sg:'ест'}}),w('fruit','фрукт','noun',{autoQuantityAllowed:true,inflections:{nomn_sing:'фрукт',nomn_plur:'фрукты',accs_sing:'фрукт',accs_plur:'фрукты'}}),w('apple','яблоко','noun',{autoQuantityAllowed:true,inflections:{nomn_sing:'яблоко',nomn_plur:'яблоки',accs_sing:'яблоко',accs_plur:'яблоки'}}),w('banana','банан','noun',{autoQuantityAllowed:true,inflections:{nomn_sing:'банан',nomn_plur:'бананы',accs_sing:'банан',accs_plur:'бананы'}}),w('lemon','лимон','noun',{inflections:{nomn_sing:'лимон',accs_sing:'лимон'}})];
 const graph:SpeechGraph={schema:'semantic_game_graph_v1',relations:[{id:'fruit-eat',type:'typical_patient_of',subject_id:'fruit',object_id:'eat',inherit_to_subtypes:true,inherit_exclude_ids:['lemon']},...['apple','banana','lemon'].map(id=>({id:id+'-fruit',type:'is_a',subject_id:id,object_id:'fruit'})),{id:'child-eat',type:'typically_does',subject_id:'child',object_id:'eat'}]};
 const frames={schema:'speech_frames_game_v1' as const,frames:[{id:'eat',verb_id:'eat',semantic_intent:'есть',roles:[{role:'agent',case:'nom' as const,preposition:'',required:true,selector:{relations:['typically_does'],inherit:true}},{role:'patient',case:'acc' as const,preposition:'',required:true,selector:{relations:['typical_patient_of'],inherit:true}}]}]};
 const items=createSpeechConstructor(words,frames,graph).generate({kind:'sentence',limit:20}).items;
 for(const x of ['Ребёнок ест яблоко.','Ребёнок ест яблоки.','Ребёнок ест банан.','Ребёнок ест бананы.'])assert(items.some(i=>i.text===x&&i.relationIds?.includes('fruit-eat')),x);
 assert(!items.some(x=>x.text.includes('лимон')));
 assert.equal(graph.relations.filter(x=>x.type==='typical_patient_of').length,1);
});
