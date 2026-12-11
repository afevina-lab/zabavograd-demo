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
const words:Word[]=examples.map(([label,phonemes],i)=>({id:'phonetic-'+i,label,phonemes,syllableCount:phonemes.filter(s=>'аэоуыи'.includes(s)).length,topic:null,subcategory:null,position:'',type:1,opposition:[],weight:90,images:1,variants:[{id:'v'+i,src:'image-'+i+'.webp'}]}));
const find=(tree:CatalogNode,path:string[])=>path.reduce<CatalogNode|undefined>((node,title)=>node?.children.find(n=>n.title===title),tree);
const games:Mechanic[]=['memory','matching','sorting','conveyor','transformations','maze'];

test('The registered phonetic navigation remains visible in every game; unsupported leaves explain why',()=>{
 for(const game of games){
  const presets=buildTaskPresets(words,game),tree=buildTaskCatalog(presets,words,game);
  const phonetics=['Развитие речи','Фонематические процессы','Звуковой анализ'];
  assert(find(tree,[...phonetics,'Место звука в слове','Определение первого звука']),game);
  assert(find(tree,[...phonetics,'Характеристика звуков','Твёрдый или мягкий']),game);
  const same=find(tree,[...phonetics,'Подбор слов по звуковому условию','Подбор слов с одинаковым первым звуком']);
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

test('Sound-to-letter pairing is excluded; same-sound pairs use two images and actual phonemes',()=>{
 for(const game of ['memory','matching','transformations'] as const){
  assert(!compatibleTask('first-sound',game));
  assert(!compatibleTask('last-sound',game));
  const o=exercisePresetOptions(words,'same-first',game);assert(o,game);
  const rows=generateExerciseWords(words,o);assert(validExercisePool(rows,game));
  for(const row of rows){
   const {prompt,response}=row.exercise!;
   assert.equal(prompt.kind,'image');assert.equal(response.kind,'image');
   if(prompt.kind==='image'&&response.kind==='image'){
    const a=words.find(w=>w.variants?.[0].src===prompt.src)!;
    const b=words.find(w=>w.variants?.[0].src===response.src)!;
    assert.notEqual(a.id,b.id);assert.equal(a.phonemes?.[0],b.phonemes?.[0]);
   }
  }
 }
});
test('Pedagogically unsuitable game-task combinations are excluded from playable presets',()=>{
 for(const id of ['sound-analysis','sound-count','syllable-count','syllable-schema','gender','composition','neighbors'])assert(!compatibleTask(id,'memory'),id);
 assert(!compatibleTask('gender','matching'));
 for(const game of ['matching','transformations'] as const)assert(!compatibleTask('parity',game));
 for(const game of ['sorting','conveyor','maze'] as const)assert(compatibleTask('parity',game));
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
 const preset=buildTaskPresets(words,'matching').find(p=>p.id==='exercise:sound-count')!;
 assert(preset);
 const previous={...initialLearning,mode:'exercise' as const,exercise:{task:'sound-count',game:'conveyor' as const,target:'3'},categoryPaths:['Животные']};
 const transferred=transferTaskPreset(preset,previous,defaultFilters);
 assert.equal(transferred.learning.exercise?.game,'matching');
 assert.equal(transferred.learning.exercise?.target,undefined);
 assert.deepEqual(transferred.learning.categoryPaths,['Животные']);
});
