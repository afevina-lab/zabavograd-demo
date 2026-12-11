import test from 'node:test';
import assert from 'node:assert/strict';
import {buildTaskPresets} from '../src/task-presets.ts';
import {buildTaskCatalog,transferTaskPreset,type CatalogNode} from '../src/settings/task-catalog.ts';
import {exercisePresetOptions,generateExerciseWords,validExercisePool} from '../src/exercise-generator.ts';
import {compatibleTask,exerciseRuleTitle} from '../src/task-registry.ts';
import {initialLearning} from '../src/learning.ts';
import {defaultFilters} from '../src/model.ts';
import {mazeWordPools} from '../src/maze-material.ts';
import type {Word,Mechanic} from '../src/material-types.ts';

const examples:[string,string[]][]=[
 ['мак',['м','а','к']],['мама',['м','а','м','а']],['мел',["м'",'э','л']],['мёд',["м'",'о','т']],
 ['кот',['к','о','т']],['дом',['д','о','м']],['утка',['у','т','к','а']],['каша',['к','а','ш','а']],
 ['дуб',['д','у','п']],['лиса',["л'",'и','с','а']],['лампа',['л','а','м','п','а']]
];
const words:Word[]=examples.map(([label,phonemes],i)=>({id:'phonetic-'+i,label,phonemes,syllableCount:phonemes.filter(s=>'аэоуыи'.includes(s)).length,topic:null,subcategory:null,position:'',type:1,opposition:[],weight:90,images:0}));
const find=(tree:CatalogNode,path:string[])=>path.reduce<CatalogNode|undefined>((node,title)=>node?.children.find(n=>n.title===title),tree);
const games:Mechanic[]=['memory','matching','sorting','conveyor','transformations','maze'];

test('The registered phonetic navigation remains visible in every game; unsupported leaves explain why',()=>{
 for(const game of games){
  const presets=buildTaskPresets(words,game),tree=buildTaskCatalog(presets,words,game);
  const phonetics=['Развитие речи','Фонематические процессы','Звуковой анализ'];
  assert(find(tree,[...phonetics,'Место звука в слове','Первый звук']),game);
  assert(find(tree,[...phonetics,'Характеристика звуков','Твёрдый или мягкий']),game);
  const same=find(tree,[...phonetics,'Подбор слов по звуковому условию','Одинаковый первый звук']);
  assert(same,game);
  if(game==='maze'||game==='conveyor'||game==='sorting')assert.equal(same.unavailableReason,'Не подходит механике этой игры',game);
  else if(game==='memory'||game==='matching')assert(same.preset,game);
 }
});

test('A phonetic preset searches for an available sound instead of rejecting a task because of its default',()=>{
 const fixture=words.filter(w=>w.phonemes?.includes('м')||w.phonemes?.includes("м'"));
 const o=exercisePresetOptions(fixture,'hard-soft','sorting');
 assert(o);assert.equal(o.sound,'м');
 assert(validExercisePool(generateExerciseWords(fixture,o),'sorting'));
});

test('First-sound cards use the existing pair and reveal generators in three games',()=>{
 for(const game of ['memory','matching','transformations'] as const){
  const o=exercisePresetOptions(words,'first-sound',game);assert(o,game);
  const rows=generateExerciseWords(words,o);assert(validExercisePool(rows,game));
  assert(rows.every(w=>w.exercise?.response.kind==='text'));
 }
});

test('Conveyor and maze classify first sounds against the same explicit condition',()=>{
 for(const game of ['conveyor','maze'] as const){
  const o=exercisePresetOptions(words,'first-sound',game);assert(o?.target,game);
  assert(compatibleTask('first-sound',game));
  const rows=generateExerciseWords(words,o);assert(validExercisePool(rows,game));
  assert(rows.every(w=>w.exercise?.expected===(w.exercise?.group===o.target)));
  assert(exerciseRuleTitle(o).includes(o.target));
  if(game==='maze'){
   const learning={...initialLearning,mode:'exercise' as const,exercise:o};
   const pools=mazeWordPools(words,defaultFilters,learning,'words','rule');
   assert(pools.yes.length&&pools.no.length);
   assert(pools.yes.every(c=>c.expected)&&pools.no.every(c=>!c.expected));
  }
 }
});

test('Moving an exercise to a different game replaces the old mechanism and obsolete group condition',()=>{
 const preset=buildTaskPresets(words,'matching').find(p=>p.id==='exercise:first-sound')!;
 assert(preset);
 const previous={...initialLearning,mode:'exercise' as const,exercise:{task:'first-sound',game:'conveyor' as const,target:'[м]'},categoryPaths:['Животные']};
 const transferred=transferTaskPreset(preset,previous,defaultFilters);
 assert.equal(transferred.learning.exercise?.game,'matching');
 assert.equal(transferred.learning.exercise?.target,undefined);
 assert.deepEqual(transferred.learning.categoryPaths,['Животные']);
});
