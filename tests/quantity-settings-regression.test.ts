import test from 'node:test';
import assert from 'node:assert/strict';
import {generateExerciseWords} from '../src/exercise-generator.ts';
import {effectiveExerciseLimit,exerciseGenerationLimit} from '../src/math-material.ts';
import type {Word} from '../src/material-types.ts';
const word:Word={id:'apple',label:'яблоко',topic:null,subcategory:null,position:'',type:null,opposition:[],weight:100,images:1,variants:[{id:'apple',src:'/apple.webp',depictedCount:1}]};
test('matching number–quantity uses 1–10 in both directions and retains source labels',()=>{
 for(const reverse of [false,true]){const rows=generateExerciseWords([word],{task:'number-quantity',game:'matching',limit:20,reverse});assert.equal(rows.length,10);for(const row of rows){const e=row.exercise!;const q=reverse?e.response:e.prompt;assert.equal(q.kind,'quantity');if(q.kind==='quantity'){assert(q.count>=1&&q.count<=10);assert.equal(q.srcs.length,q.count);assert(q.labels?.every(label=>label==='яблоко'));}}}
 assert.equal(generateExerciseWords([word],{task:'number-quantity',game:'matching',limit:1}).length,1);
 assert.equal(effectiveExerciseLimit({task:'number-quantity',game:'matching',limit:20,limitManual:true},6),10);
 assert.equal(exerciseGenerationLimit({task:'number-quantity',game:'matching'},6),10);
});
test('memory ignores the obsolete reverse setting',()=>{const a=generateExerciseWords([word],{task:'number-quantity',game:'memory',limit:5,reverse:false}),b=generateExerciseWords([word],{task:'number-quantity',game:'memory',limit:5,reverse:true});assert.deepEqual(a,b);assert(a.length>0);});
