import test from 'node:test';
import assert from 'node:assert/strict';
import {formats,formatMaterial,formatOptions} from '../src/settings/format-registry.ts';
import {compatibleFormats,exercisePresentations,materialFormatOptions,taskFormatOptions} from '../src/settings/format-compatibility.ts';
import {exerciseViews} from '../src/settings/exerciseViews.ts';
import {generateExerciseWords,exercisePresetOptions} from '../src/exercise-generator.ts';
import {initialLearning,learningPool,type Learning} from '../src/learning.ts';
import {defaultFilters} from '../src/model.ts';
import {hasMaterial} from '../src/material-policy.ts';
import type {Word} from '../src/material-types.ts';

const word=(label:string,category:string,image:boolean,phonemes:string[]):Word=>({
 id:label,label,topic:null,subcategory:null,position:'',type:null,opposition:[],weight:70,images:image?1:0,categories:[category],phonemes,
 variants:image?[{id:label,src:label+'.webp'}]:[]
});
const words=[
 word('кот','Животные',true,['к','о','т']),
 word('собака','Животные',true,['с','а','б','а','к','а']),
 word('дом','Предметы',false,['д','о','м']),
 word('стол','Предметы',false,['с','т','о','л'])
];
test('the shared selector keeps all formats visible and distinguishes implementation and material availability',()=>{
 const options=materialFormatOptions(words,['image','word','outline','silhouette'],3);
 assert.deepEqual(options.map(o=>o.id),Object.keys(formats));
 assert.equal(options.find(o=>o.id==='word')?.reason,undefined);
 assert.match(options.find(o=>o.id==='outline')?.reason||'',/Недостаточно/);
 assert.match(options.find(o=>o.id==='noise')?.reason||'',/Не поддерживается/);
 assert.match(options.find(o=>o.id==='sounds')?.reason||'',/Не поддерживается/);
 assert.deepEqual(formatMaterial(words,'image'),words.filter(w=>hasMaterial(w,true)));
 assert.deepEqual(formatMaterial(words,'silhouette').map(w=>w.id),['кот','собака']);
 // Unavailable formats must not invoke even expensive data predicates.
 const asked:string[]=[];formatOptions(['word'],id=>{asked.push(id);return true});
 assert.deepEqual(asked,['word']);
});
test('exercise choices are recomputed from actual generated material after a topic change',()=>{
 const learning:Learning={...initialLearning,mode:'exercise',exercise:{task:'sound-count',game:'matching',presentation:'word'}};
 const illustrated={...learning,categoryPaths:['Животные']};
 const textual={...learning,categoryPaths:['Предметы']};
 const availability=(l:Learning)=>taskFormatOptions(words,defaultFilters,l).find(o=>o.id==='image');
 assert.equal(availability(illustrated)?.reason,undefined);
 assert.match(availability(textual)?.reason||'',/Недостаточно/);
 let next=illustrated as Learning;
 const views=exerciseViews(words,defaultFilters,illustrated,v=>{next=v})!;
 views.find(v=>v.id==='image')!.choose();
 assert.equal(next.exercise?.presentation,'image');
 const rows=learningPool(words,defaultFilters,next);
 assert.equal(rows.length,2);
 assert(rows.every(w=>w.exercise?.prompt.kind==='image'&&w.exercise.response.kind==='text'));
 const disabled=exerciseViews(words,defaultFilters,textual,v=>{next=v})!;
 disabled.find(v=>v.id==='image')!.choose();
 assert.equal(next.categoryPaths?.[0],'Животные');
});
test('restored and catalog configurations respect mandatory picture presentations',()=>{
 const options={task:'same-first',game:'memory'} as const;
 assert.deepEqual(exercisePresentations(options),['image']);
 const pairs=[word('мак','Растения',true,['м','а','к']),word('мох','Растения',true,['м','о','х'])];
 const rows=generateExerciseWords(pairs,{...options,presentation:'word'});
 assert.equal(rows.length,1);
 assert.equal(rows[0].exercise?.prompt.kind,'image');
 assert.equal(rows[0].exercise?.response.kind,'image');
 const translated=words.slice(0,2).map(w=>({...w,translations:{en:{text:w.id+'-en'}}}));
 assert.equal(exercisePresetOptions(translated,'translation','matching')?.presentation,'image');
});
test('a sorting presentation preserves the explicit group target',()=>{
 const learning:Learning={...initialLearning,mode:'exercise',exercise:{task:'sound-count',game:'sorting',presentation:'word',target:'3'}};
 let next=learning;
 exerciseViews(words,defaultFilters,learning,v=>{next=v})!.find(v=>v.id==='image')!.choose();
 assert.equal(next.exercise?.presentation,'image');
 assert.equal(next.exercise?.target,'3');
 assert.deepEqual(learningPool(words,defaultFilters,next).map(w=>w.exercise?.sourceId),['кот']);
});

