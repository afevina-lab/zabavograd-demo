import assert from 'node:assert/strict';
import test from 'node:test';
import {createSpeechSemantics,type SpeechGraph} from '../src/speech-semantics.ts';
import {createSpeechConstructor,type SpeechFrames} from '../src/speech-constructor.ts';
import type {Word} from '../src/material-types.ts';
const word=(id:string,label:string,partOfSpeech='noun',extra:Partial<Word>={}):Word=>({id,label,partOfSpeech,topic:null,subcategory:null,position:'',type:null,opposition:[],weight:100,images:null,...extra});
const words=[word('cook','повар','noun',{inflections:{nomn_sing:'повар'}}),word('cut','резать','verb',{inflections:{present_3sg:'режет'}}),word('food','продукт','noun',{inflections:{accs_sing:'продукт'}}),word('bread','хлеб','noun',{inflections:{accs_sing:'хлеб'}}),word('carrot','морковь','noun',{inflections:{accs_sing:'морковь'}}),word('exception','соль','noun',{inflections:{accs_sing:'соль'}}),word('paper','бумага','noun',{inflections:{accs_sing:'бумагу'}}),word('knife','нож','noun',{inflections:{ablt_sing:'ножом'}}),word('scissors','ножницы','noun',{grammar:{surface:{number:'plur'}},inflections:{ablt_plur:'ножницами'}}),word('possible','ребёнок','noun',{inflections:{nomn_sing:'ребёнок'}})];
const edge=(type:string,subject_id:string,object_id:string,extra={})=>({id:[type,subject_id,object_id].join('|'),type,subject_id,object_id,...extra});
const graph:SpeechGraph={schema:'semantic_game_graph_v1',relations:[
 edge('is_a','bread','food'),edge('is_a','carrot','food'),edge('is_a','exception','food'),
 edge('typically_does','cook','cut'),edge('possibly_does','possible','cut'),
 edge('used_for','knife','cut'),edge('used_for','scissors','cut'),
 edge('typical_patient_of','food','cut',{inherit_to_subtypes:true,inherit_exclude_ids:['exception']}),
 edge('typical_patient_of','paper','cut'),
 edge('tool_applies_to','knife','food',{action_ids:['cut'],inherit_to_subtypes:true,inherit_exclude_ids:['exception']}),
 edge('tool_applies_to','scissors','paper',{action_ids:['cut']})
]};
test('inherit only explicit semantic facts; exclusions and typicality are preserved',()=>{
 const s=createSpeechSemantics(words,graph);
 assert.deepEqual(s.resolve('cut',{role:'patient',selector:{relations:['typical_patient_of'],inherit:true}}).sort(),['bread','carrot','food','paper']);
 assert.deepEqual(s.resolve('cut',{role:'patient',selector:{relations:['typical_patient_of']}}).sort(),['food','paper']);
 assert.deepEqual(s.resolve('cut',{role:'agent',selector:{relations:['typically_does','possibly_does']}}),['cook']);
 assert.deepEqual(createSpeechSemantics(words).resolve('cut',{role:'agent',selector:{relations:['typically_does']}}),[]);
});
test('a new descendant becomes eligible without editing a frame, but an incompatible tool never does',()=>{
 const data:SpeechFrames={schema:'speech_frames_game_v1',frames:[{id:'cut-food',verb_id:'cut',semantic_intent:'резать продукты',roles:[
  {role:'agent',case:'nom',preposition:'',required:true,selector:{relations:['typically_does']}},
  {role:'patient',case:'acc',preposition:'',required:true,selector:{relations:['typical_patient_of'],inherit:true,category_ids:['food']}},
  {role:'instrument',case:'ins',preposition:'',required:true,selector:{relations:['used_for']}}
 ],constraints:[{from_role:'instrument',to_role:'patient',relation:'tool_applies_to',action_scoped:true,inherit_target:true}]}]};
 const texts=createSpeechConstructor(words,data,graph).generate({kind:'sentence'}).items.map(x=>x.text);
 assert(texts.includes('Повар режет хлеб ножом.'));
 assert(texts.includes('Повар режет морковь ножом.'));
 assert(texts.every(t=>!t.includes('ножницами')&&!t.includes('соль')&&!t.includes('бумагу')));
 const updated={...graph,relations:[...graph.relations,edge('is_a','apple','food')]};
 const more=[...words,word('apple','яблоко','noun',{inflections:{accs_sing:'яблоко'}})];
 assert(createSpeechConstructor(more,data,updated).generate({kind:'sentence'}).items.some(x=>x.text==='Повар режет яблоко ножом.'));
 assert.equal(createSpeechConstructor(words,data).generate({kind:'sentence'}).items.length,0);
});
