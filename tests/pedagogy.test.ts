import test from 'node:test';
import assert from 'node:assert/strict';
import {basicReadingKind} from '../src/material-types.ts';
import {containsAt,describe,family,topicCandidate} from '../src/settings/pedagogy.ts';
import {generateExerciseWords} from '../src/exercise-generator.ts';
import type {Word} from '../src/material-types.ts';

test('Один навык, разные действия и сопутствующие цели',()=>{
 assert.equal(family('same-first'),'first-sound');
 assert.notEqual(describe('same-first','matching').goal,describe('first-sound','matching').goal);
 assert.equal(topicCandidate('sound-count','memory'),false);
 assert.equal(topicCandidate('sound-presence','maze'),true);
 assert.equal(topicCandidate('dictionary','matching'),false);
 assert.deepEqual(describe('topics','maze',undefined,true).secondary,['Пространственная ориентировка','Последовательность действий']);
 assert.ok(describe('same-first','memory').secondary.includes('Зрительно-пространственная память'));
 assert.ok(!describe('topics','matching').secondary.includes('Установление причинно-следственных связей'));
});
test('В лабиринте и конвейере место звука меняет правильный ответ',()=>{
 const words=['сок','оса','нос','кот'].map((label,i)=>({label,id:String(i),phonemes:[...label],weight:100,variants:[],categories:[],type:1,opposition:[]} as unknown as Word));
 for(const game of ['maze','conveyor'] as const){
 for(const [i,place] of (['start','middle','end'] as const).entries()){
 const rows=generateExerciseWords(words,{game,task:'sound-presence',sound:'с',place,presentation:'word'});
 assert.deepEqual(rows.filter(w=>w.exercise?.expected).map(w=>w.exercise?.sourceId),[String(i)]);
 assert.equal(rows.length,4);
 }}
 assert.ok(!containsAt(["с'"],'с','start'));
 assert.ok(containsAt(['с','с','с'],'с','middle'));
});

import {oddSounds,section} from '../src/settings/pedagogy.ts';
import {compatibleTask,operations} from '../src/task-registry.ts';
import type {TaskPreset} from '../src/task-presets.ts';
test('Для исключения нужен один известный отрицательный пример, для пар нельзя повторять да и нет',()=>{
 const pool=['сосна','нос','оса'].map(label=>({phonemes:[...label]}));
 assert.deepEqual(oddSounds([...pool,{phonemes:null}],3),[]);
 assert.deepEqual(oddSounds([...pool,{phonemes:[...'кот']}],3),['с']);
 assert.equal(compatibleTask('sound-presence','matching'),false);
 assert.equal(compatibleTask('sound-presence','memory'),false);
 assert.equal(compatibleTask('sound-presence','maze'),true);
 assert.ok(operations['one-many'].includes('Пара'));
 for(const id of ['automation','differentiation','arithmetic']){
  const name='setup:'+id;
  assert.equal(section({id:name} as TaskPreset),section({id:name+(id==='arithmetic'?':add':':syllables')} as TaskPreset));
 }
});
test('В режиме одного места звука исключаются слова с несколькими позициями',()=>{
 const word={id:'pine',label:'сосна',phonemes:[...'сосна'],weight:100,variants:[],categories:[],type:1,opposition:[]} as unknown as Word;
 const o={task:'sound-analysis',game:'matching',sound:'с',level:'positions'} as const;
 assert.equal(generateExerciseWords([word],o).length,1);
 assert.equal(generateExerciseWords([word],{...o,singlePosition:true}).length,0);
});

