import test from 'node:test';
import assert from 'node:assert/strict';
import {orderedWords} from '../src/word-choice-order.ts';
import {sortingBankLayout} from '../src/phaser/boardGeometry.ts';
import type {Word} from '../src/material-types.ts';
test('word choices keep selected first, then suitable, then other words in Russian alphabetic order',()=>{
 const words=['якорь','дом','арбуз','ваза','банан'].map((label,i)=>({id:String(i),label} as Word));
 assert.deepEqual(orderedWords(words,['0','2'],['1','4']).map(w=>w.label),['арбуз','якорь','банан','дом','ваза']);
 assert.deepEqual(words.map(w=>w.label),['якорь','дом','арбуз','ваза','банан']);
 assert.equal(orderedWords([...words,words[0]],[],[]).length,5);
});
test('the single-row sorting bank shows only the cards its measured row can fit',()=>{
 for(const [width,height] of [[320,240],[390,844],[844,270],[1440,820]])for(const count of [0,1,7,24,120]){
  const {grid,visibleCount,boardPadding,bankPadding,bankHeight}=sortingBankLayout(count,width,height,true);
  assert.equal(visibleCount,Math.min(count,sortingBankLayout(120,width,height,true).visibleCount));
  assert.deepEqual(grid.lengths,visibleCount?[visibleCount]:[]);
  if(visibleCount){
   assert(grid.width>=Math.min(96,height*(height<400?.28:.45)-2*bankPadding)-.02);
   assert(visibleCount*grid.width+(visibleCount-1)*grid.gap+2*(boardPadding+bankPadding)<=width);
  }
  assert(bankHeight<=height*(height<400?.28:.45));
 }
});
test('sorting bank reserves exactly the space used by the same measured card grid',()=>{
 for(const [width,height] of [[320,480],[390,700],[844,270],[1440,820]])for(const count of [0,1,7,24]){
  const {grid,boardPadding,bankPadding,bankHeight}=sortingBankLayout(count,width,height);
  assert.equal(grid.lengths.reduce((sum,n)=>sum+n,0),count);
  assert.equal(bankHeight,2*bankPadding+grid.lengths.length*grid.height+Math.max(0,grid.lengths.length-1)*grid.gap);
  assert(grid.lengths.every(n=>n*grid.width+(n-1)*grid.gap+2*(boardPadding+bankPadding)<=width));
  assert(bankHeight<=height*(height<400?.28:.45));
 }
});

test('two-sided quantity cards reserve a wide slot, not tiny groups in square cards',()=>{
 for(const [width,height] of [[320,240],[390,844],[844,270],[1440,820]])for(const all of [false,true]){
  const {grid,visibleCount,boardPadding,bankPadding,bankHeight}=sortingBankLayout(12,width,height,!all,2);
  assert.equal(grid.width/grid.height,2);
  assert(grid.lengths.every(n=>n*grid.width+(n-1)*grid.gap+2*(boardPadding+bankPadding)<=width+.01));
  assert(bankHeight<=height*(height<400?.28:.45)+.01);
  if(!all)assert.deepEqual(grid.lengths,[visibleCount]);
 }
 const square=sortingBankLayout(12,1363,854,true),wide=sortingBankLayout(12,1363,854,true,2);
 assert(wide.visibleCount<square.visibleCount);
 assert(wide.grid.width>=square.grid.width*1.8);
});
