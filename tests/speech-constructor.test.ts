import assert from 'node:assert/strict';
import test from 'node:test';
import {createSpeechConstructor,speechTextMaterial,type SpeechFrames,type SpeechFrame} from '../src/speech-constructor.ts';
import {initialLearning} from '../src/learning.ts';
import {readingFace,readingOptions,speechReadingReason} from '../src/reading.ts';
import {displayDescriptor} from '../src/settings/format-registry.ts';
import {prepareSpeechReading} from '../src/speech-reading-job.ts';
import {packMaterial,unpackMaterial} from '../src/material-job-wire.ts';
import {defaultFilters} from '../src/model.ts';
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
test('game material requests distinguish phrases and sentences and preserve the reading filter and source through the worker',()=>{
 const learning={...initialLearning,mode:'reading' as const,reading:{...readingOptions(initialLearning),required:['м']}};
 for(const kind of ['phrase','sentence'] as const){
  const job={kind:'learning' as const,filters:defaultFilters,learning,speechReading:{kind,limit:1}};
  const result=prepareSpeechReading(words,job,data([frame]));
  assert.equal(result.automatic.length,1);
  const decoded=unpackMaterial(packMaterial(result,words),words);
  assert.equal(decoded.kind,'learning');
  if(decoded.kind!=='learning')assert.fail('wrong worker payload');
  const item=decoded.automatic[0];
  assert(item.label.toLowerCase().includes('м'));
  const face=readingFace(item.label,learning,item);
  assert.equal(displayDescriptor(face).unit,kind);
  assert.equal(face.source?.frameId,frame.id);
  const restricted={...learning,reading:{...learning.reading,available:['к','о','ш','а','м']}};
  assert.equal(prepareSpeechReading(words,{...job,learning:restricted},data([frame])).automatic.length,0);
  const incompatible={...learning,exclusions:[{learning:initialLearning,filters:defaultFilters}]};
  const reason=speechReadingReason(incompatible);
  assert(reason?.includes('лексическая тема'));
  assert.throws(()=>prepareSpeechReading(words,{...job,learning:incompatible},data([frame])),{message:reason});
 }
});
test('builds a phrase and a sentence from the same existing roles, agrees adjective',()=>{
 const g=createSpeechConstructor(words,data([frame]));
 assert.deepEqual(g.generate({kind:'phrase'}).items.map(x=>x.text),['ловить мышь','рыжая кошка']);
 assert.deepEqual(g.generate({kind:'sentence'}).items.map(x=>x.text),['Кошка ловит мышь.']);
});
test('lexical exclusions remove inflected participants from both reading units before the result limit',()=>{
 const taggedMouse={...mouse,categories:['Животные/Грызуны']};
 const hare=word('hare','заяц','noun',{categories:['Животные/Другие'],inflections:{accs_sing:'зайца'}});
 const source=[cat,taggedMouse,hare,catchVerb];
 const frames=data([frame,{...frame,id:'frame-hare',roles:[frame.roles[0],{...frame.roles[1],allowed_entry_ids:['hare']}]}]);
 const excludeRodents={learning:{...initialLearning,mode:'lexical' as const,categoryPaths:['Животные/Грызуны']},filters:defaultFilters};
 const learning={...initialLearning,mode:'reading' as const};
 const restricted={...learning,exclusions:[excludeRodents]};
 assert.equal(speechReadingReason(restricted),undefined);
 for(const kind of ['phrase','sentence'] as const){
  const job={kind:'learning' as const,filters:defaultFilters,learning,speechReading:{kind,limit:10}};
  assert(prepareSpeechReading(source,job,frames).automatic.some(w=>w.textMaterial?.source?.entryIds.includes('mouse')));
  const result=prepareSpeechReading(source,{...job,learning:restricted,speechReading:{kind,limit:1}},frames);
  assert.equal(result.automatic.length,1);
  assert(result.automatic[0].label.includes('зайца'));
  assert(!result.automatic[0].textMaterial?.source?.entryIds.includes('mouse'));
 }
});
test('generated phrases and sentences retain their unit and provenance in the reading renderer',()=>{
 const generator=createSpeechConstructor(words,data([frame]));
 const learning={...initialLearning,mode:'reading' as const,reading:{...readingOptions(initialLearning),splitSyllables:true}};
 for(const unit of ['phrase','sentence'] as const){
  const [item]=generator.generate({kind:unit,limit:1}).items;
  const material=speechTextMaterial(item);
  const original=readingFace(material);
  const rendered=readingFace(material,learning);
  assert.equal(original.text,item.text);
  assert.notEqual(rendered.text,original.text);
  assert.deepEqual(displayDescriptor(original),{unit,format:'word',variant:'plain'});
  assert.deepEqual(displayDescriptor(rendered),{unit,format:'word',variant:'syllable-split'});
  assert.deepEqual(rendered.source,{kind:'speech-constructor',entryIds:item.tokens.map(token=>token.entryId),
   frameId:item.frameId,model:item.model,relationIds:item.relationIds});
 }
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
 const soap=word('soap','машина','noun',{inflections:{accs_sing:'машину'}});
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
 const tool=word('tool','губка','noun',{inflections:{ablt_sing:'губкой'}});
 const soapTool=word('soap-tool','мыло','noun',{inflections:{ablt_sing:'мылом'}});
 const prepFrame:SpeechFrame={...f,id:'prep',roles:[...f.roles,{role:'instrument',case:'ins',preposition:'с',required:true,allowed_entry_ids:['soap-tool']}]};
 const instrumentFrame:SpeechFrame={...f,id:'instrument',roles:[...f.roles,{role:'instrument',case:'ins',preposition:'',required:true,allowed_entry_ids:['tool']}]};
 const h=createSpeechConstructor([mama,soap,wash,girl,kind,tool,soapTool],data([prepFrame,instrumentFrame,f]));
 const rows=h.generate({kind:'sentence',targetLetters:['м'],limit:20}).items;
 assert(rows.some(x=>x.coverage?.letters===4&&x.coverage.words===4&&x.coverage.prepositions===1&&x.coverage.prepositionLetters===0));
 assert(rows.some(x=>x.coverage?.letters===3&&x.coverage.words===4));
 const ratios=rows.map(x=>x.coverage!.letters!/x.coverage!.words);
 assert.deepEqual(ratios,[...ratios].sort((a,b)=>b-a));
 assert.equal(h.generate({kind:'sentence',targetLetters:['м'],limit:1}).items[0]?.coverage?.letters,h.generate({kind:'sentence',targetLetters:['м'],limit:1}).items[0]?.coverage?.words);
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
 const squirrel=word('squirrel','белка','noun',{inflections:{nomn_sing:'белка'},phonemes:["б'",'э','л','к','а'],sounds:{л:[occ]}});
 const climb=word('climb','лазать','verb',{inflections:{present_3sg:'лазает'},formMaterials:{лазает:form('лазает',['л','а','з','а','й','э','т'],{л:[{...occ,position:'начало'}]})}});
 const trunk=word('trunk','ствол','noun',{inflections:{datv_sing:'стволу'},formMaterials:{стволу:form('стволу',['с','т','в','о','л','у'],{л:[occ]})}});
 const neutral=word('po','по','preposition',{phonemes:['п','о'],sounds:{п:[{...occ,position:'начало'}]}});
 const f:SpeechFrame={id:'climb',verb_id:'climb',semantic_intent:'лазать по стволу',roles:[{role:'agent',case:'nom',preposition:'',required:true,allowed_entry_ids:['squirrel']},{role:'location',case:'dat',preposition:'по',required:true,allowed_entry_ids:['trunk']}]};
 const g=createSpeechConstructor([squirrel,climb,trunk,neutral],data([f]));
 const a=g.generate({kind:'sentence',targetSound:'л',minWords:4,maxWords:4}).items[0];
 assert.equal(a?.text,'Белка лазает по стволу.');
 assert.deepEqual(a?.coverage,{words:3,sounds:3,prepositions:1,prepositionSounds:0});
 assert.equal(g.generate({kind:'sentence',targetSound:'л',maxWords:3}).items.length,0);
 assert.equal(g.generate({kind:'sentence',targetSound:'л',excludeSounds:['п']}).items.length,0);
 const pSounds={п:[{position:'начало',before:null,after:'а',eligibility:'eligible'}]};
 const father=word('father','папа','noun',{inflections:{nomn_sing:'папа'},phonemes:['п','а','п','а'],sounds:pSounds});
 const walk=word('walk','прыгать','verb',{inflections:{present_3sg:'прыгает'},formMaterials:{прыгает:form('прыгает',['п','р','ы','г','а','й','э','т'],pSounds)}});
 const path=word('path','площадка','noun',{inflections:{datv_sing:'площадке',loct_sing:'площадке'},formMaterials:{площадке:form('площадке',['п','л','а','щ','а','т',"к'",'э'],pSounds)}});
 const po=neutral,na=word('na','на','preposition');
 const make=(prep:string,c:'dat'|'prep'):SpeechFrame=>({id:prep,verb_id:'walk',semantic_intent:'идти',roles:[{role:'agent',case:'nom',preposition:'',required:true,allowed_entry_ids:['father']},{role:'location',case:c,preposition:prep,required:true,allowed_entry_ids:['path']}]});
 const h=createSpeechConstructor([father,walk,path,po,na],data([make('на','prep'),make('по','dat')]));
 assert.equal(h.generate({kind:'sentence',targetLetters:['п'],limit:1}).items[0]?.coverage?.prepositionLetters,1);
 assert.equal(h.generate({kind:'sentence',targetSound:'п',limit:1}).items[0]?.coverage?.prepositionSounds,1);
 assert(h.generate({kind:'sentence',targetSound:'п'}).items.some(x=>x.text.includes(' на ')&&x.coverage?.sounds===3));
 const noHit={...father,label:'мама',inflections:{nomn_sing:'мама'}};
 assert.equal(createSpeechConstructor([noHit,walk,path,po,na],data([make('по','dat')])).generate({kind:'sentence',targetLetters:['п']}).items.length,0);
});
