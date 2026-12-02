import test from 'node:test';
import assert from 'node:assert/strict';
import {mazeWordPools} from '../src/maze-material.ts';
import {initialLearning} from '../src/learning.ts';
import {defaultFilters} from '../src/model.ts';
import type {Word} from '../src/material-types.ts';
test('Maze letter routes use selected letters and other letters as distractors',()=>{const l={...initialLearning,mode:'reading' as const,contentKinds:['letters' as const],reading:{available:['р','л'],required:[]}};const p=mazeWordPools([],defaultFilters,l,'words','rule');assert.deepEqual(p.yes.map(c=>c.text),['Р','Л']);assert(p.no.length===31);assert(p.no.every(c=>c.word?.materialKind==='letters'));assert(!p.no.some(c=>['Р','Л'].includes(c.text)));});
test('Maze speech pool can use words without pictures while explicit picture mode stays strict',()=>{const w:Word={id:'a',label:'рак',topic:null,subcategory:null,position:'',type:1,opposition:[],weight:100,images:0,phonemes:['р','а','к'],sounds:{р:[{position:'начало',before:null,after:null,eligibility:'eligible'}]}};const l={...initialLearning,mode:'automation' as const,sounds:['р']};assert.equal(mazeWordPools([w],defaultFilters,l,'mixed','arrows').yes.length,1);assert.equal(mazeWordPools([w],defaultFilters,l,'pictures','arrows').yes.length,0);});
