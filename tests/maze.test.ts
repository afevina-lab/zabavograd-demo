import {test} from 'node:test';
import assert from 'node:assert/strict';
import {adjacent,createMaze,initialMaze,mazeCommands,mazeDimensions,mazePosition,mazeDirection,moveMaze} from '../src/maze.ts';
function seeded(seed:number){return ()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)}
test('all five rectangular fields have an orthogonal solvable route from start to finish',()=>{
 assert.deepEqual([1,2,3,4,5].map(mazeDimensions),[{columns:3,rows:3},{columns:4,rows:3},{columns:5,rows:4},{columns:6,rows:4},{columns:7,rows:5}]);
 for(let level=1;level<=5;level++)for(let seed=1;seed<=80;seed++){
  const dim=mazeDimensions(level),b=createMaze(dim,['yes'],['no'],'rule',level,seeded(seed));let s=initialMaze();
  assert(b.cells.some(c=>!c.allowed));assert.equal(new Set(b.path).size,b.path.length);assert.equal(b.path[0],0);assert.equal(b.path.at(-1),dim.columns*dim.rows-1);
  for(const [i,n]of b.path.entries()){if(i)assert(adjacent(b.path[i-1],n,dim));assert(b.cells[n].allowed);const r=moveMaze(b,s,n,'rule');assert(r.correct);s=r.state}
  assert(!s.finished,'Landing turns the last cell into Finish, not a result dialog');assert(moveMaze(b,s,b.cells.length-1,'rule').state.finished);
 }
});
test('arrow commands start inside the field, count up to four, and use diagonals only at hard levels',()=>{
 assert(mazeCommands([0,1,2,3,4,5],7,3).some(c=>c.steps===4));let diagonal=false;
 for(const level of [1,2,3,4,5])for(let seed=1;seed<=60;seed++){
  const b=createMaze(mazeDimensions(level),['x'],[],'arrows',level,seeded(seed));let s=moveMaze(b,initialMaze(),0,'arrows').state;
  for(const c of b.commands){assert(c.steps>=1&&c.steps<=4);assert(c.target>=0&&c.target<b.cells.length);if(level<3)assert.equal(c.steps,1);if(/[↖↗↙↘]/.test(c.direction)){assert(level>=4);diagonal=true}const r=moveMaze(b,s,c.target,'arrows');assert(r.correct);s=r.state}
  assert(!s.finished);assert(moveMaze(b,s,b.cells.length-1,'arrows').state.finished);
 }assert(diagonal);
});
test('incorrect cells, diagonal jumps and moves before Start never move the traveller',()=>{
 const dim=mazeDimensions(1),b=createMaze(dim,['yes'],['no'],'rule',1,seeded(1));const first=initialMaze();assert.equal(moveMaze(b,first,1,'rule').state.current,0);let s=moveMaze(b,first,0,'rule').state;
 const wrong=moveMaze(b,s,4,'rule');assert(!wrong.correct);assert.equal(wrong.state.current,0);assert.equal(wrong.state.errors,1);
 const a=createMaze(mazeDimensions(3),['x'],[],'arrows',3,seeded(4)),notStarted=moveMaze(a,initialMaze(),a.commands[0].target,'arrows');assert(!notStarted.correct);assert.equal(notStarted.state.current,0);
 assert.throws(()=>createMaze(dim,['yes'],[],'rule'),/Нужны/);assert.throws(()=>createMaze(dim,[],[],'arrows'),/Нет подходящего/);
});
test('vertical layout transposes the field and arrows, preserving the top left Start and bottom right Finish',()=>{
 for(let level=1;level<=5;level++){const {columns,rows}=mazeDimensions(level);assert.deepEqual(mazePosition(0,columns,true),{row:0,column:0});assert.deepEqual(mazePosition(columns*rows-1,columns,true),{row:columns-1,column:rows-1});for(let i=0;i<columns*rows;i++)assert.deepEqual(mazePosition(i,columns,false),{row:Math.floor(i/columns),column:i%columns})}assert.equal(mazeDirection('→',true),'↓');assert.equal(mazeDirection('↗',true),'↙');assert.equal(mazeDirection('→',false),'→');
});
