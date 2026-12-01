import {test} from 'node:test';
import assert from 'node:assert/strict';
import {adjacent,mazePosition,mazeDirection,createMaze,initialMaze,mazeCommands,mazeSize,moveMaze} from '../src/maze.ts';
function seeded(seed:number){return ()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)}
test('rules always have an orthogonal, solvable route for every grid and seed',()=>{
 for(let size=3;size<=6;size++)for(let seed=1;seed<=80;seed++){
  const b=createMaze(size,['yes'],['no'],'rule',5,seeded(seed));let s=initialMaze();
  assert(b.cells.some(c=>!c.allowed));assert.equal(new Set(b.path).size,b.path.length);assert.equal(b.path[0]%size,0);assert.equal(b.path.at(-1)!%size,size-1);
  for(const [i,n]of b.path.entries()){if(i)assert(adjacent(b.path[i-1],n,size));assert(b.cells[n].allowed);const r=moveMaze(b,s,n,'rule');assert(r.correct);s=r.state}
  assert(moveMaze(b,s,size*size,'rule').state.finished);
 }
});
test('arrow commands are single, numbered up to four, and diagonal only at hard levels',()=>{
 assert.deepEqual([1,2,3,4,5].map(mazeSize),[3,3,4,5,6]);
 assert(mazeCommands([0,1,2,3,4,5],6,3).some(c=>c.steps===4));
 let diagonal=false;
 for(const level of [1,2,3,4,5])for(let seed=1;seed<=60;seed++){
  const b=createMaze(mazeSize(level),['x'],[],'arrows',level,seeded(seed));let s=initialMaze();
  for(const c of b.commands){assert(c.steps>=1&&c.steps<=4);if(level<3)assert.equal(c.steps,1);if(/[↖↗↙↘]/.test(c.direction)){assert(level>=4);diagonal=true}const r=moveMaze(b,s,c.target,'arrows');assert(r.correct);s=r.state}
  assert(s.finished);
 }
 assert(diagonal);
});
test('wrong cells, diagonal jumps and wrong arrow endpoints never move the traveller',()=>{
 const b=createMaze(3,['yes'],['no'],'rule',1,seeded(1));let s=moveMaze(b,initialMaze(),b.path[0],'rule').state;
 const diagonal=Array.from({length:9},(_,i)=>i).find(i=>Math.abs(i%3-s.current%3)===1&&Math.abs(Math.floor(i/3)-Math.floor(s.current/3))===1)!;
 const wrong=moveMaze(b,s,diagonal,'rule');assert(!wrong.correct);assert.equal(wrong.state.current,s.current);assert.equal(wrong.state.errors,1);
 const arrows=createMaze(4,['x'],[],'arrows',3,seeded(4)),a=moveMaze(arrows,initialMaze(),(arrows.path[0]+1)%16,'arrows');assert(!a.correct);assert.equal(a.state.current,-1);
 assert.throws(()=>createMaze(3,['yes'],[],'rule'),/Нужны/);assert.throws(()=>createMaze(3,[],[],'arrows'),/Нет подходящего/);
});

test('portrait rotates positions and every arrow without changing the route',()=>{for(const n of [3,4,5,6]){for(let row=0;row<n;row++){assert.equal(mazePosition(row*n,n,true).row,0);assert.equal(mazePosition(row*n+n-1,n,true).row,n-1)}for(let i=0;i<n*n;i++)assert.deepEqual(mazePosition(i,n,false),{row:Math.floor(i/n),column:i%n})}assert.equal(mazeDirection('→',true),'↓');assert.equal(mazeDirection('↗',true),'↘');assert.equal(mazeDirection('→',false),'→')});
