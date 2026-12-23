import test from 'node:test';
import assert from 'node:assert/strict';
import {generate,eyeLayout,prepareSceneWord,sceneTextFace} from '../src/phaser/wordRounds.ts';
import {initialLearning} from '../src/learning.ts';
import {readingOptions} from '../src/reading.ts';
import {displayDescriptor} from '../src/settings/format-registry.ts';
import type {Word} from '../src/material-types.ts';

const pool=Array.from({length:10},(_,i)=>({id:String(i),topic:'Фрукты'} as Word));
const outside=[{id:'морковь',topic:'Овощи'} as Word];
test('One common word per pair of fields',()=>{
 for(const {rows,answer} of generate('eye',pool,outside,4)){
  assert.deepEqual(rows[0].filter(w=>rows[1].includes(w)).map(w=>w.id),[answer]);
 }
});
test('Phaser rounds preserve prepared reading text and its unit',()=>{
 const learning={...initialLearning,mode:'reading' as const,reading:{...readingOptions(initialLearning),splitSyllables:true}};
 const syllable={...pool[0],label:'ма',materialKind:'syllables' as const};
 const lexical={...pool[1],label:'молоко'};
 const cards=[prepareSceneWord(syllable,learning),prepareSceneWord(lexical,learning)];
 const legacy={...outside[0],label:'морковь'};
 const [step]=generate('odd',cards,[legacy],3);
 const faces=new Map(step.rows[0].map(word=>[word.id,sceneTextFace(word)]));
 const syllableFace=faces.get(syllable.id)!;
 const wordFace=faces.get(lexical.id)!;
 assert.equal(syllableFace.text,'МА');
 assert.deepEqual(displayDescriptor(syllableFace),{unit:'syllable',format:'word',variant:'plain'});
 assert.equal(wordFace.text,'МО-ЛО-КО');
 assert.deepEqual(displayDescriptor(wordFace),{unit:'word',format:'word',variant:'syllable-split'});
 assert.equal(faces.get(legacy.id)?.text,'морковь');
 assert.equal(syllable.label,'ма');
 assert.equal(step.answer,legacy.id);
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
test('Eye: rotated illustrations and long words stay inside a circle without overlapping',()=>{
 for(const size of [125,300,610])for(let n=3;n<=8;n++)for(let run=0;run<10;run++){
  const ratios=Array.from({length:n},(_,i)=>run%2?[.55,1,1.8][i%3]:[2,7,3.8][i%3]);
  const points=eyeLayout(size,ratios,run?Math.random:()=>.5,!!(run%2));
  assert.equal(points.length,n);
  const boxes=points.map(p=>{
   const a=p.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
   assert.ok(Math.abs(p.angle)<=(run%2?35:7));
   const corners=[-1,1].flatMap(i=>[-1,1].map(j=>({
    x:p.x+(i*p.width*c-j*p.height*s)/2,
    y:p.y+(i*p.width*s+j*p.height*c)/2
   })));
   assert.ok(corners.every(v=>Math.hypot(v.x,v.y)<=size/2));
   return {corners,axes:[[c,s],[-s,c]]};
  });
  for(const [i,p] of boxes.entries())for(const q of boxes.slice(i+1)){
   // The separating axis test uses the actual corners after rotation.
   assert.ok([...p.axes,...q.axes].some(([x,y])=>{
    const a=p.corners.map(v=>v.x*x+v.y*y),b=q.corners.map(v=>v.x*x+v.y*y);
    return Math.max(...a)<Math.min(...b)||Math.max(...b)<Math.min(...a);
   }));
  }
 }
});
test('Domino opens only with the designated double, from any seat',()=>{
 for(const players of [2,3,4])for(let seat=0;seat<players;seat++){
  const t=deal(()=>(seat+.5)/players,players);
  assert.equal(t.turn,seat);
  const options=possible(t);assert.equal(options.length,1);
  const index=options[0].index;
  assert.deepEqual(t.hands[seat][index],[t.opening,t.opening]);
  assert.equal(move(t,(index+1)%t.hands[seat].length,'right'),t);
  assert.deepEqual(opponent(t).line,[[t.opening,t.opening]]);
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