import {compatibleReadingDisplay,compatibleMemoryMode} from '../src/reading.ts';
test('reading requires a textual face in restored pair configurations',()=>{
 const l:Learning={...initialLearning,mode:'reading'};
 assert.equal(compatibleReadingDisplay('image-image',l),'word-word');
 assert.equal(compatibleReadingDisplay('word-image',l),'word-image');
 assert.equal(compatibleMemoryMode('image-silhouette',l),'word-word');
 assert.equal(compatibleReadingDisplay('image-image',initialLearning),'image-image');
});

test('shared task format compatibility depends on the other faces',()=>{
 const l:Learning={...initialLearning,mode:'reading'};
 const supported=['image','word','outline','silhouette'] as const;
 assert.deepEqual(compatibleFormats(l,supported),['word']);
 assert.deepEqual(compatibleFormats(l,supported,['word']),[...supported]);
 assert.deepEqual(compatibleFormats(l,supported,['image']),['word']);
 assert.match(taskFormatOptions(words,defaultFilters,l,supported).find(o=>o.id==='image')?.reason||'',/текстовый материал/);
 assert.equal(taskFormatOptions(words,defaultFilters,l,supported,1,['word']).find(o=>o.id==='image')?.reason,undefined);
});

import {numericPairFormats,numericPairOptions,resolveNumericPairFormat} from '../src/settings/format-registry.ts';
test('numeric domino uses registered composite faces and restores only supported modes',()=>{
 assert.deepEqual(numericPairFormats.mixed,['number','quantity']);
 assert.deepEqual(numericPairFormats.dots,['quantity','quantity']);
 assert.deepEqual(numericPairOptions().map(o=>o.id),['dots','mixed']);
 assert.equal(resolveNumericPairFormat('images'),'dots');
 assert.equal(resolveNumericPairFormat('mixed'),'mixed');
});

import {compatibleFormatOptions,faceFormatOptions} from '../src/settings/format-compatibility.ts';
import {basicFaceFormats} from '../src/settings/format-registry.ts';
test('shared single-face policy intersects group requirements, including nested reading',()=>{
 const reading:Learning={...initialLearning,mode:'reading',contentKinds:['words']};
 const nested:Learning={...initialLearning,mode:'lexical',additional:[{learning:reading,filters:defaultFilters}]};
 const examined:string[]=[];
 const result=compatibleFormatOptions([initialLearning,nested],basicFaceFormats,id=>{examined.push(id);return true});
 assert.deepEqual(result.map(o=>o.id),Object.keys(formats));
 assert.deepEqual(examined,['word'],'never test material for a pedagogically forbidden face');
 assert.match(result.find(o=>o.id==='image')!.reason!,/текстовый материал/);
 assert.equal(result.find(o=>o.id==='word')!.reason,undefined);
 for(const row of result.filter(o=>o.id!=='word'))assert(row.reason);
});
test('a single-face material change recalculates both available and unavailable formats',()=>{
 const all=faceFormatOptions(words,initialLearning,basicFaceFormats,[],2);
 const narrowed=faceFormatOptions(words.slice(2),initialLearning,basicFaceFormats,[],2);
 assert.equal(all.find(o=>o.id==='image')!.reason,undefined);
 assert.match(narrowed.find(o=>o.id==='image')!.reason!,/Недостаточно/);
 assert.equal(narrowed.find(o=>o.id==='word')!.reason,undefined);
});

