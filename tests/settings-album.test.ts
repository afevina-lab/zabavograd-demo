import test from 'node:test';
import assert from 'node:assert/strict';
import {buildTaskPresets} from '../src/task-presets.ts';
import {buildTaskCatalog} from '../src/settings/task-catalog.ts';
import {gameRecommendations,materialPreference,recommendedSeconds} from '../src/settings/difficulty.ts';
import {learningPool,initialLearning} from '../src/learning.ts';
import {defaultFilters} from '../src/model.ts';
import type {Word} from '../src/material-types.ts';
const words:Word[]=Array.from({length:12},(_,i)=>({id:String(i),label:i<6?'кот':'корова',categories:[i<6?'Животные/Домашние/Кошки':'Животные/Домашние/Коровы'],variants:[{id:'v'+i,src:'test.webp'}],topic:null,subcategory:null,position:'',type:1,opposition:[],weight:50,images:1,syllableCount:i<6?1:3}));
test('Catalog retains every stable task ID, including broad topics and reading variants',()=>{
 const presets=buildTaskPresets(words),tree=buildTaskCatalog(presets,words),ids:string[]=[];
 const visit=(n:ReturnType<typeof buildTaskCatalog>)=>{if(n.id)assert(n.picture?.image.src);if(n.preset)ids.push(n.preset.id);n.children.forEach(visit)};visit(tree);assert.deepEqual(ids.sort(),presets.map(p=>p.id).sort());
});
test('Material difficulty changes preference without removing explicit topics or approved words',()=>{
 const l={...initialLearning,mode:'lexical' as const,categoryPaths:['Животные/Домашние/Коровы']};
 const easy=learningPool(words,defaultFilters,{...l,materialDifficulty:1}),hard=learningPool(words,defaultFilters,{...l,materialDifficulty:5});assert.deepEqual(easy.map(w=>w.id),hard.map(w=>w.id));assert.equal(easy.length,6);assert(easy.every(w=>w.categories?.includes(l.categoryPaths[0])&&w.weight>0));assert.equal(materialPreference(words[0],{...l,materialDifficulty:1,selectionMode:'approved'}),1);
});
test('Reading by topic keeps reading mode and restricts the actual pool to that topic',()=>{
 const p=buildTaskPresets(words).find(p=>p.id==='reading:Животные/Домашние/Кошки')!;assert.equal(p.learning.mode,'reading');const pool=learningPool(words,defaultFilters,p.learning);assert.equal(pool.length,6);assert(pool.every(w=>w.label==='кот'));
});
test('Memory time accounts for nonlinear pair search; profiles distinguish mechanics',()=>{
 const six=recommendedSeconds('memory',6,3,3),twelve=recommendedSeconds('memory',12,3,3);assert(twelve>six*2);assert(recommendedSeconds('memory',6,3,3,true)<six);assert(recommendedSeconds('sorting',6,3,3)!==six);assert(gameRecommendations('memory',1).quantity<gameRecommendations('memory',5).quantity);
});
