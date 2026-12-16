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
 assert.equal(g.generate({kind:'sentence',targetSound:'л'}).items.length,0); // 1/3 is below 70%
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

test('target coverage is counted per word, rounded up, and ranked before variety',()=>{
 const mama=word('mama','мама','noun',{gender:'ж',inflections:{nomn_sing:'мама'},semanticFacts:{typicalAttributes:[{id:'kind',label:'милая'}]}});
 const soap=word('soap','мыло','noun',{inflections:{accs_sing:'мыло'}});
 const wash=word('wash','мыть','verb',{inflections:{present_3sg:'моет'}});
 const girl=word('girl','девочка','noun',{inflections:{nomn_sing:'девочка'}});
 const kind=word('kind','милый','adjective',{inflections:{femn_nomn_sing:'милая'}});
 const f:SpeechFrame={id:'wash',verb_id:'wash',semantic_intent:'мыть',roles:[
  {role:'agent',case:'nom',preposition:'',required:true,allowed_entry_ids:['mama','girl']},
  {role:'patient',case:'acc',preposition:'',required:true,allowed_entry_ids:['soap']}
 ]};
 const g=createSpeechConstructor([mama,soap,wash,girl,kind],data([f]));
 const result=g.generate({kind:'sentence',targetLetters:['м'],expandAttributes:true,limit:10});
 assert(result.items.length>0);
 assert(result.items.every(x=>x.coverage&&x.coverage.letters===x.coverage.words));
 assert.equal(g.generate({kind:'sentence',targetLetters:['м'],anchorIds:['girl']}).items.length,0); // 2/3 is not 70%
 // A preposition counts for length but does not reduce the target density.
 const prepFrame:SpeechFrame={...f,id:'prep',roles:[f.roles[0],{...f.roles[1],preposition:'с'}]};
 const h=createSpeechConstructor([mama,soap,wash,girl,kind],data([prepFrame,f]));
 const rows=h.generate({kind:'sentence',targetLetters:['м'],limit:20}).items;
 assert(rows.some(x=>x.coverage?.letters===3&&x.coverage.words===3&&x.coverage.prepositions===1&&x.coverage.prepositionLetters===0));
 const ratios=rows.map(x=>x.coverage!.letters!/x.coverage!.words);
 assert.deepEqual(ratios,[...ratios].sort((a,b)=>b-a));
 assert.equal(h.generate({kind:'sentence',targetLetters:['м'],limit:1}).items[0]?.coverage?.words,3);
});
test('phonetic density uses eligible occurrences of actual inflected forms',()=>{
 const occ={position:'начало',before:null,after:'а',eligibility:'eligible'};
 const a=word('a','мама','noun',{inflections:{nomn_sing:'мама'},phonemes:['м','а','м','а'],sounds:{м:[occ]}});
 const b=word('b','машина','noun',{inflections:{accs_sing:'машину'},formMaterials:{машину:{label:'машину',weight:100,ageSource:'unknown',phonemes:['м','а','ш','и','н','у'],sounds:{м:[occ]}}}});
 const v=word('v','мыть','verb',{inflections:{present_3sg:'моет'},formMaterials:{моет:{label:'моет',weight:100,ageSource:'unknown',phonemes:['м','о','й','э','т'],sounds:{м:[occ]}}}});
 const f:SpeechFrame={id:'wash',verb_id:'v',semantic_intent:'мыть',roles:[
  {role:'agent',case:'nom',preposition:'',required:true,allowed_entry_ids:['a']},
  {role:'patient',case:'acc',preposition:'',required:true,allowed_entry_ids:['b']}
 ]};
 const g=createSpeechConstructor([a,b,v],data([f]));
 assert.deepEqual(g.generate({kind:'sentence',targetSound:'м',soundPosition:'начало'}).items[0]?.coverage,{words:3,sounds:3});
 assert.equal(g.generate({kind:'sentence',targetSound:'м',targetLetters:['ш']}).items.length,0);
 assert.equal(g.generate({kind:'sentence',targetSound:'м',soundPosition:'конец'}).items.length,0);
 const unknown={...b,formMaterials:undefined};
 assert.equal(createSpeechConstructor([a,unknown,v],data([f])).generate({kind:'sentence',targetSound:'м'}).items.length,0);
});

test('prepositions are neutral for density, matching ones raise priority, and exclusions still apply',()=>{
 const occ={position:'середина',before:'б',after:'о',eligibility:'eligible'};
 const form=(label:string,phonemes:string[],sounds:Word['sounds'])=>({label,weight:100,ageSource:'unknown' as const,phonemes,sounds});
 const apple=word('apple','яблоко','noun',{inflections:{nomn_sing:'яблоко'},phonemes:['й','а','б','л','о','к','о'],sounds:{л:[occ]}});
 const fall=word('fall','упасть','verb',{inflections:{present_3sg:'упало'},formMaterials:{упало:form('упало',['у','п','а','л','о'],{л:[occ]})}});
 const basket=word('basket','лукошко','noun',{inflections:{accs_sing:'лукошко'},phonemes:['л','у','к','о','ш','к','о'],sounds:{л:[{...occ,position:'начало'}]}});
 const neutral=word('in','в','preposition',{phonemes:['в'],sounds:{}});
 const f:SpeechFrame={id:'fall',verb_id:'fall',semantic_intent:'падать в ёмкость',roles:[{role:'agent',case:'nom',preposition:'',required:true,allowed_entry_ids:['apple']},{role:'destination',case:'acc',preposition:'в',required:true,allowed_entry_ids:['basket']}]};
 // The fixture uses an already supplied surface verb form; no new forms are inferred.
 const g=createSpeechConstructor([apple,fall,basket,neutral],data([f]));
 const a=g.generate({kind:'sentence',targetSound:'л',minWords:4,maxWords:4}).items[0];
 assert.equal(a?.text,'Яблоко упало в лукошко.');
 assert.deepEqual(a?.coverage,{words:3,sounds:3,prepositions:1,prepositionSounds:0});
 assert.equal(g.generate({kind:'sentence',targetSound:'л',maxWords:3}).items.length,0);
 assert.equal(g.generate({kind:'sentence',targetSound:'л',excludeSounds:['в']}).items.length,0);
 const father=word('father','папа','noun',{inflections:{nomn_sing:'папа'}});
 const walk=word('walk','пойти','verb',{inflections:{present_3sg:'пойдёт'}});
 const path=word('path','площадка','noun',{inflections:{datv_sing:'площадке',loct_sing:'площадке'}});
 const po=word('po','по','preposition'),na=word('na','на','preposition');
 const make=(prep:string,c:'dat'|'prep'):SpeechFrame=>({id:prep,verb_id:'walk',semantic_intent:'идти',roles:[{role:'agent',case:'nom',preposition:'',required:true,allowed_entry_ids:['father']},{role:'location',case:c,preposition:prep,required:true,allowed_entry_ids:['path']}]});
 const h=createSpeechConstructor([father,walk,path,po,na],data([make('на','prep'),make('по','dat')]));
 assert.equal(h.generate({kind:'sentence',targetLetters:['п'],limit:1}).items[0]?.coverage?.prepositionLetters,1);
 const noHit={...father,label:'мама',inflections:{nomn_sing:'мама'}};
 assert.equal(createSpeechConstructor([noHit,walk,path,po,na],data([make('по','dat')])).generate({kind:'sentence',targetLetters:['п']}).items.length,0);
});
