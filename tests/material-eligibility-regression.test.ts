import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initialLearning,learningPool,balancedPick,type Learning} from '../src/learning.ts';
import {defaultFilters,type Word} from '../src/model.ts';
import {familiarityBand,attachMaterialProfile} from '../src/material-difficulty-profile.ts';
import {materialFallbackKey,preferredMaterialOrder} from '../src/material-selection.ts';
import {makeSorting} from '../src/sorting.ts';
import {pickDistractors} from '../src/task-material-policy.ts';
const categories=['Животный мир/Рыбы'];
const make=(id:string,label=id,age=2.2,weight=90):Word=>({id,label,acquisitionAge:age,weight,phonemes:['м','а'],syllableCount:1,topic:null,subcategory:null,position:'',type:1,opposition:[],images:1,variants:[{id:'v-'+id,src:'/assets/'+id+'.webp'}],categories,categoryTypicality:{[categories[0]]:'prototype'}});
const simple=[make('a','мама'),make('b','папа'),make('c','кот'),make('d','дом'),make('e','мяч'),make('f','кукла')];
const difficult=[make('beaver','бобр',6.143,42.74),make('vendor','продавец',5.26,59.94),make('pigeon','голубь',4.1,62.9),make('catfish','сом',7.55,38.7)];
const l:Learning={...initialLearning,materialDifficulty:1,mode:'any'};
test('real familiarity data puts catfish, beaver, vendor and pigeon above very simple',()=>{
 const library:Word[]=JSON.parse(readFileSync('public/library.json','utf8'));
 for(const [label,band] of [['сом',4],['бобр',3],['продавец',3],['голубь',2]] as const){
  const w=library.find(w=>w.label===label);assert(w,label);assert.equal(familiarityBand(w),band,label);
 }
 const pool=learningPool(library,defaultFilters,l).filter(w=>w.variants?.length);
 const easy=pool.filter(w=>w.selectionProfile?.band===1);
 assert(easy.length>=6,'Real illustrated bank: '+easy.length);
 const chosen=balancedPick(pool,6,l,()=>.999);
 assert(chosen.every(w=>w.selectionProfile?.band===1));
 assert.equal(materialFallbackKey(chosen,1),'');
 console.log('Illustrated very simple bank:',easy.length);
});
test('all lexical words are profiled even without topic; age AND weight are respected',()=>{
 assert.equal(familiarityBand(make('rare','редкое',2,45)),3);
 for(const mode of ['any','lexical','automation','search','reading','structure'] as const){
  const state={...l,mode,categoryPaths:mode==='lexical'?categories:undefined,sounds:['м']};
  const pool=[...simple,...difficult].map(w=>attachMaterialProfile(w,state));
  assert(pool.every(w=>w.selectionProfile));
  assert(pool.filter(w=>difficult.some(x=>x.id===w.id)).every(w=>w.selectionProfile!.band>1));
 }
 const auto={...l,mode:'lexical' as const,categoryPaths:categories};
 const pool=learningPool([...difficult,...simple],defaultFilters,auto);
 assert(balancedPick(pool,6,auto,()=>.99).every(w=>w.selectionProfile?.band===1));
 assert(learningPool([...difficult,...simple],defaultFilters,{...auto,materialDifficulty:6}).every(w=>!w.selectionProfile));
});
test('specialized exercises use real source familiarity before choosing prompts',()=>{
 const rows=learningPool([...difficult,...simple],defaultFilters,{...l,mode:'exercise',exercise:{task:'syllable-count',game:'sorting'}});
 assert(rows.length>=6);
 assert(rows.every(w=>w.selectionProfile));
 assert(rows.filter(w=>w.exercise?.sourceId==='catfish').every(w=>w.selectionProfile!.band===4));
});
test('real reserve exhausted from easiest before harder; notice only for final automatic selection',()=>{
 const reserve=[make('near1','простое1',2.5,60),make('near2','простое2',2.8,60)];
 const pool=learningPool([...simple,...reserve,...difficult],defaultFilters,l);
 const chosen=balancedPick(pool,8,l,()=>.999);
 assert.equal(chosen.filter(w=>w.selectionProfile!.band===1).length,6);
 assert.equal(chosen.filter(w=>w.selectionProfile!.band>1).length,2);
 assert(chosen.some(w=>w.id==='near1'));
 assert(chosen.every(w=>w.acquisitionAge!<=3));
 assert.throws(()=>balancedPick(pool,9,l));
 assert(!chosen.some(w=>w.label==='сом'));
 assert(materialFallbackKey(chosen,1).length>0);
 assert.equal(materialFallbackKey(chosen,1,true),'');
 assert.equal(materialFallbackKey(chosen,6),'');
 const ordered=preferredMaterialOrder(pool,4,()=>.999);
 assert(ordered.slice(0,6).every(w=>w.selectionProfile!.band===1));
});
test('sorting does not take a hard word when an easy distinct assignment exists',()=>{
 const pool=learningPool([...simple,...difficult],defaultFilters,l);
 const first=pool.filter(w=>['a','b','c','beaver'].includes(w.id)),second=pool.filter(w=>['b','c','d','catfish'].includes(w.id));
 for(const rng of [()=>0,()=>.999]){
  const picked=makeSorting([first,second],[2,2],rng);
  assert.equal(new Set(picked.map(x=>x.word.id)).size,4);
  assert(picked.every(x=>x.word.selectionProfile!.band===1));
 }
});
test('negative examples cannot outrank the available easy bank merely by being similar',()=>{
 const lex:Learning={...l,mode:'lexical',categoryPaths:categories};
 const outside=(w:Word)=>({...w,categories:['Дом и быт/Мебель'],categoryTypicality:undefined});
 const close={...difficult[0],categories:['Животный мир/Морские обитатели'],categoryTypicality:undefined};
 const picked=pickDistractors([close,...simple.map(outside)],4,lex,()=>.999);
 assert(picked.every(w=>w.selectionProfile?.band===1));
});

