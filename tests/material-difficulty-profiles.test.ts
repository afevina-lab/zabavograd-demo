import test from 'node:test';
import assert from 'node:assert/strict';
import {initialLearning,learningPool,balancedPick,type Learning} from '../src/learning.ts';
import {defaultFilters,type Word} from '../src/model.ts';
import {mathMaterial,effectiveMathSettings,effectiveExerciseLimit,MAX_PRODUCT} from '../src/math-material.ts';
import {readingOptions,readingLabel,generateCombinations} from '../src/reading.ts';
import {pickWords} from '../src/material-selection.ts';
const word=(id:string,band:1|2|3|4|5,level:1|2|3|4|5=3):Word=>({id,label:id,weight:70,acquisitionAge:2,topic:null,subcategory:null,position:'',type:null,opposition:[],images:0,selectionProfile:{level,band,lexical:false}});
test('automatic default is any; game scale stays separate',()=>{
 assert.equal(initialLearning.materialDifficulty,6);
 assert.equal(readingOptions({...initialLearning,mode:'reading'}).splitSyllables,false);
});
test('depletion exhausts simpler bands before choosing harder ones',()=>{
 const pool=[word('primary',3),word('lower',1),word('hard',4),word('harder',5)];
 assert.deepEqual(pickWords(pool,3,()=>.99).map(w=>w.id),['primary','lower','hard']);
 assert.throws(()=>pickWords(pool,4,()=>.99));
});
test('manual reading settings override profile; syllables survive fallback',()=>{
 const l:Learning={...initialLearning,mode:'reading',materialDifficulty:3};
 assert.equal(readingLabel('машина',l),'МА-ШИ-НА');
 assert.equal(readingOptions({...l,materialDifficulty:2}).withoutConsonantChanges,true);
 assert.equal(readingOptions(l).withoutConsonantChanges,false);
 assert.equal(readingLabel('машина',{...l,reading:{splitSyllables:false}}),'МАШИНА');
 const pool=learningPool([{...word('дом',1),label:'дом',phonemes:['д','о','м']},{...word('машина',3),label:'машина',phonemes:['м','а','ш','ы','н','а']}],defaultFilters,{...l,reading:{max:3}});
 assert.deepEqual(pool.map(w=>w.label),['дом']);
});
test('vowel-vowel and four-letter patterns are available for automatic reading',()=>{
 const l:Learning={...initialLearning,mode:'reading',contentKinds:['syllables'],materialDifficulty:1,reading:{available:[...'аумкрт']}};
 const values=generateCombinations(l);
 assert.ok(values.some(w=>w.label==='ау'));
 assert.ok(values.some(w=>w.label==='кра'));
 assert.ok(values.some(w=>w.syllablePattern==='CCCV'));
});
test('advanced multiplication and exact division use operand bands and allow large products',()=>{
 const base={add:false,subtract:false,multiply:true,divide:false};
 const products=mathMaterial(base,5);
 assert.ok(products.some(w=>Number(w.answer)>1000&&w.mathBand===5));
 assert.equal(MAX_PRODUCT,998001);
 for(const w of products.filter(w=>w.mathBand===5)){
  const [a,b]=w.label.split(' × ').map(Number);
  assert.ok(a>=10&&a<=999&&b>=10&&b<=999);assert.equal(Number(w.answer),a*b);
 }
 const division=mathMaterial({...base,multiply:false,divide:true},5);
 assert.ok(division.some(w=>w.mathBand===5));
 for(const w of division){const [a,b]=w.label.split(' ÷ ').map(Number);assert.ok(b>0&&a%b===0);assert.equal(Number(w.answer),a/b);}
 assert.ok(mathMaterial({...base,target:1000},5).every(w=>Number(w.answer)<=1000));
 assert.equal(effectiveMathSettings(base,5).target,MAX_PRODUCT);
 assert.equal(effectiveExerciseLimit({task:'composition',limitManual:false},6),10);
 assert.equal(effectiveExerciseLimit({task:'composition',limit:18,limitManual:true},1),18);
});

import {arithmeticDeck} from '../src/conveyor.ts';
import {makeSorting} from '../src/sorting.ts';
test('conveyor and maze arithmetic path uses advanced profile, not legacy cap',()=>{
 const l:Learning={...initialLearning,mode:'math',materialDifficulty:5,math:{add:false,subtract:false,multiply:true}};
 const deck=arithmeticDeck(12,10,true,()=>.99,{add:false,subtract:false,multiply:true},l);
 assert.ok(deck.some(c=>Number(c.original)>1000));
 assert.ok(deck.every(c=>c.selectionWord?.mathBand===5));
 for(const c of deck){const [left,shown]=c.text.split(' = '),[a,b]=left.split(' × ').map(Number);assert.equal(Number(shown)===a*b,c.expected);}
 assert.ok(mathMaterial(l.math,5).every((w,i,rows)=>rows.findIndex(x=>x.answer===w.answer)===i));
});
test('sorting gives preferred bands priority, then lower reserves',()=>{
 const pool=[word('primary',3),word('lower',1),word('hard',4),word('harder',5)];
 const other=[word('other',3)];
 assert.deepEqual(makeSorting([pool,other],[2,1],()=>.99).map(x=>x.word.id).sort(),['lower','other','primary']);
});

