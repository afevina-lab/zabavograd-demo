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

import {displayFormat,exerciseFaceFormat,fixedFormatOptions} from '../src/settings/format-registry.ts';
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

import {lexicalFormats} from '../src/settings/format-registry.ts';
import {supportsPerception} from '../src/derived-formats.ts';
test('noise uses the image pool, and is restricted by actual renderer support and reading',()=>{
 assert.equal(faceFormatOptions(words,initialLearning,lexicalFormats,['image'],2).find(o=>o.id==='noise')?.reason,undefined);
 assert.match(faceFormatOptions(words.slice(2),initialLearning,lexicalFormats,['image'],2).find(o=>o.id==='noise')?.reason||'',/Недостаточно/);
 assert.match(faceFormatOptions(words,{...initialLearning,mode:'reading'},lexicalFormats,['image'],2).find(o=>o.id==='noise')?.reason||'',/текстовый материал/);
 for(const game of ['sudoku','eye','domino','odd','conveyor','maze','sorting','transformations'])assert(!supportsPerception(game,'noise'));
 for(const game of ['memory','matching'])assert(supportsPerception(game,'noise'));
});
