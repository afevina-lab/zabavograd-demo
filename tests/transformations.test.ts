import test from 'node:test';
import assert from 'node:assert/strict';
import {basicReadingKind} from '../src/material-types.ts';
import {transformationResult,transformationWords,transformationAnswer,transformationEligibility} from '../src/transformations.ts';
import {transformationSceneLayout} from '../src/phaser/boardGeometry.ts';

test('scene artwork stays centered and contained when the layout or object scale changes',()=>{
 for(const [width,height] of [[320,540],[900,300]]){
  const layout=transformationSceneLayout(width,height);
  const {chamber,content,object}=layout(false,1);
  assert(chamber.width<=width&&chamber.height<=height);
  assert.equal(chamber.left,(width-chamber.width)/2);
  assert.equal(chamber.top,(height-chamber.height)/2);
  assert(content.left+content.width<=chamber.width&&content.top+content.height<=chamber.height);
  const small=layout(false,.5).object;
  assert.equal(small.width,object.width/2);
  assert.equal(small.height,object.height/2);
  assert.equal(small.left,(content.width-small.width)/2);
  assert.equal(small.top,(content.height-small.height)/2);
  assert(layout(true,1).content.width>content.width);
 }
});
import type {Word} from '../src/material-types.ts';
test('transformation never substitutes lemma phonetics or an unverified answer form',()=>{
 const word={label:'кот',variants:[{id:'cat',src:'/assets/cat.webp'}]} as Word;
 assert.equal(transformationEligibility(word,'small','any'),'unverified-form');
 const reviewed={...word,verifiedForms:{diminutive:'котик',plural:'коты'}};
 assert.equal(transformationAnswer(reviewed,'small'),'котик');
 assert.equal(transformationEligibility(reviewed,'small','lexical'),'eligible');
 assert.equal(transformationEligibility(reviewed,'many','automation'),'missing-form-phonetics');
 assert.equal(transformationEligibility(reviewed,'reading','automation'),'eligible');
 assert.equal(transformationAnswer({...word,verifiedForms:{plural:'  '}},'many'),null);
});
test('small keeps one illustration at exactly half size',()=>{assert.equal(transformationResult('small',false).scale,1);assert.equal(transformationResult('small',true).scale,.5);assert.equal(transformationResult('small',true).count,1)});
test('many creates exactly seven copies only in answer',()=>{assert.equal(transformationResult('many',false).count,1);assert.equal(transformationResult('many',true).count,7)});
test('reading reveals image after word',()=>{assert.equal(transformationResult('reading',false).kind,'word');assert.equal(transformationResult('reading',true).kind,'image')});

test('existing suggested forms are allowed without changing review status',()=>{const word={label:'кот',variants:[{id:'cat',src:'/cat.webp'}],suggestedForms:{diminutive:'котик',plural:'коты'}} as Word;assert.equal(transformationAnswer(word,'small'),'котик');assert.equal(transformationEligibility(word,'many','any'),'eligible');assert.equal(word.verifiedForms,undefined);assert.equal(transformationAnswer({...word,verifiedForms:{plural:'котики'}},'many'),'котики');});


import {compatibleTransformationMode,transformationFaceFormat,transformationArtwork} from '../src/transformations.ts';
import {initialLearning,type Learning} from '../src/learning.ts';
import {defaultFilters} from '../src/model.ts';
import {runMaterialJob} from '../src/material-jobs.ts';
test('restored image-only transformations cannot replace reading, including additional reading rules',()=>{
 const reading:Learning={...initialLearning,mode:'reading',contentKinds:['letters']};
 const nested:Learning={...initialLearning,additional:[{learning:reading,filters:defaultFilters}]};
 for(const mode of ['small','many'] as const){
  assert.equal(compatibleTransformationMode(mode,reading),'reading');
  assert.equal(compatibleTransformationMode(mode,nested),'reading');
  assert.equal(compatibleTransformationMode(mode,initialLearning),mode);
  const selected=runMaterialJob([],{kind:'learning',learning:reading,filters:defaultFilters,transformation:mode});
  assert.equal(selected.kind,'learning');
  assert(selected.automatic.length>0);
  assert(selected.automatic.every(w=>basicReadingKind(w)==='letters'&&transformationFaceFormat('reading',false,w)==='word'&&transformationFaceFormat('reading',true,w)==='word'));
 }
});
test('transformation faces and artwork reflect the actual mathematical or lexical representation',()=>{
 const single={id:'single',src:'/single.webp',depictedCount:1};
 const w={label:'кот',variants:[{id:'group',src:'/group.webp',depictedCount:3},single]} as Word;
 assert.equal(transformationArtwork(w,'many'),single);
 assert.equal(transformationFaceFormat('many',true,w),'quantity');
 assert.equal(transformationFaceFormat('small',true,w),'image');
 assert.equal(transformationFaceFormat('reading',false,w),'word');
 assert.equal(transformationFaceFormat('reading',true,w),'image');
});

test('explicit and saved basic reading units stay text in both transformation phases',()=>{
 const word:Word={id:'reading:pa',label:'ра',topic:null,subcategory:null,position:'',type:null,opposition:[],weight:100,images:0};
 for(const material of [{...word,textMaterial:{text:'ра',unit:'syllable' as const}},
                        {...word,materialKind:'syllables' as const}]){
  assert.equal(transformationEligibility(material,'reading','reading'),'eligible');
  assert.equal(transformationFaceFormat('reading',false,material),'word');
  assert.equal(transformationFaceFormat('reading',true,material),'word');
 }
});
