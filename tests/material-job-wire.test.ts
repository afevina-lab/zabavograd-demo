import test from 'node:test';
import assert from 'node:assert/strict';
import {runMaterialJob,type MaterialJob} from '../src/material-jobs.ts';
import {packMaterial,unpackMaterial} from '../src/material-job-wire.ts';
import {initialLearning} from '../src/learning.ts';
import {defaultFilters} from '../src/model.ts';
import {newGroup} from '../src/sorting.ts';
import type {Word} from '../src/material-types.ts';
const word:Word={id:'a',label:'яблоко',topic:'Фрукты',subcategory:null,position:'',type:null,opposition:[],weight:100,images:1,categories:['Фрукты'],acquisitionAge:3,variants:[{id:'a',src:'/a.webp',depictedCount:1}]};
const learning={...initialLearning,mode:'lexical' as const,categoryPaths:['Фрукты']};
test('worker result round-trips full material and all derived values',()=>{
 const jobs:MaterialJob[]=[{kind:'learning',filters:defaultFilters,learning,includeUniverse:true},{kind:'learning',filters:defaultFilters,learning:{...initialLearning,mode:'exercise',exercise:{task:'number-quantity',game:'memory',limit:3}}},{kind:'sorting',groups:[{...newGroup(0),learning}],exclusions:[],pictures:true},{kind:'maze',filters:defaultFilters,learning,material:'pictures',mode:'arrows'}];
 for(const job of jobs){const result=runMaterialJob([word],job);assert.deepEqual(unpackMaterial(structuredClone(packMaterial(result,[word])),[word]),result)}
});
