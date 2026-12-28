import test from 'node:test';
import assert from 'node:assert/strict';
import {basicReadingKind} from '../src/material-types.ts';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {initialLearning,learningPool,balancedPick,type Learning} from '../src/learning.ts';
import {defaultFilters,type Word} from '../src/model.ts';
import {exerciseTasks} from '../src/task-registry.ts';
import {generateExerciseWords} from '../src/exercise-generator.ts';
import {eligibleMaterial,formMaterial} from '../src/material-eligibility.ts';
import {materialConveyorDeck} from '../src/conveyor.ts';
import {mazeWordPools} from '../src/maze-material.ts';
import {pickDistractors,validDistractor} from '../src/task-material-policy.ts';
const {formMaterialExporter}=createRequire(import.meta.url)('../scripts/form-materials.cjs');
const make=(id:string,age=2,weight=90):Word=>({id,label:id,weight,acquisitionAge:age,topic:null,subcategory:null,position:'',type:1,opposition:[],images:1,variants:[{id:'image-'+id,src:'/assets/'+id+'.webp',depictedCount:1}],phonemes:['в','а'],syllableCount:1,categories:['Быт']});
const easy=make('ваза'),hard=make('садовник',7.5),harder=make('водоворот',9),l:Learning={...initialLearning,materialDifficulty:1};
test('shortage never brings in old-age words, manual choice overrides age and zero weight',()=>{
 const pool=learningPool([easy,hard,harder],defaultFilters,l);
 assert.deepEqual(pool.map(w=>w.id),[easy.id]);assert.throws(()=>balancedPick(pool,2,l));
 const manual=learningPool([hard,{...harder,weight:0}],defaultFilters,{...l,selectionMode:'approved',approvedWordIds:[hard.id,harder.id]});
 assert.equal(balancedPick(manual,2,l).length,2);
 assert.equal(eligibleMaterial(manual[1],l),null,'manual metadata cannot leak into a later automatic selection');
});
test('plural and diminutive answers have their own age and phonetics',()=>{
 const base={...easy,verifiedForms:{plural:'вазы',diminutive:'вазочка'},formMaterials:{'вазы':{label:'вазы',weight:90,acquisitionAge:6,ageSource:'own' as const,phonemes:['в','а','з','ы']},'вазочка':{label:'вазочка',weight:90,acquisitionAge:7,ageSource:'own' as const}}};
 for(const task of ['one-many','diminutive']){
  assert.equal(generateExerciseWords([base],{task,game:'memory'},1).length,0);
  assert.equal(generateExerciseWords([base],{task,game:'memory'},undefined,[base],{...l,mode:'exercise',selectionMode:'approved'}).length,1);
 }
 assert.equal(formMaterial(base,'вазочка').phonemes,null);
 assert.deepEqual(formMaterial(base,'вазы').phonemes,['в','а','з','ы']);
});
test('export uses own form norms, explicit inheritance, and never base phonetics',()=>{
 const base={id:'a',lemma:'ваза',selection:{base_weight:90,familiarity:{components:{aoa:{value:2}},forms:{plural_nominative:{aoa:{value:6,status:'own_source_value'},familiarity_score:40}}}},morphology:{data:{plural_nominative:'вазы',diminutive:'вазочка'}}};
 const result=formMaterialExporter([base])(base);
 assert.equal(result['вазы'].acquisitionAge,6);assert.equal(result['вазы'].ageSource,'own');assert.equal(result['вазы'].weight,40);
 assert.equal(result['вазочка'].acquisitionAge,2);assert.equal(result['вазочка'].ageSource,'inherited');assert.equal(result['вазочка'].phonemes,null);
 const own={id:'b',lemma:'вазочка',selection:{base_weight:35,familiarity:{components:{aoa:{value:7}}}}};
 assert.equal(formMaterialExporter([base,own])(base)['вазочка'].acquisitionAge,7);
});
test('conveyor and maze check incorrect words as strictly as correct words',()=>{
 const state:Learning={...l,mode:'lexical',categoryPaths:['Быт']};
 const no={...make('мяч'),categories:['Игрушки']},old={...hard,categories:['Игрушки']};
 const cards=materialConveyorDeck([easy,hard],[no,old],10,state,()=>.9);
 assert(cards.some(c=>!c.expected));assert(cards.every(c=>c.word!.acquisitionAge!<=3));
 const pools=mazeWordPools([easy,hard,no,old],defaultFilters,state,'pictures','rule');
 assert.deepEqual(pools.yes.map(c=>c.word!.id),[easy.id]);assert.deepEqual(pools.no.map(c=>c.word!.id),[no.id]);
 assert(pickDistractors([no,old],4,state).every(w=>w.id===no.id));
 assert.equal(validDistractor(easy,{...state,categoryPaths:undefined,topics:['Быт']}),false);
});
test('game mechanics do not change the eligible speech bank',()=>{
 for(const gameDifficulty of [1,2,3,4,5] as const)assert.deepEqual(learningPool([easy,hard],defaultFilters,{...l,gameDifficulty}).map(w=>w.id),[easy.id]);
 assert(defaultFilters.types.includes(15));
});
test('every registered task and supported game obeys ages in the actual library',()=>{
 const words:Word[]=JSON.parse(readFileSync('public/library.json','utf8'));
 let combinations=0,rows=0,negative=0;
 for(const task of exerciseTasks.filter(t=>t.status==='available'))for(const game of task.games)for(const level of [1,2,3,4] as const){
  const state:Learning={...initialLearning,mode:'exercise',materialDifficulty:level,exercise:{task:task.id,game,sound:'с',level:'positions',limit:7}};
  const generated=learningPool(words,defaultFilters,state);combinations++;
  for(const w of generated){
   rows++;if(w.exercise?.expected===false)negative++;
   assert(w.selectionProfile,task.id+' '+game);
   assert(w.selectionProfile.band<=Math.min(5,level+1),task.id+' '+w.label);
   if(!w.mathBand&&!basicReadingKind(w))assert(typeof w.acquisitionAge==='number'&&w.acquisitionAge<=[3,5,7,12][level-1],task.id+' '+w.label);
  }
 }
 assert(combinations>100&&rows>100&&negative>0);
 console.log({taskGameLevels:combinations,checkedRows:rows,negativeRows:negative});
});
