import test from 'node:test';
import assert from 'node:assert/strict';
import {generate,scatter} from '../src/phaser/wordRounds.ts';
import type {Word} from '../src/material-types.ts';

const pool=Array.from({length:10},(_,i)=>({id:String(i),topic:'Фрукты'} as Word));
const outside=[{id:'морковь',topic:'Овощи'} as Word];
test('One common word per pair of fields',()=>{
 for(const {rows,answer} of generate('eye',pool,outside,4)){
  assert.deepEqual(rows[0].filter(w=>rows[1].includes(w)).map(w=>w.id),[answer]);
 }
});
import {chainLayout,deal,possible,move,drawOrPass,opponent} from '../src/phaser/domino.ts';
test('Domino keeps all 28 bones and joins both ends correctly',()=>{
 for(let game=0;game<100;game++){
  let t=deal();
  for(let turn=0;turn<100&&t.winner===undefined;turn++){
   const choices=possible(t),m=choices[turn%choices.length];
   t=t.turn?opponent(t):m?move(t,m.index,m.side):drawOrPass(t);
   for(const [w,h] of [[350,460],[1280,540]]){
    const layout=chainLayout(t.line,w,h);
    layout.tiles.forEach((p,i)=>{
     const halfWidth=p.vertical?.5:1,halfHeight=p.vertical?1:.5;
     assert.ok(p.left>=layout.unit*halfWidth&&w-p.left>=layout.unit*halfWidth);
     assert.ok(p.top>=layout.unit*halfHeight&&h-p.top>=layout.unit*halfHeight);
     layout.tiles.slice(0,i).forEach((q,j)=>{
      const dx=Math.abs(p.x-q.x)-halfWidth-(q.vertical?.5:1);
      const dy=Math.abs(p.y-q.y)-halfHeight-(q.vertical?1:.5);
      assert.ok(Math.max(dx,dy)>=-1e-6);
      if(j===i-1)assert.ok(Math.max(dx,dy)<=1e-6);
     });
    });
   }
   assert.equal(new Set([...t.line,...t.stock,...t.hands.flat()].map(b=>[...b].sort().join())).size,28);
   t.line.slice(1).forEach((b,i)=>assert.equal(t.line[i][1],b[0]));
  }
  assert.notEqual(t.winner,undefined);
 }
});
test('Exactly one outsider for all three group sizes',()=>{
 for(const size of [3,4,5])for(const {rows,answer} of generate('odd',pool,outside,size)){
  assert.equal(rows[0].length,size);
  assert.deepEqual(rows[0].filter(w=>w.topic!=='Фрукты').map(w=>w.id),[answer]);
 }
});
test('Rotated cards fit and stay apart, including fallback',()=>{
 for(const [w,h] of [[320,240],[250,660],[780,360],[610,610]])for(let run=0;run<100;run++){
  const points=scatter(w,h,320,run?Math.random:()=>.5);
  assert.equal(points.length,4);assert.ok(new Set(points.map(p=>p.size)).size>1);assert.ok(points.every(p=>Math.abs(p.angle)<=8));
  for(const [i,p] of points.entries()){
   const extent=p.size*1.14;
   assert.ok(Math.hypot(Math.abs(p.x)+extent/2,Math.abs(p.y)+extent/2)<=Math.min(w,h)/2);
   assert.ok(Math.abs(p.x)*2+extent<=w&&Math.abs(p.y)*2+extent<=h);
   for(const q of points.slice(i+1))assert.ok(Math.max(Math.abs(p.x-q.x),Math.abs(p.y-q.y))>=(p.size+q.size)*.57);
  }
 }
});

test('Eye sizes keep one match and carry the second group into the next turn',()=>{
 const source=Array.from({length:20},(_,i)=>({id:String(i)} as Word));
 for(let n=3;n<=8;n++){
  const steps=generate('eye',source,[],n);
  assert.equal(steps.length,20);
  steps.forEach(({rows,answer},i)=>{
   assert.deepEqual(rows.map(row=>row.length),[n,n]);
   if(i)assert.deepEqual(rows[0],steps[i-1].rows[1]);
   assert.deepEqual(rows[0].filter(w=>rows[1].includes(w)).map(w=>w.id),[answer]);
   const points=scatter(300,300,150,Math.random,n);
   assert.equal(points.length,n);
   points.forEach((p,j)=>points.slice(0,j).forEach(q=>assert.ok(Math.max(Math.abs(p.x-q.x),Math.abs(p.y-q.y))>=(p.size+q.size)*.57)));
  });
 }
});

import {oddCandidates} from '../src/phaser/wordRounds.ts';
test('Odd material excludes overlapping categories and grades proximity',()=>{
 const words=['Еда/Овощи','Еда/Фрукты','Спорт/Мячи','Еда/Овощи/Корнеплоды'].map((topic,i)=>({topic,id:String(i)} as Word));
 words.push({id:'both',categories:['Спорт','Еда/Овощи']} as Word);
 assert.deepEqual(oddCandidates(words,['Еда/Овощи'],1).map(w=>w.id),['2']);
 assert.deepEqual(oddCandidates(words,['Еда/Овощи'],5).map(w=>w.id),['1']);
});
test('Pass-and-play uses each seat and ends even if the table blocks',()=>{
 for(const players of [2,3,4]){
  let t=deal(Math.random,players);
  assert.equal(t.hands.length,players);
  const seen=new Set<number>();
  for(let i=0;i<180&&t.winner===undefined;i++){
   seen.add(t.turn);t=opponent(t);
   assert.equal(t.line.length+t.stock.length+t.hands.flat().length,28);
  }
  assert.equal(seen.size,players);assert.notEqual(t.winner,undefined);
 }
});

import {longStructure,structureRows} from '../src/syllable-structure.ts';
test('The matrix retains canonical IDs and splits the long-word column by structure',()=>{
 assert.deepEqual(structureRows.flatMap(([, ...cells])=>cells).filter(Boolean).sort((a,b)=>a-b),Array.from({length:14},(_,i)=>i+1));
 assert.equal(longStructure('молоко'),-1);
 assert.equal(longStructure('черепаха'),-1);
 assert.equal(longStructure('математика'),0);
 assert.equal(longStructure('бегемотики'),0);
 assert.equal(longStructure('велосипедик'),1);
 assert.equal(longStructure('электричество'),4);
});