import {contrastSide,contrastOptions} from '../src/settings/attributes.ts';
import {supported,parentTask} from '../src/settings/pedagogy.ts';
test('Фигуры по числу углов. Круг и пятиугольник не входят в четвёрки',()=>{
 const rows=generateExerciseWords([],{task:'figure-rule',game:'maze',geometry:'four'});
 assert.deepEqual(rows.filter(w=>w.exercise?.expected).map(w=>w.label).sort(),['квадрат','прямоугольник','ромб','трапеция'].sort());
 const corners=generateExerciseWords([],{task:'figure-rule',game:'maze',geometry:'angles'});
 assert.deepEqual(corners.filter(w=>!w.exercise?.expected).map(w=>w.label),['круг','овал']);
 assert.equal(parentTask('figure-rule',''),parentTask('figure-name',''));
});
test('Дифференциация требует противопоставления, судоку не проверяет арифметику',()=>{
 assert.equal(contrastSide(['с','ш'],'с-ш'),0);
 assert.equal(contrastSide(['к'],'с-ш'),0);
 assert.equal(contrastSide(['ш'],'с-ш'),-1);
 assert.ok(contrastOptions(['сом','осы','нос','шар'].map(w=>({phonemes:[...w]})),3).includes('с-ш'));
 assert.ok(!supported('sudoku',{learning:{mode:'math'}} as TaskPreset));
 for(const game of ['eye','domino'])assert.ok(supported(game,{learning:{mode:'any'},perception:'outline'} as TaskPreset));
});

import {partitionDifferentiation} from '../src/task-material-policy.ts';
import {initialLearning,learningPool,singleTarget,type Learning} from '../src/learning.ts';
import {defaultFilters} from '../src/model.ts';
import {soundAction} from '../src/settings/pedagogy.ts';
test('При назывании можно сочетать цели, при отборе только одна цель на весь ответ',()=>{
 const sounds=['с','ш','з'];
 const l:Learning={...initialLearning,mode:'differentiation',sounds,contentKinds:['words']};
 const words=['сосна','сушка','шар','зажим','шезлонг','кот'].map(label=>({
  id:label,label,variants:[],weight:100,position:'',type:1,opposition:[],images:0,topic:null,subcategory:null,phonemes:[...label],
  sounds:Object.fromEntries(sounds.filter(s=>label.includes(s)).map(s=>[s,[{position:'начало',before:null,after:null}]]))
 })) as Word[];
 const named=learningPool(words,defaultFilters,l);
 assert.ok(named.some(w=>w.label==='сушка'));
 const split=partitionDifferentiation(words,l,'с');
 assert.deepEqual(split.yes.map(w=>w.label),['сосна']);
 assert.deepEqual(split.no.map(w=>w.label),['шар','зажим']);
 assert.equal(singleTarget({...words[5],syllableParts:[words[0],words[2]]},sounds),undefined);
 assert.equal(soundAction('maze',true),'Называние');
 assert.equal(soundAction('conveyor',false,'material'),'Отбор по условию');
});

import {isCatalogTask,presetPath} from '../src/settings/task-catalog.ts';
import {exerciseEngines,mazeMode} from '../src/settings/compatibility.ts';
import {oddOptions} from '../src/settings/oddRules.ts';
import {buildTaskPresets} from '../src/task-presets.ts';
import {objectiveId} from '../src/settings/pedagogy.ts';

