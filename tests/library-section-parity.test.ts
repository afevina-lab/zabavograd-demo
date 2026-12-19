import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sections,mergeLibraryParts,type LibraryIndex,type LibraryPart} from '../src/library-sections.ts';
import {libraryMaskForLearning} from '../src/library-requirements.ts';
import {initialLearning,learningPool,type Learning} from '../src/learning.ts';
import {defaultFilters} from '../src/model.ts';
import type {Word} from '../src/material-types.ts';
const read=(file:string)=>JSON.parse(readFileSync(new URL('../public/'+file,import.meta.url),'utf8'));
const fields=(w:Word)=>({id:w.id,label:w.label,answer:w.answer,weight:w.weight,selectionPriority:w.selectionPriority,selectionProfile:w.selectionProfile,selectionManual:w.selectionManual,phonemes:w.phonemes,variants:w.variants,exercise:w.exercise});
test('split library gives identical material IDs, difficulty, illustrations and task answers',()=>{
 const all=read('library.json') as Word[],index=read('library-index.json') as LibraryIndex;
 const parts=sections.map(([name,bit])=>({bit,part:read('library-sections/'+name+'.json') as LibraryPart}));
 const cache=new Map<number,Word[]>();
 const lexical:Learning={...initialLearning,mode:'lexical',categoryPaths:['Растительный мир и грибы/Грибы']};
 const cases:Learning[]=[lexical,{...initialLearning,mode:'automation',sounds:['р']},{...initialLearning,mode:'reading'},{...initialLearning,mode:'structure'}];
 for(const task of ['number-quantity','object-shape','one-many','diminutive','speech-count','sound-analysis','stressed-vowel','translation','part-whole','dwelling','synonyms'] as const)cases.push({...initialLearning,mode:'exercise',exercise:{task,game:'matching',limit:7}});
 for(const l of cases){
  const mask=libraryMaskForLearning(l,'matching');let partial=cache.get(mask);if(!partial){partial=mergeLibraryParts(index,parts.filter(p=>mask&p.bit).map(p=>p.part));cache.set(mask,partial);}
  for(const materialDifficulty of [3,6] as const){
   const task={...l,materialDifficulty};
   assert.deepEqual(learningPool(partial,defaultFilters,task).map(fields),learningPool(all,defaultFilters,task).map(fields),l.mode+' '+(l.exercise?.task||'')+' level '+materialDifficulty);
  }
 }
});
