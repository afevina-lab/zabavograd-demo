import assert from 'node:assert/strict';
import test from 'node:test';
import {createSpeechConstructor,type SpeechFrames,type SpeechFrame} from '../src/speech-constructor.ts';
import type {Word} from '../src/material-types.ts';
const word=(id:string,label:string,partOfSpeech:string,extra:Partial<Word>={}):Word=>({id,label,partOfSpeech,topic:null,subcategory:null,position:'',type:null,opposition:[],weight:100,images:null,...extra});
const cat=word('cat','кошка','noun',{gender:'ж',inflections:{nomn_sing:'кошка'},semanticFacts:{typicalAttributes:[{id:'red',label:'рыжий'}]}});
const mouse=word('mouse','мышь','noun',{inflections:{accs_sing:'мышь'}});
const red=word('red','рыжий','adjective',{inflections:{femn_nomn_sing:'рыжая'}});
const catchVerb=word('catch','ловить','verb',{inflections:{present_3sg:'ловит'}});
const frame:SpeechFrame={id:'frame-catch',verb_id:'catch',semantic_intent:'ловить мышь',roles:[
 {role:'agent',case:'nom',preposition:'',required:true,allowed_entry_ids:['cat']},
 {role:'patient',case:'acc',preposition:'',required:true,allowed_entry_ids:['mouse']}
]};
const data=(frames:SpeechFrame[]):SpeechFrames=>({schema:'speech_frames_game_v1',frames});
const words=[cat,mouse,red,catchVerb];
test('builds a phrase and a sentence from the same existing roles, agrees adjective',()=>{
 const g=createSpeechConstructor(words,data([frame]));
 assert.deepEqual(g.generate({kind:'phrase'}).items.map(x=>x.text),['ловить мышь','рыжая кошка']);
 assert.deepEqual(g.generate({kind:'sentence'}).items.map(x=>x.text),['Кошка ловит мышь.']);
});
test('does not infer an agent for a partial frame or combine separate frames',()=>{
 const partial={...frame,roles:[frame.roles[1]]};
 assert.equal(createSpeechConstructor(words,data([partial])).generate({kind:'sentence'}).items.length,0);
 const extra={...frame,roles:[...frame.roles,{role:'instrument',case:'ins' as const,preposition:'',required:true,allowed_entry_ids:['mouse']}]}; // no distinct compatible instrument
 assert.equal(createSpeechConstructor(words,data([extra])).generate({kind:'sentence'}).items.length,0);
});
test('never substitutes lemma for a missing case or uses a disputed participant',()=>{
 const noForms={...mouse,inflections:{}};
 assert.equal(createSpeechConstructor([cat,noForms,red,catchVerb],data([frame])).generate({kind:'sentence'}).items.length,0);
 assert.equal(createSpeechConstructor([cat,{...mouse,dataDisputed:true},red,catchVerb],data([frame])).generate({kind:'sentence'}).items.length,0);
});
test('phonetic filter is applied to surface forms, unknown forms fail closed',()=>{
 const c={...cat,phonemes:['к','о','ш','к','а']};
 const m={...mouse,phonemes:['м','ы','ш']};
 const v={...catchVerb,phonemes:['л','а','в','и','т'],formMaterials:{ловит:{label:'ловит',weight:100,ageSource:'unknown' as const,phonemes:['л','о','в','и','т'],sounds:{'л':[{position:'начало',before:null,after:'о',eligibility:'eligible'}]}}}};
 const g=createSpeechConstructor([c,m,red,v],data([frame]));
 assert.equal(g.generate({kind:'sentence',targetSound:'л'}).items.length,1);
 assert.equal(g.generate({kind:'sentence',targetSound:'л',excludeSounds:['ш']}).items.length,0);
 assert.equal(createSpeechConstructor(words,data([frame])).generate({kind:'sentence',targetSound:'л'}).items.length,0);
});
test('limits attempts, filters anchors, reports shortfall, deduplicates',()=>{
 const g=createSpeechConstructor(words,data([frame,frame]));
 assert.equal(g.generate({kind:'sentence',limit:5}).shortfall,4);
 assert.equal(g.generate({kind:'sentence',maxAttempts:1,anchorIds:['absent']}).attempts,1);
 assert.equal(g.generate({kind:'sentence',limit:0}).items.length,0);
});

test('optional expansion remains in its independently reviewed situation',()=>{
 const cook=word('cook','повар','noun',{inflections:{nomn_sing:'повар'}});
 const bread=word('bread','хлеб','noun',{inflections:{accs_sing:'хлеб'}});
 const paper=word('paper','бумага','noun',{inflections:{accs_sing:'бумагу'}});
 const knife=word('knife','нож','noun',{inflections:{ablt_sing:'ножом'}});
 const scissors=word('scissors','ножницы','noun',{grammar:{surface:{number:'plur'}},inflections:{ablt_plur:'ножницами'}});
 const cut=word('cut','резать','verb',{inflections:{present_3sg:'режет'}});
 const make=(id:string,patient:string,instrument:string):SpeechFrame=>({id,verb_id:'cut',semantic_intent:id,roles:[
  {role:'agent',case:'nom',preposition:'',required:true,allowed_entry_ids:['cook']},
  {role:'patient',case:'acc',preposition:'',required:true,allowed_entry_ids:[patient]},
  {role:'instrument',case:'ins',preposition:'',required:false,allowed_entry_ids:[instrument]}
 ]});
 const g=createSpeechConstructor([cook,bread,paper,knife,scissors,cut],data([make('food','bread','knife'),make('craft','paper','scissors')]));
 const texts=g.generate({kind:'sentence'}).items.map(x=>x.text);
 assert(texts.includes('Повар режет хлеб ножом.'));
 assert(texts.includes('Повар режет бумагу ножницами.'));
 assert(!texts.includes('Повар режет хлеб ножницами.'));
 assert(!texts.includes('Повар режет бумагу ножом.'));
});
test('all required roles stay in a sentence and a repeated participant is rejected',()=>{
 const mama=word('mama','мама','noun',{inflections:{nomn_sing:'мама',datv_sing:'маме'}});
 const girl=word('girl','девочка','noun',{inflections:{datv_sing:'девочке'}});
 const gift=word('gift','роза','noun',{inflections:{accs_sing:'розу'}});
 const give=word('give','дарить','verb',{inflections:{present_3sg:'дарит'}});
 const f:SpeechFrame={id:'gift-frame',verb_id:'give',semantic_intent:'дарить',roles:[
  {role:'agent',case:'nom',preposition:'',required:true,allowed_entry_ids:['mama']},
  {role:'patient',case:'acc',preposition:'',required:true,allowed_entry_ids:['gift']},
  {role:'recipient',case:'dat',preposition:'',required:true,allowed_entry_ids:['mama','girl']}
 ]};
 assert.deepEqual(createSpeechConstructor([mama,girl,gift,give],data([f])).generate({kind:'sentence'}).items.map(x=>x.text),['Мама дарит розу девочке.']);
});
