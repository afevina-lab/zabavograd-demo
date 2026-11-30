import test from 'node:test';
import assert from 'node:assert/strict';
import {cardGeometry,mergedSpace,CARD_FRAMES} from '../src/visual/foundation/cardGeometry.ts';
import {surfaceForWord,surfaceForGeometry} from '../src/visual/primitives/cardSurface.ts';
import type {Word} from '../src/material-types.ts';
test('narrow and square cards retain the same safe corner and frame thickness',()=>{
 for(const frame of Object.values(CARD_FRAMES))for(const size of [32,48,96,280,600]){
  const square=cardGeometry(size,size,frame.slice,frame.safe);
  const wide=cardGeometry(size*4,size,frame.slice,frame.safe);
  assert.deepEqual(wide,square);assert(square.inset>size*frame.straight);assert(square.inset<size/2);assert(square.slice>=square.inset);
 }
 assert.equal(mergedSpace(12,20),20);assert.equal(mergedSpace(20,12),20);assert.equal(mergedSpace(0,0),0);
});
test('surface follows actual exercise side and picture availability',()=>{
 const word={id:'x',label:'x'} as Word;
 assert.equal(surfaceForWord(word), 'programmatic');assert.equal(surfaceForWord(word,true),'picture');
 const e={...word,exercise:{task:'comparison',prompt:{kind:'comparison',left:3,right:5},response:{kind:'image',src:'x.webp',label:'x'}}} as Word;
 assert.equal(surfaceForWord(e,true),'programmatic');assert.equal(surfaceForWord(e,false,true),'picture');
});

test('Square word cards retain themed frames while narrow labels use programmatic surfaces',()=>{assert.equal(surfaceForGeometry('programmatic',200,200),'picture');assert.equal(surfaceForGeometry('programmatic',320,80),'programmatic');assert.equal(surfaceForGeometry('picture',320,80),'picture')});