import {displayFormat,exerciseFaceFormat,fixedFormatOptions,resolveExerciseFace} from '../src/settings/format-registry.ts';
test('fixed mathematical and geometric faces use the same nine choices, based on actual generated displays',()=>{
 const pictured=words.filter(w=>w.variants?.length).map(w=>({...w,variants:w.variants!.map(v=>({...v,depictedCount:1}))}));
 for(const reverse of [false,true]){
  const rows=generateExerciseWords(pictured,{task:'number-quantity',game:'matching',reverse,limit:3});
  assert(rows.length>0);
  for(const w of rows){
   assert.equal(exerciseFaceFormat(w),reverse?'number':'quantity');
   assert.equal(exerciseFaceFormat(w,true),reverse?'quantity':'number');
   const options=fixedFormatOptions(exerciseFaceFormat(w)!);
   assert.deepEqual(options.map(o=>o.id),Object.keys(formats));
   assert.deepEqual(options.filter(o=>!o.reason).map(o=>o.id),[exerciseFaceFormat(w)]);
  }
 }
 assert.equal(displayFormat({kind:'comparison',left:2,right:3,seed:1}),'number');
 assert.equal(displayFormat({kind:'comparison',left:2,right:3,srcs:['/image.webp'],seed:1}),'quantity');
 assert.equal(displayFormat({kind:'shape',shape:'circle'}),'image');
 assert.equal(displayFormat({kind:'syllables',count:3}),'syllables');
 assert.equal(displayFormat({kind:'text',text:'нечётные'}),'word');
 assert.equal(displayFormat({kind:'text',text:'3 + 2'}),'number');
 assert(fixedFormatOptions('number',false).every(o=>o.reason));
});

test('generated riddle keeps its unit and the face resolver follows the active side',()=>{
 const source=[{...words[0],riddles:[{id:'one',text:'Кто мурлычет в доме?',answer:'кот'}]}];
 const [row]=generateExerciseWords(source,{task:'riddles',game:'matching',presentation:'word'});
 assert(row?.exercise);
 const prompt=resolveExerciseFace(row);
 assert.deepEqual(prompt?.descriptor,{unit:'riddle',format:'word',variant:'plain'});
 assert.equal(prompt?.display,row.exercise.prompt);

 const answer=resolveExerciseFace(row,true);
 assert.deepEqual(answer?.descriptor,{unit:'word',format:'word',variant:'plain'});
 assert.deepEqual(resolveExerciseFace({...row,exercise:{...row.exercise,side:'response'}}),answer);
 assert.equal(displayFormat({kind:'text',text:'2 + 2 = ?',unit:'riddle'}),'word');
});

test('riddle pairs cannot offer two pictures with the same solution',()=>{
 const [cat,dog]=words;
 const source=[{...cat,variants:[{id:'one',src:'cat-one.webp'},{id:'two',src:'cat-two.webp'}],riddles:[
  {id:'one',text:'Кто мурлычет?',answer:'кот',variantId:'one'},
  {id:'two',text:'Кто ловит мышей?',answer:'КОТ',variantId:'two'}
 ]},{...dog,riddles:[{id:'one',text:'Кто лает?',answer:'собака'}]}];
 const options={task:'riddles',game:'matching',presentation:'image'} as const;
 for(const seed of [0,1]){
  const rows=generateExerciseWords(source,{...options,seed});
  assert.deepEqual(rows.map(row=>row.answer?.toLocaleLowerCase('ru')),['кот','собака']);
  assert.deepEqual(rows[0].exercise?.response,{kind:'image',src:seed?'cat-two.webp':'cat-one.webp',label:seed?'КОТ':'кот'});
 }
});

