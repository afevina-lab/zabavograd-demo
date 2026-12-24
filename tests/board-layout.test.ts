import test from 'node:test';
import assert from 'node:assert/strict';
import {memoryLayout,sortingLayout} from '../src/board-layout.ts';
import {memorySceneLayout} from '../src/visual/games/geometry.ts';
test('seven pairs use larger cards instead of forced seven-column rows',()=>{
 const result=memoryLayout(14,1280,700);
 assert(result.cols<7);assert(result.width>170);
});
test('Memory scene slots are centered and stay inside the field on phones and desktops',()=>{
 for(const [width,height] of [[360,620],[760,320],[1280,700]])for(let count=6;count<=20;count+=2){
  const {size,slots}=memorySceneLayout(count,width,height);
  assert.equal(slots.length,count);
  assert(size>0);
  for(const [i,slot] of slots.entries()){
   assert(slot.left>=0&&slot.top>=0&&slot.left+size<=width&&slot.top+size<=height);
   assert(slots.slice(0,i).every(other=>Math.abs(other.left-slot.left)>=size||Math.abs(other.top-slot.top)>=size));
   const row=slots.filter(other=>other.top===slot.top);
   assert(Math.abs(row[0].left+row.at(-1)!.left+size-width)<1e-8);
  }
 }
});
test('sorting respects a finite field with twelve cards',()=>{
 const fit=sortingLayout(1280,650,12,[6,6]);
 assert(fit.card>=110);assert.equal(fit.columns,2);
});