test('Уровни и действия не образуют подзадач или отдельных путей в каталоге',()=>{
 const presets=buildTaskPresets([],'memory').filter(isCatalogTask);
 for(const id of ['automation','differentiation','reading','arithmetic']){
  const rows=presets.filter(p=>p.id.startsWith('setup:'+id));
  assert.equal(rows.length,1);
  assert.equal(objectiveId({...rows[0].learning,contentKinds:['syllables','words']},rows[0].id),rows[0].id);
  assert.ok(!presetPath(rows[0]).some(s=>['Слова','Слоги','Несколько действий'].includes(s)));
 }
 const math=presets.find(p=>p.id==='setup:arithmetic')!;
 for(const game of [...exerciseEngines,'eye','domino','odd','sudoku'])assert.equal(supported(game,math),exerciseEngines.some(g=>g===game),game);
});
test('В лабиринте режим задаёт способ проверки, смена задачи не оставляет несовместимый режим',()=>{
 const p={learning:{...initialLearning,mode:'exercise',exercise:{task:'sound-presence',game:'maze'}}} as TaskPreset;
 assert.equal(supported('maze',p,true),false);
 assert.equal(supported('maze',p,false),true);
 assert.equal(mazeMode(p.learning,'arrows'),'rule');
 assert.equal(mazeMode({...p.learning,exercise:{task:'figure-rule',game:'maze'}},'arrows'),'arrows');
});
test('В лишнем неизвестные сведения не могут служить отрицательным ответом',()=>{
 const words=['сок','сом','сыр','дом',''].map(label=>({label,phonemes:[...label]}));
 const rule=oddOptions(words,3).find(r=>r.id==='@first-sound:с')!;
 assert.deepEqual(words.map(rule.side),[1,1,1,-1,0]);
 assert.ok(!oddOptions(words.slice(0,3),3).length);
 assert.ok(!oddOptions(words,4).some(r=>r.id===rule.id));
});
test('В смешанном чтении по теме сохраняются буквы и слоги, а слова берутся только из темы',()=>{
 const words=['кот','дом'].map(label=>({id:label,label,variants:[],weight:100,position:'',type:1,opposition:[],images:0,topic:null,subcategory:null,phonemes:[...label],categories:[label]})) as Word[];
 const l:Learning={...initialLearning,mode:'reading',categoryPaths:['кот'],contentKinds:['syllables','letters','words'],reading:{available:[...'котдма']}};
 const pool=learningPool(words,defaultFilters,l);
 assert.ok(pool.some(w=>basicReadingKind(w)==='letters'));
 assert.ok(pool.some(w=>basicReadingKind(w)==='syllables'));
 assert.deepEqual(pool.filter(w=>!basicReadingKind(w)).map(w=>w.label),['кот']);
});

import {mathMaterial} from '../src/math-material.ts';
test('Для каждого из 15 непустых наборов операций в пределах 20 генератор выдаёт только отмеченные действия',()=>{
 const keys=['add','subtract','multiply','divide'],signs=['+','−','×','÷'];
 for(let mask=1;mask<16;mask++){
  const enabled=(_:string,i:number)=>Boolean(mask&(1<<i));
  const options=Object.fromEntries(keys.map((k,i)=>[k,enabled(k,i)]));
  const examples=mathMaterial({...options,target:20},6);
  assert.deepEqual(new Set(examples.map(w=>w.label.split(' ')[1])),new Set(signs.filter(enabled)));
  assert.equal(new Set(examples.map(w=>w.answer)).size,examples.length);
 }
});

import {validExercisePool} from '../src/exercise-generator.ts';
test('Для сортировки по количеству нужны разные изображения в каждой группе',()=>{
 const words=['мяч','кот','дом'].map(label=>({id:label,label,variants:[{id:label,src:label,depictedCount:1}],weight:100,position:'',type:1,opposition:[],images:1,topic:null,subcategory:null})) as Word[];
 const o={task:'number-quantity',game:'sorting',limit:3} as const;
 const pool=generateExerciseWords(words,o);
 assert.ok(validExercisePool(pool,'sorting'));
 for(const target of ['1','2','3']){
  const rows=generateExerciseWords(words,{...o,target});
  assert.equal(new Set(rows.map(r=>r.id)).size,3);
  assert.ok(rows.every(r=>r.exercise?.prompt.kind==='quantity'&&r.exercise.prompt.srcs?.length===Number(target)));
 }
 assert.ok(!validExercisePool(generateExerciseWords([words[0],words[0]],o),'sorting'));
});
test('Отбор признака привязан к варианту изображения, пропуски и противоречия исключаются',()=>{
 const variants=[['круглый'],['квадратный'],[],['круглый','квадратный']].map((labels,i)=>({src:'v'+i,id:String(i),depictedFacts:labels.map(label=>({id:label,label,facet:'shape',kind:'attribute',polarity:'present'}))}));
 const word={id:'окно',label:'окно',variants,weight:100,position:'',type:1,opposition:[],images:4,topic:null,subcategory:null} as Word;
 for(const game of ['maze','conveyor'] as const){
  const pool=generateExerciseWords([word],{game,task:'property-object',target:'С углами'});
  assert.deepEqual(pool.map(r=>[r.variants?.[0].src,r.exercise?.expected]),[['v0',false],['v1',true]]);
 }
});