import {lexicalFormats} from '../src/settings/format-registry.ts';
import {supportsPerception} from '../src/derived-formats.ts';
test('noise uses the image pool, and is restricted by actual renderer support and reading',()=>{
 assert.equal(faceFormatOptions(words,initialLearning,lexicalFormats,['image'],2).find(o=>o.id==='noise')?.reason,undefined);
 assert.match(faceFormatOptions(words.slice(2),initialLearning,lexicalFormats,['image'],2).find(o=>o.id==='noise')?.reason||'',/Недостаточно/);
 assert.match(faceFormatOptions(words,{...initialLearning,mode:'reading'},lexicalFormats,['image'],2).find(o=>o.id==='noise')?.reason||'',/текстовый материал/);
 for(const game of ['sudoku','eye','domino','odd','conveyor','maze','sorting','transformations'])assert(!supportsPerception(game,'noise'));
 for(const game of ['memory','matching'])assert(supportsPerception(game,'noise'));
});

import {MAX_QUANTITY_ITEMS,quantityLayout} from '../src/quantity-layout.ts';
import {exerciseVariableFaces,exerciseChoiceFormats} from '../src/task-registry.ts';
test('comparison chooses number or quantity through the same format registry and never truncates a counting task',()=>{
 const source=words.map(w=>({...w,variants:w.variants?.map(v=>({...v,depictedCount:1}))}));
 for(const game of ['conveyor','maze','transformations','sorting'] as const){
  const l:Learning={...initialLearning,mode:'exercise',exercise:{task:'comparison',game,limit:10,limitManual:true,...game==='sorting'?{target:'='}:{}}};
  assert.deepEqual(exerciseChoiceFormats(l.exercise!),['number','quantity']);
  let next=l;
  const views=()=>exerciseViews(source,defaultFilters,next,v=>{next=v},2)!;
  assert.equal(views().length,9);
  assert(views().find(o=>o.id==='number')?.selected);
  assert.equal(views().find(o=>o.id==='quantity')?.reason,undefined);
  views().find(o=>o.id==='quantity')!.choose();
  assert.equal(next.exercise?.quantityPictures,true);
  const rows=learningPool(source,defaultFilters,next);
  assert(rows.length>=2);
  for(const w of rows){
   const p=w.exercise!.prompt;
   assert.equal(p.kind,'comparison');
   if(p.kind==='comparison'){
    assert(p.srcs?.length);
    assert.equal(quantityLayout(p.left,p.seed).length,p.left);
    assert.equal(quantityLayout(p.right,p.seed).length,p.right);
    if(game==='conveyor'||game==='maze')assert.equal(w.exercise!.expected,p.operator==='='?p.left===p.right:p.operator==='<'?p.left<p.right:p.left>p.right);
   }
  }
  assert.equal(views().find(o=>o.id==='quantity')?.selected,true);
  views().find(o=>o.id==='number')!.choose();
  assert.equal(next.exercise?.quantityPictures,false);
  assert(learningPool([],defaultFilters,next).every(w=>w.exercise?.prompt.kind==='comparison'&&!w.exercise.prompt.srcs));
  const noPictures=exerciseViews([],defaultFilters,l,()=>assert.fail('no picture choice'))!;
  assert.match(noPictures.find(o=>o.id==='quantity')!.reason!,/Недостаточно/);
  const excessive={...l,exercise:{...l.exercise!,limit:MAX_QUANTITY_ITEMS+1}};
  assert.match(exerciseViews(source,defaultFilters,excessive,()=>{})!.find(o=>o.id==='quantity')!.reason!,/Уменьшите диапазон/);
  assert.equal(learningPool(source,defaultFilters,{...excessive,exercise:{...excessive.exercise!,quantityPictures:true}}).length,0);
 }
 const rows=generateExerciseWords(source,{task:'comparison',game:'conveyor',quantityPictures:true,limit:MAX_QUANTITY_ITEMS});
 assert(rows.some(w=>w.exercise?.prompt.kind==='comparison'&&w.exercise.prompt.left===MAX_QUANTITY_ITEMS));
 assert.equal(quantityLayout(MAX_QUANTITY_ITEMS).length,MAX_QUANTITY_ITEMS);
});
test('fixed exercise answers show their actual registered format rather than the prompt presentation',()=>{
 const l:Learning={...initialLearning,mode:'exercise',exercise:{task:'sound-analysis',game:'matching',level:'sounds',presentation:'word'}};
 const row=learningPool(words,defaultFilters,l)[0];
 assert(row?.exercise);
 const prompt=exerciseViews(words,defaultFilters,l,()=>{},2,'prompt',row)!;
 assert(prompt.find(o=>o.id==='word')?.selected);
 const response={...row,exercise:{...row.exercise!,side:'response' as const}};
 const fixed=exerciseViews(words,defaultFilters,l,()=>assert.fail('fixed answer changed'),2,'prompt',response)!;
 assert.equal(fixed.length,9);
 assert(fixed.find(o=>o.id==='sounds')?.selected);
 assert(fixed.find(o=>o.id==='word')?.reason);
 assert(fixed.find(o=>o.id==='image')?.reason);
 for(const o of fixed)o.choose();
 const empty=exerciseViews([],defaultFilters,l,()=>assert.fail('empty answer changed'),2,'response')!;
 assert.equal(empty.length,9);
 assert(empty.every(o=>o.reason&&!o.selected));
});
test('a changeable response is not confused with its fixed prompt, including reversed relationships',()=>{
 const l:Learning={...initialLearning,mode:'exercise',exercise:{task:'stressed-vowel',game:'matching',presentation:'word'}};
 const source=words.slice(0,2).map((w,i)=>({...w,stressedVowel:i?'а':'о'}));
 assert.deepEqual(exerciseVariableFaces(l.exercise!),['response']);
 const row=learningPool(source,defaultFilters,l)[0];
 const fixed=exerciseViews(source,defaultFilters,l,()=>assert.fail('fixed vowel changed'),2,'prompt',row)!;
 assert(fixed.find(o=>o.id==='word')?.selected);
 assert(fixed.find(o=>o.id==='image')?.reason);
 let next=l;
 const options=exerciseViews(source,defaultFilters,l,v=>{next=v},2,'response',row)!;
 assert.equal(options.find(o=>o.id==='image')?.reason,undefined);
 options.find(o=>o.id==='image')!.choose();
 assert.equal(next.exercise?.presentation,'image');
 assert(learningPool(source,defaultFilters,next).every(w=>w.exercise?.prompt.kind==='text'&&w.exercise.response.kind==='image'));
 assert.deepEqual(exerciseVariableFaces({task:'part-whole',game:'matching',reverse:true}),['response']);
 assert.deepEqual(exerciseVariableFaces({task:'part-whole',game:'matching',reverse:false}),['prompt']);
 assert.deepEqual(exerciseVariableFaces({task:'translation',game:'matching',reverse:true}),[]);
});
test('source exclusions recalculate a quantity alternative instead of excluding only generated numbers',()=>{
 const source=words.map(w=>({...w,variants:w.variants?.map(v=>({...v,depictedCount:1}))}));
 const l:Learning={...initialLearning,mode:'exercise',exercise:{task:'comparison',game:'conveyor',limit:5,quantityPictures:true}};
 const exclusion={learning:{...initialLearning,mode:'lexical' as const,categoryPaths:['Животные']},filters:defaultFilters};
 assert(learningPool(source,defaultFilters,l).length>0);
 const filtered={...l,exclusions:[exclusion]};
 assert.equal(learningPool(source,defaultFilters,filtered).length,0);
 const choices=exerciseViews(source,defaultFilters,filtered,()=>{})!;
 assert.match(choices.find(o=>o.id==='quantity')!.reason!,/Недостаточно/);
 assert.equal(choices.find(o=>o.id==='number')!.reason,undefined);
 const onlyCat={...l,exclusions:[{learning:{...initialLearning,mode:'search' as const,searchTarget:'sound' as const,sounds:['с']},filters:defaultFilters}]};
 const rows=learningPool(source.map(w=>({...w,sounds:w.phonemes?.includes('с')?{с:[{position:'начало',before:null,after:null}]}:{}})),defaultFilters,onlyCat);
 assert(rows.length>0);
 assert(rows.every(w=>w.exercise?.prompt.kind==='comparison'&&w.exercise.prompt.srcs?.every(src=>src==='кот.webp')));
});

