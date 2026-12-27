import test from 'node:test';
import assert from 'node:assert/strict';
import {generateExerciseWords,availableExerciseTasks,countedPhrase,displayText} from '../src/exercise-generator.ts';
import {compatibleTask,exerciseTasks} from '../src/task-registry.ts';
import {matchesReading} from '../src/reading.ts';
import {defaultFilters} from '../src/model.ts';
import {initialLearning,learningPool,balancedPick} from '../src/learning.ts';
import {pairCamera} from '../src/memory-camera.ts';
import {quantityLayout} from '../src/quantity-layout.ts';
import {makeSorting} from '../src/sorting.ts';
import {starsForScore} from '../src/result-score.ts';
import {resolveExerciseFace} from '../src/settings/format-registry.ts';
import {soundSchemeCells,syllableSchemeStress} from '../src/schema-presentation.ts';
import type {Word} from '../src/material-types.ts';
const word=(label:string,phonemes:string[]=[]):Word=>({id:label,label,phonemes,topic:null,subcategory:null,position:'',type:null,opposition:[],weight:70,images:0});
test('reading filters are independent and do not reject iotated vowels or regular softness',()=>{
 const base={...initialLearning,mode:'reading' as const,reading:{available:[...'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'],required:[],min:2,max:30,excludeClusters:false}};
 const reduction={...base,reading:{...base.reading,withoutVowelReduction:true}},changes={...base,materialDifficulty:2 as const,reading:{...base.reading,withoutConsonantChanges:true}};
 for(const w of [word('яма',["й'",'а','м','а']),word('ёлка',["й'",'о','л','к','а']),word('мяч',["м'",'а',"ч'"])]){assert(matchesReading(w,reduction));assert(matchesReading(w,changes));}
 const water=word('вода',['в','а','д','а']);assert(!matchesReading(water,reduction));assert(matchesReading(water,changes));
 const hedgehog=word('ёж',["й'",'о','ш']);assert(matchesReading(hedgehog,reduction));assert(!matchesReading(hedgehog,changes));
 assert(!matchesReading(word('солнце',['с','о','н','ц','э']),changes));
 assert(matchesReading(hedgehog,{...changes,materialDifficulty:3}),'The special consonant-change filter is active only at the two simplest levels');
});
test('task compatibility follows approved mechanics and unfinished tasks remain hidden',()=>{
 assert.equal(new Set(exerciseTasks.map(t=>t.id)).size,exerciseTasks.length);
 for(const id of ['sound-analysis','sound-count','syllable-count','syllable-schema','gender','composition'])assert(!compatibleTask(id,'memory'));
 for(const id of ['one-many','diminutive'])for(const game of ['sorting','conveyor'] as const)assert(!compatibleTask(id,game));
 for(const id of ['neighbors','comparison','parity'])assert(!compatibleTask(id,'memory'));
 assert(!availableExerciseTasks([],'memory').some(t=>t.id==='translation'));
 assert(!availableExerciseTasks([],'sorting').some(t=>t.status==='disabled'));
});
test('phonetic analysis uses sound tokens, supports multiple positions and excludes only initial Е Ё Ю Я',()=>{
 const fox=word('сосна',['с','а','с','н','а']);
 const r=generateExerciseWords([fox],{task:'sound-analysis',game:'matching',level:'positions',sound:'с'});
 assert.equal(r.length,1);assert.deepEqual(r[0].exercise!.response,{kind:'sounds',tokens:fox.phonemes,level:'positions',positions:[0,1],targetSound:'с',stress:undefined});
 const samples=[word('яма',["й'",'а','м','а']),word('ива',['и',"в'",'а']),word('мяч',["м'",'а',"ч'"])];
 const sorted=generateExerciseWords(samples,{task:'vowel-consonant',game:'sorting'});
 assert(!sorted.some(w=>w.exercise?.sourceId==='яма'));assert(sorted.some(w=>w.exercise?.sourceId==='ива'));assert(sorted.some(w=>w.exercise?.sourceId==='мяч'));
 assert.equal(generateExerciseWords(samples,{task:'sound-count',game:'matching'})[0].answer,'4');
});
test('generated schemes keep their approved variant through the shared game face',()=>{
 const sample={...word('сосна',['с','а','с','н','а']),syllableCount:2,stressSyllable:2};
 for(const level of ['positions','sounds','school'] as const){
  const [row]=generateExerciseWords([sample],{task:'sound-analysis',game:'matching',level,sound:'с'});
  const face=resolveExerciseFace(row,true)!;
  assert.deepEqual(face.descriptor,{unit:'word',format:'sounds',variant:level});
  assert.equal(face.display.kind,'sounds');
  if(face.display.kind==='sounds'&&level!=='positions'){
   assert.deepEqual(soundSchemeCells(face.display),level==='school'?[['с','а'],['с'],['н','а']]:sample.phonemes.map(token=>[token]));
  }
 }
 for(const stressSyllable of [undefined,2,3]){
  const [row]=generateExerciseWords([{...sample,stressSyllable}],{task:'syllable-schema',game:'matching'});
  const face=resolveExerciseFace(row,true)!;
  const marked=stressSyllable===2;
  assert.deepEqual(face.descriptor,{unit:'word',format:'syllables',variant:marked?'stress':'count'});
  assert.equal(displayText(face.display),marked?'▬ ▬́':'▬ ▬');
 }
 assert.equal(syllableSchemeStress({kind:'syllables',count:2,stress:1}),1);
 assert.equal(syllableSchemeStress({kind:'syllables',count:2,variant:'count',stress:1}),undefined);
});
test('ordinary composition always knows the whole, neighbors hide only the middle, comparisons evaluate actual numbers',()=>{
 const rows=generateExerciseWords([],{task:'composition',game:'transformations',limit:7});assert(rows.length>0);
 for(const w of rows){const p=w.exercise!.prompt;assert.equal(p.kind,'composition');if(p.kind!=='composition')continue;assert.equal(p.whole,7);assert.equal(p.parts.filter(v=>v===null).length,1);assert.equal(p.parts.reduce((a,v)=>a+(v??Number(w.answer)),0),7);}
 assert(generateExerciseWords([],{task:'neighbors',game:'matching',limit:7}).some(w=>w.label==='5  ?  7'&&w.answer==='6'));
 const checks=generateExerciseWords([],{task:'comparison',game:'conveyor',limit:7});for(const w of checks){const p=w.exercise!.prompt;assert.equal(p.kind,'comparison');if(p.kind==='comparison')assert.equal(w.exercise?.expected,p.operator==='='?p.left===p.right:p.operator==='<'?p.left<p.right:p.left>p.right);}
});
test('part-whole pair sets avoid cross-correct matches and sorting preserves all valid memberships',()=>{
 const handle={...word('ручка чашки'),relations:[{type:'part_of',targetId:'cup',label:'чашка'}]},door={...word('ручка двери'),relations:[{type:'part_of',targetId:'door',label:'дверь'}]},shared={...word('крышка'),relations:[{type:'part_of',targetId:'cup',label:'чашка'},{type:'part_of',targetId:'pan',label:'кастрюля'}]};
 const pairs=generateExerciseWords([handle,door,shared],{task:'part-whole',game:'matching'});assert.equal(pairs.length,2);
 const a=generateExerciseWords([shared],{task:'part-whole',game:'sorting',target:'чашка'}),b=generateExerciseWords([shared],{task:'part-whole',game:'sorting',target:'кастрюля'});assert.equal(a.length,1);assert.equal(b.length,1);assert.equal(a[0].id,b[0].id);
});
test('speech counting uses exact forms, gender and one object, with counts one through five',()=>{
 const rose={...word('роза'),gender:'ж',countForms:{one:'роза',two:'розы',five:'роз'},variants:[{id:'r',src:'/r.webp',depictedCount:1}]};
 assert.equal(countedPhrase(rose,1),'одна роза');assert.equal(countedPhrase(rose,2),'две розы');assert.equal(countedPhrase(rose,5),'пять роз');
 const rows=generateExerciseWords([rose],{task:'speech-count',game:'transformations'});assert.equal(rows.length,5);assert.equal(generateExerciseWords([{...rose,variants:[{id:'group',src:'/group.webp'}]}],{task:'speech-count',game:'transformations'}).length,0);assert(rows.every(w=>w.exercise?.sourceId==='роза'));
 const unknown={...rose,countForms:undefined};assert.equal(generateExerciseWords([unknown],{task:'speech-count',game:'transformations'}).length,0);
});
test('quantity groups occupy the square and never overlap or crop objects',()=>{
 for(let count=1;count<=10;count++)for(let seed=0;seed<3;seed++){
  const boxes=quantityLayout(count,seed);assert.equal(boxes.length,count);
  for(const b of boxes){assert(b.x>=0&&b.y>=0&&b.width>0&&b.height>0);assert(b.x+b.width<=1.0001&&b.y+b.height<=1.0001);}
  for(let i=0;i<boxes.length;i++)for(let j=0;j<i;j++){const a=boxes[i],b=boxes[j];assert(Math.min(a.x+a.width,b.x+b.width)<=Math.max(a.x,b.x)+.0001||Math.min(a.y+a.height,b.y+b.height)<=Math.max(a.y,b.y)+.0001);}
  assert(Math.max(...boxes.map(b=>b.x+b.width))>.99);assert(Math.max(...boxes.map(b=>b.y+b.height))>.99);
 }
});
test('camera fits border pairs and uses measured geometry rather than a fixed maximum zoom',()=>{
 const field={width:1000,height:600};
 for(const boxes of [[{x:0,y:0,width:100,height:100},{x:900,y:500,width:100,height:100}],[{x:0,y:0,width:100,height:100},{x:110,y:0,width:100,height:100}],[{x:850,y:400,width:50,height:50},{x:900,y:450,width:50,height:50}]]){
  const c=pairCamera(field,boxes);for(const b of boxes){assert(c.x+c.scale*b.x>=0);assert(c.y+c.scale*b.y>=0);assert(c.x+c.scale*(b.x+b.width)<=field.width);assert(c.y+c.scale*(b.y+b.height)<=field.height);}
 }
 assert(pairCamera(field,[{x:450,y:250,width:30,height:30},{x:490,y:250,width:30,height:30}]).scale>1.28);
 const boxes=[{x:100,y:120,width:80,height:80},{x:190,y:140,width:80,height:80}],c=pairCamera(field,boxes);
 const centre={x:185,y:170};assert(Math.abs(c.x+c.scale*centre.x-centre.x)<1e-8);assert(Math.abs(c.y+c.scale*centre.y-centre.y)<1e-8);
});
test('reward thresholds use exact fractions and never round across a boundary',()=>{
 assert.equal(starsForScore(1,7),0);assert.equal(starsForScore(1,24),0);assert.equal(starsForScore(0,7),0);assert.equal(starsForScore(795,1000),2);assert.equal(starsForScore(80,100),3);assert.equal(starsForScore(60,100),2);assert.equal(starsForScore(30,100),1);
});
import {createRequire} from 'node:module';
const {generationData}=createRequire(import.meta.url)('../scripts/library-generation-data.cjs');
test('automatic forms remain usable while a disputed form only disables its dependent tasks',()=>{
 const entry={lemma:'кот',morphology:{data:{automatic_proposal:{lemma:'кот',grammemes:'NOUN anim masc',forms:{nomn_sing:'кот',nomn_plur:'коты',gent_sing:'кота',gent_plur:'котов'}},form_reviews:{nomn_plur:{status:'disputed'}}}}};
 const a=generationData(entry);assert.equal(a.disputed,false);assert.equal(a.forms.nomn_sing,'кот');assert.equal(a.forms.nomn_plur,undefined);assert.deepEqual(a.countForms,{one:'кот',two:'кота',five:'котов'});
 entry.morphology.data.form_reviews.gent_plur={status:'rejected'};assert.equal(generationData(entry).countForms,undefined);
 assert.equal(generationData({...entry,editorial:{status:'disputed'}}).disputed,true);
});
test('translation articles use explicit language data and leave uncountable words bare',()=>{
 const w={...word('молоко'),translations:{en:{text:'milk',countable:false},fr:{text:'lait',countable:false}}};
 assert.equal(generateExerciseWords([w],{task:'translation',game:'transformations',language:'en',article:true})[0].answer,'milk');
 const cat={...word('кот'),translations:{en:{text:'cat',article:'a',countable:true},fr:{text:'chat',article:'un',countable:true}}};
 assert.equal(generateExerciseWords([cat],{task:'translation',game:'transformations',language:'fr',article:true})[0].answer,'un chat');
 assert.equal(generateExerciseWords([{...cat,translations:{en:{text:'cat',countable:true}}}],{task:'translation',game:'transformations',article:true}).length,0);
});
test('reverse semantic sorting identifies the pictured prompt and accepts every valid target',()=>{
 const glass={...word('стекло'),relations:[{type:'typically_has_property',targetId:'clear',label:'прозрачный'},{type:'typically_has_property',targetId:'hard',label:'твёрдый'}]},water={...word('вода'),relations:[{type:'typically_has_property',targetId:'clear',label:'прозрачный'},{type:'typically_has_property',targetId:'wet',label:'мокрый'}]};
 const a=generateExerciseWords([glass,water],{task:'property-object',game:'sorting',target:'стекло'}),b=generateExerciseWords([glass,water],{task:'property-object',game:'sorting',target:'вода'});
 assert.equal(new Set(a.map(w=>w.id)).size,2);assert.equal(a.find(w=>w.label==='прозрачный')!.id,b.find(w=>w.label==='прозрачный')!.id);assert.equal(a.find(w=>w.label==='прозрачный')!.exercise!.sourceId,'clear');const items=makeSorting([a,b],[2,1],()=>.5);assert.equal(items.length,3);assert.deepEqual(items.find(i=>i.word.label==='прозрачный')!.accepted,[0,1]);
});
test('saved approved source IDs constrain exercise generation without blocking unrelated words',()=>{
 const a={...word('кот',['к','о','т']),gender:'м'},b={...word('роза',['р','о','з','а']),gender:'ж'};
 const rows=learningPool([a,b],defaultFilters,{...initialLearning,mode:'exercise',exercise:{task:'gender',game:'transformations'},selectionMode:'approved',approvedWordIds:['роза']});assert.deepEqual(rows.map(w=>w.exercise?.sourceId),['роза']);
});
test('composition covers every missing part and bounded tasks keep every shown number in range',()=>{
 const rows=generateExerciseWords([],{task:'composition',game:'matching',limit:7});assert.deepEqual(rows.map(w=>Number(w.answer)).sort((a,b)=>a-b),[1,2,3,4,5,6]);
 for(const row of generateExerciseWords([],{task:'comparison',game:'transformations',limit:5})){const d=row.exercise!.prompt;assert.equal(d.kind,'comparison');if(d.kind==='comparison')assert(d.left<=5&&d.right<=5);}
 for(const row of generateExerciseWords([],{task:'neighbors',game:'transformations',limit:5}))assert([...row.label.matchAll(/\d+/g)].every(m=>Number(m[0])<=5));
 const plain={...initialLearning,mode:'reading' as const,materialDifficulty:2 as const,reading:{available:[...'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'],required:[],min:2,max:30,excludeClusters:false,withoutConsonantChanges:true}};assert.equal(matchesReading(word('мягкий',["м'",'а','х',"к'",'и',"й'"]),plain),false);
});
test('numeric exercise ranges constrain every generated and displayed number',()=>{
 const composition=generateExerciseWords([],{task:'composition',game:'matching',from:5,limit:7});
 assert.deepEqual(new Set(composition.map(row=>row.exercise?.prompt.kind==='composition'&&row.exercise.prompt.whole)),new Set([5,6,7]));
 const neighbors=generateExerciseWords([],{task:'neighbors',game:'transformations',from:5,limit:9});
 assert(neighbors.length);assert(neighbors.every(row=>[...row.label.matchAll(/\d+/g)].every(match=>Number(match[0])>=5&&Number(match[0])<=9)));
 const comparisons=generateExerciseWords([],{task:'comparison',game:'transformations',from:5,limit:9});
 assert(comparisons.length);assert(comparisons.every(row=>{const prompt=row.exercise?.prompt;return prompt?.kind==='comparison'&&prompt.left>=5&&prompt.right>=5&&prompt.left<=9&&prompt.right<=9}));
 assert.deepEqual(generateExerciseWords([],{task:'parity',game:'sorting',from:5,limit:9}).map(row=>Number(row.label)).sort((a,b)=>a-b),[5,6,7,8,9]);
});

// At the lower bound the left neighbour does not exist. Repeating n there
// creates duplicate IDs and causes balancedPick to reject the whole deck.
test('conveyor comparison has unique cards and supports actual balanced selection',()=>{
 for(const from of [1,5,7]){
  const learning={...initialLearning,mode:'exercise' as const,exercise:{task:'comparison',game:'conveyor' as const,from,limit:7,limitManual:true}};
  const rows=learningPool([],defaultFilters,learning);
  assert(rows.some(w=>w.exercise?.expected===true));
  assert(rows.some(w=>w.exercise?.expected===false));
  assert.equal(new Set(rows.map(w=>w.id)).size,rows.length);
  for(const expected of [true,false]){
   const pool=rows.filter(w=>w.exercise?.expected===expected);
   assert.equal(balancedPick(pool,Math.min(4,pool.length),learning).length,Math.min(4,pool.length));
  }
 }
});
