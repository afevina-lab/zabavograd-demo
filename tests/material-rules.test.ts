import test from 'node:test';
import assert from 'node:assert/strict';
import {learningPool,initialLearning,changeTargetSound,type Learning} from '../src/learning.ts';
import {defaultFilters,type Word} from '../src/model.ts';
const word=(id:string,topic:string,type:number|null,phonemes:string[]):Word=>({id,label:id,topic,subcategory:null,type,phonemes,sounds:{р:[{position:'начало',before:null,after:null}]},position:'начало',opposition:[],weight:1,images:1});
const words=[word('a','Фрукты',null,['р','а']),word('b','Ягоды',2,['р',"л'"]),word('c','Посуда',3,['р','о'])];
const lexical=(topics:string[]):Learning=>({...initialLearning,mode:'lexical',sounds:[],topics,excludedSounds:[]});
test('lexical themes form a union and ignore unrelated syllable settings',()=>{
 assert.deepEqual(learningPool(words,{...defaultFilters,types:[],untyped:false},lexical(['Фрукты','Ягоды'])).map(w=>w.id),['a','b']);
});
test('additional rules union then exclusions subtract globally',()=>{
 const l={...lexical(['Фрукты']),additional:[{learning:lexical(['Ягоды']),filters:defaultFilters}],excludedSounds:["л'"]};
 assert.deepEqual(learningPool(words,defaultFilters,l).map(w=>w.id),['a']);
 const exclusion={...lexical(['Фрукты','Ягоды']),exclusions:[{learning:lexical(['Ягоды']),filters:defaultFilters}]};
 assert.deepEqual(learningPool(words,defaultFilters,exclusion).map(w=>w.id),['a']);
});
test('target sound cannot exclude itself; unknown phonetics do not pass an explicit sound exclusion',()=>{
 const l={...initialLearning,mode:'automation' as const,sounds:['р'],excludedSounds:['р']};assert.equal(learningPool(words,defaultFilters,l).length,3);
 assert.equal(learningPool([{...words[0],phonemes:null}],defaultFilters,{...l,excludedSounds:["л'"]}).length,0);
});

test('default material is unrestricted and automation requires a chosen sound',()=>{assert.equal(initialLearning.mode,'any');assert.deepEqual(initialLearning.sounds,[]);assert.equal(learningPool(words,defaultFilters,initialLearning).length,3);assert.equal(learningPool(words,defaultFilters,{...initialLearning,mode:'automation'}).length,0);});


test('soft V automation always excludes ЧЕРВЯК when R or soft R are forbidden',()=>{
 const worm:Word={...words[0],id:'worm',label:'червяк',type:6,weight:50,
  phonemes:["ч'",'э','р',"в'",'а','к'],
  sounds:{"в'":[{position:'середина',before:'р',after:null,eligibility:'eligible'}]}};
 const l:Learning={...initialLearning,mode:'automation',sounds:["в'"],excludedSounds:['р',"р'"]};
 assert.deepEqual(learningPool([worm],defaultFilters,l),[]);
 assert.deepEqual(learningPool([worm],defaultFilters,{...l,excludedSounds:[]}).map(w=>w.id),['worm']);
 const changed=changeTargetSound({...l,sounds:['в']},"в'",true);
 assert.deepEqual(changed.sounds,["в'"]);
 assert.deepEqual(changed.excludedSounds,['р',"р'"]);
 assert.deepEqual(learningPool([worm],defaultFilters,changed),[]);
});

test('target phoneme removes only its own prohibition and keeps the other forbidden sounds',()=>{
 const l:Learning={...initialLearning,mode:'automation',sounds:['в'],excludedSounds:['р',"р'","в'"]};
 const selected=changeTargetSound(l,"в'",true);
 assert.deepEqual(selected.sounds,["в'"]);
 assert.deepEqual(selected.excludedSounds,['р',"р'"]);
});

test('a second catalog topic contributes its words and shares all four exclusions',()=>{
 const topic=(path:string):Learning=>({...initialLearning,mode:'lexical',categoryPaths:[path],categoryPathsExact:true});
 const source=words.map(w=>({...w,categories:[w.topic],letters:{а:w.id==='a'?[{position:'начало'}]:[]}}));
 const main:Learning={...topic('Фрукты'),additional:[{learning:topic('Ягоды'),filters:defaultFilters}]};
 const ids=(exclusions:Learning['exclusions'])=>learningPool(source,defaultFilters,{...main,exclusions}).map(w=>w.id);
 assert.deepEqual(ids([]),['a','b']);
 assert.deepEqual(ids([{excludeBy:'topic',learning:topic('Ягоды'),filters:defaultFilters}]),['a']);
 assert.deepEqual(ids([{excludeBy:'structure',learning:{...initialLearning,mode:'structure'},filters:{...defaultFilters,types:[2],untyped:false}}]),['a']);
 assert.deepEqual(ids([{excludeBy:'letter',learning:{...initialLearning,mode:'search',searchTarget:'letter',sounds:['а']},filters:defaultFilters}]),['b']);
 assert.deepEqual(ids([{excludeBy:'sound',learning:{...initialLearning,mode:'search',searchTarget:'sound',sounds:['р']},filters:defaultFilters}]),[]);
});
