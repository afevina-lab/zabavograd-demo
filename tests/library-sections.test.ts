import test from 'node:test';
import assert from 'node:assert/strict';
import {CORE,PHONETICS,MORPHOLOGY,SEMANTICS,TRANSLATIONS,FULL,mergeLibraryParts,type LibraryIndex,type LibraryPart} from '../src/library-sections.ts';
import {libraryMaskForLearning} from '../src/library-requirements.ts';
import {initialLearning,learningPool} from '../src/learning.ts';
import {defaultFilters} from '../src/model.ts';
import type {Word} from '../src/material-types.ts';
const apple:Word={id:'a',label:'яблоко',topic:'Фрукты',subcategory:null,position:'',type:null,opposition:[],weight:100,images:1,acquisitionAge:3,categories:['Фрукты'],phonemes:['й\'','а','б','л','а','к','а'],variants:[{id:'a',src:'/a.webp',depictedCount:1}]};
const index:LibraryIndex={schema:1,revision:'x',words:[apple]};
const phonetics:LibraryPart={schema:1,revision:'x',section:'phonetics',rows:[{id:'a',sounds:{},letters:{}}]};
const translations:LibraryPart={schema:1,revision:'x',section:'translations',rows:[{id:'a',translations:{en:{text:'apple'}}}]};
test('section assembly preserves base fields and never mutates the index',()=>{
 const result=mergeLibraryParts(index,[phonetics,translations]);assert.deepEqual(result[0],{...apple,sounds:{},letters:{},translations:{en:{text:'apple'}}});assert.equal(apple.translations,undefined);assert.equal(apple.sounds,undefined);
 assert.throws(()=>mergeLibraryParts(index,[{...phonetics,revision:'y'}]));assert.throws(()=>mergeLibraryParts(index,[{...phonetics,rows:[{id:'missing'}]}]));
});
test('simple lexical selection uses the core, while specialized tasks use their fields',()=>{
 const l={...initialLearning,mode:'lexical' as const,categoryPaths:['Фрукты']};
 assert.equal(libraryMaskForLearning(l,'memory'),CORE);
 assert.equal(libraryMaskForLearning(l,'sorting'),FULL);
 assert.equal(libraryMaskForLearning({...l,mode:'automation',sounds:['р']},'memory'),PHONETICS|MORPHOLOGY);
 assert.equal(libraryMaskForLearning({...l,mode:'exercise',exercise:{task:'translation',game:'matching'}},'matching'),PHONETICS|MORPHOLOGY|TRANSLATIONS);
 assert.deepEqual(learningPool([apple],defaultFilters,l).map(w=>w.id),learningPool(mergeLibraryParts(index,[phonetics,translations]),defaultFilters,l).map(w=>w.id));
});
