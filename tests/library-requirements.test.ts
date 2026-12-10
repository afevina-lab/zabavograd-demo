import test from 'node:test';
import assert from 'node:assert/strict';
import {initialLearning,learningPool} from '../src/learning.ts';
import {libraryNeededForLearning} from '../src/library-requirements.ts';
import {defaultFilters} from '../src/model.ts';
import type {Word} from '../src/material-types.ts';
const w:Word={id:'apple',label:'яблоко',topic:null,subcategory:null,position:'',type:null,opposition:[],weight:100,images:1,variants:[{id:'a',src:'/a.webp',depictedCount:1}]};
test('pure arithmetic does not require the dictionary',()=>{
 const math={...initialLearning,mode:'math' as const};
 assert.equal(libraryNeededForLearning(math),false);
 assert.deepEqual(learningPool([],defaultFilters,math),learningPool([w],defaultFilters,math));
 for(const task of ['composition','neighbors','parity','comparison'] as const){
  const l={...initialLearning,mode:'exercise' as const,exercise:{task,game:'matching' as const,limit:10}};
  assert.equal(libraryNeededForLearning(l),false);
  assert.deepEqual(learningPool([],defaultFilters,l),learningPool([w],defaultFilters,l));
 }
});
test('lexical material and picture quantities require detailed data',()=>{
 assert(libraryNeededForLearning(initialLearning));
 assert(libraryNeededForLearning({...initialLearning,mode:'exercise',exercise:{task:'number-quantity',game:'matching'}}));
 assert(libraryNeededForLearning({...initialLearning,mode:'exercise',exercise:{task:'comparison',game:'matching',quantityPictures:true}}));
});
