import {test} from 'node:test';
import assert from 'node:assert/strict';
import {adjacent,createMaze,initialMaze,mazeCommands,mazeDimensions,mazePosition,mazeDirection,mazeDirectionLabel,moveMaze,MAZE_CELL_RANGES} from '../src/maze.ts';
function seeded(seed:number){return ()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)}
test('all five rectangular fields have an orthogonal solvable route from start to finish',()=>{
 assert.deepEqual([1,2,3,4,5].map(level=>mazeDimensions(level)),[{columns:3,rows:3},{columns:4,rows:3},{columns:5,rows:4},{columns:6,rows:4},{columns:7,rows:5}]);
 for(let level=1;level<=5;level++)for(let seed=1;seed<=80;seed++){
  const dim=mazeDimensions(level),b=createMaze(dim,['yes'],['no'],'rule',level,seeded(seed));let s=initialMaze();
  assert(b.cells.some(c=>!c.allowed));assert.equal(new Set(b.path).size,b.path.length);assert.equal(b.path[0],0);assert.equal(b.path.at(-1),dim.columns*dim.rows-1);
  assert(s.started,'Starting a round begins movement without an in-game Start click');
  for(const [i,n]of b.path.entries()){if(!i)continue;assert(adjacent(b.path[i-1],n,dim));assert(b.cells[n].allowed);const r=moveMaze(b,s,n,'rule');assert(r.correct);s=r.state}
  assert(s.finished,'Reaching the goal finishes the route automatically');assert(!moveMaze(b,s,b.cells.length-1,'rule').correct);
 }
});
test('arrow commands start inside the field, count up to four, and use diagonals only at hard levels',()=>{
 assert(mazeCommands([0,1,2,3,4,5],7,3).some(c=>c.steps===4));let diagonal=false;
 for(const level of [1,2,3,4,5])for(let seed=1;seed<=60;seed++){
  const b=createMaze(mazeDimensions(level),['x'],[],'arrows',level,seeded(seed));let s=initialMaze();
  for(const c of b.commands){assert(c.steps>=1&&c.steps<=4);assert(c.target>=0&&c.target<b.cells.length);if(level<3)assert.equal(c.steps,1);if(/[↖↗↙↘]/.test(c.direction)){assert(level>=4);diagonal=true}const r=moveMaze(b,s,c.target,'arrows');assert(r.correct);s=r.state}
  assert(s.finished,'Reaching the destination finishes arrows mode automatically');
 }assert(diagonal);
});
test('incorrect cells and diagonal jumps never move the traveller',()=>{
 const dim=mazeDimensions(1),b=createMaze(dim,['yes'],['no'],'rule',1,seeded(1));const first=initialMaze();assert(first.started);const wrongTarget=Array.from({length:b.cells.length},(_,i)=>i).find(i=>i!==b.path[1]&&i!==0)!;const wrong=moveMaze(b,first,wrongTarget,'rule');assert(!wrong.correct);assert.equal(wrong.state.current,0);assert.equal(wrong.state.errors,1);
 const a=createMaze(mazeDimensions(3),['x'],[],'arrows',3,seeded(4)),valid=moveMaze(a,initialMaze(),a.commands[0].target,'arrows');assert(valid.correct);assert.equal(valid.state.current,a.commands[0].target);
 assert.throws(()=>createMaze(dim,['yes'],[],'rule'),/Нужны/);assert.throws(()=>createMaze(dim,[],[],'arrows'),/Нет подходящего/);
});
test('vertical layout transposes the field and arrows while preserving cell positions',()=>{
 for(let level=1;level<=5;level++){const {columns,rows}=mazeDimensions(level);assert.deepEqual(mazePosition(0,columns,true),{row:0,column:0});assert.deepEqual(mazePosition(columns*rows-1,columns,true),{row:columns-1,column:rows-1});for(let i=0;i<columns*rows;i++)assert.deepEqual(mazePosition(i,columns,false),{row:Math.floor(i/columns),column:i%columns})}assert.equal(mazeDirection('→',true),'↓');assert.equal(mazeDirection('↗',true),'↙');assert.equal(mazeDirection('→',false),'→');assert.equal(mazeDirectionLabel('←','letters'),'Л');assert.equal(mazeDirectionLabel('↗','letters'),'ПВ');
});

test('difficulty ranges produce the requested exact cell count and adapt to the available width',()=>{
 for(let level=1;level<=5;level++){const [min,max]=MAZE_CELL_RANGES[level-1];for(const count of [min,max]){const dim=mazeDimensions(level,count,3);assert.equal(dim.count,count);const b=createMaze(dim,['yes'],['no'],'rule',level,seeded(count));assert.equal(b.cells.length,count);assert(b.path.length>=Math.ceil(count*.5))}}
 assert.equal(mazeDimensions(5,50,3).columns,3);assert(mazeDimensions(5,50,9).columns>3);const vertical=mazeDimensions(5,50,3,true);assert.equal(vertical.rows,3);assert.equal(vertical.columns,17);
});
test('following the rule permits only the next unvisited route cell',()=>{
 const b=createMaze(mazeDimensions(2),['same','same-2'],['other'],'rule',2,seeded(3));let s=initialMaze();const first=moveMaze(b,s,b.path[1],'rule');assert(first.correct);s=first.state;
 const correct=b.path[2],choices=Array.from({length:b.cells.length},(_,i)=>i).filter(i=>moveMaze(b,s,i,'rule').correct);assert.deepEqual(choices,[correct]);
});
test('arrow presentation can be selected independently of the level',()=>{
 const dim=mazeDimensions(2),sequential=createMaze(dim,['x'],[],'arrows',2,seeded(7),'sequential'),counted=createMaze(dim,['x'],[],'arrows',2,seeded(7),'counted');assert(sequential.commands.every(c=>c.steps===1));assert(counted.commands.every(c=>c.steps>=1&&c.steps<=4));const diagonal=mazeCommands([0,5,10,11],4,2,'diagonal');assert(diagonal.some(c=>/[↖↗↙↘]/.test(c.direction)));
});