import {displayDescriptor,displayUnit,displayVariant,materialUnits,representationVariants} from '../src/settings/format-registry.ts';
test('numeric format availability uses prepared units within actual renderer capabilities',()=>{
 const math:Learning={...initialLearning,mode:'math',math:{...initialLearning.math!,target:4}};
 const lexicalNumber={...word('ноль','',false,[]),numericValue:0};
 const expression={...word('2 + 2','',false,[]),textMaterial:{text:'2 + 2',unit:'expression' as const}};
 const numeral={...word('0','',false,[]),textMaterial:{text:'0',unit:'number' as const}};
 const textOnly={...word('42','',false,[]),textMaterial:{text:'42',unit:'riddle' as const}};
 const empty={...word('пусто','',false,[]),textMaterial:{text:' ',unit:'number' as const}};
 const option=(options:ReturnType<typeof materialFormatOptions>,id:string)=>options.find(o=>o.id===id);
 assert.equal(option(materialFormatOptions([lexicalNumber,expression,numeral,textOnly,empty],['number'],3),'number')?.reason,undefined);
 assert.equal(option(materialFormatOptions([textOnly,empty],['number']),'number')?.reason,'Недостаточно материала');
 assert.equal(option(taskFormatOptions([],defaultFilters,math,['number','image'],3),'number')?.reason,undefined);
 assert.equal(option(taskFormatOptions([],defaultFilters,math,['number','image'],3),'image')?.reason,'Не поддерживается выбранной задачей');
 assert.equal(option(taskFormatOptions([],defaultFilters,math,['image'],1),'number')?.reason,'Не поддерживается выбранной задачей');
});
test('material descriptors keep unit, face and rendering variant independent',()=>{
 assert.equal(materialUnits.riddle,'Загадка');
 assert.deepEqual(representationVariants.sound,['positions','sounds','school']);
 assert.deepEqual(displayDescriptor({kind:'text',text:'7'}),{unit:'number',format:'number',variant:'numeral'});
 assert.deepEqual(displayDescriptor({kind:'text',text:'3 + 4'}),{unit:'expression',format:'number',variant:'expression'});
 assert.deepEqual(displayDescriptor({kind:'text',text:'Зимой птицам нужен корм.',unit:'sentence'}),{unit:'sentence',format:'word',variant:'plain'});
 assert.deepEqual(displayDescriptor({kind:'text',text:'Без окон, без дверей',unit:'riddle'}),{unit:'riddle',format:'word',variant:'plain'});
 assert.deepEqual(displayDescriptor({kind:'sounds',tokens:['м','а'],level:'school'}),{unit:'word',format:'sounds',variant:'school'});
 assert.deepEqual(displayDescriptor({kind:'syllables',count:3,stress:2}),{unit:'word',format:'syllables',variant:'stress'});
 assert.deepEqual(displayDescriptor({kind:'composition',whole:5,parts:[2,3]}),{unit:'expression',format:'number',variant:'composition'});
 assert.equal(displayUnit({kind:'text',text:'чистоговорка',unit:'purePhrase'}),'purePhrase');
 assert.equal(displayVariant({kind:'syllables',count:2}),'count');
});


import {derivedPerceptionCapabilities} from '../src/derived-formats.ts';
test('derived perception capability registry matches the real game-specific modes',()=>{
 assert.deepEqual(derivedPerceptionCapabilities.memory,['same','outline','silhouette','noise']);
 assert.deepEqual(derivedPerceptionCapabilities.matching,['same','outline','silhouette','noise']);
 assert.deepEqual(derivedPerceptionCapabilities.eye,['same','outline','silhouette']);
 assert.deepEqual(derivedPerceptionCapabilities.domino,['same','outline','silhouette']);
 for(const game of ['sorting','conveyor','transformations','maze','sudoku','odd','unknown']){
  assert.equal(supportsPerception(game,'same'),false);
  for(const kind of ['outline','silhouette','noise'] as const)assert.equal(supportsPerception(game,kind),false);
 }
 assert.equal(supportsPerception('eye','noise'),false);
 assert.equal(supportsPerception('domino','noise'),false);
});
