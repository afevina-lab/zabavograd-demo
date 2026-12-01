import {test} from 'node:test';
import assert from 'node:assert/strict';
import {adjacent,createMaze,initialMaze,mazeCommands,mazeDimensions,mazePosition,mazeDirection,mazeDirectionLabel,mazeRuleCardCounts,mazePath,moveMaze,MAZE_CELL_RANGES} from '../src/maze.ts';
function seeded(seed:number){return ()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)}
test('difficulty selects a whole rectangular grid that fits the available screen',()=>{
 const expectedCounts=[12,15,24,33,42];
 for(let level=1;level<=5;level++){
  const [min,max]=MAZE_CELL_RANGES[level-1],wide=mazeDimensions(level,1920,1080,'horizontal'),portrait=mazeDimensions(level,390,844,'vertical');
  assert.equal(wide.columns*wide.rows,wide.count);assert(wide.count!>=min&&wide.count!<=max);
  assert.equal(portrait.columns*portrait.rows,portrait.count);assert(portrait.count!>=min&&portrait.count!<=max);
  assert(wide.columns>=wide.rows);const portraitView={columns:portrait.rows,rows:portrait.columns};assert(portraitView.rows>=portraitView.columns);
  assert(wide.count!>=expectedCounts[level-1]);
 }
});
test('rule routes reverse direction, avoid shortcuts, and provide many more moves on larger fields',()=>{
 const small={columns:4,rows:3},large={columns:9,rows:5};
 assert.equal(mazeRuleCardCounts(small).correct,8);assert.equal(mazeRuleCardCounts(small).incorrect,3);
 assert.equal(mazeRuleCardCounts(large).correct,28);assert.equal(mazeRuleCardCounts(large).incorrect,16);
 for(const dim of [small,large])for(let seed=1;seed<=100;seed++){
  const path=mazePath(dim,false,seeded(seed));assert.equal(path[0],0);assert(path.length-1>=dim.columns*dim.rows*.35);assert.equal(new Set(path).size,path.length);
  for(let i=1;i<path.length;i++)assert(adjacent(path[i-1],path[i],dim));
  for(let i=0;i<path.length;i++)for(let j=i+2;j<path.length;j++)assert(!adjacent(path[i],path[j],dim),'nonconsecutive route cells must not be neighbors');
  const directions=path.slice(1).map((cell,i)=>Math.sign(cell%dim.columns-path[i]%dim.columns));
  assert(directions.some((d,i)=>d!==0&&directions.slice(i+1).some(next=>next===-d)),'route must reverse horizontal direction');
 }
});
test('vertical screens also get a left-right reversing route without revisiting cells',()=>{const dim={columns:9,rows:5},path=mazePath(dim,false,seeded(2),false),visual=path.map(i=>mazePosition(i,dim.columns,true).column),steps=visual.slice(1).map((column,i)=>Math.sign(column-visual[i]));assert.equal(new Set(path).size,path.length);assert(steps.includes(1)&&steps.includes(-1));});
test('the only correct following-rule move is the next serpentine cell and finish is automatic',()=>{
 const dim={columns:9,rows:5},b=createMaze(dim,Array.from({length:28},(_,i)=>'yes-'+i),Array.from({length:16},(_,i)=>'no-'+i),'rule',5,seeded(10));let s=initialMaze();
 assert.equal(b.cells.length,45);assert(b.cells.some(c=>!c.allowed));assert.equal(b.path.length,29);
 for(let i=1;i<b.path.length;i++){const valid=Array.from({length:b.cells.length},(_,n)=>n).filter(n=>moveMaze(b,s,n,'rule').correct);assert.deepEqual(valid,[b.path[i]]);s=moveMaze(b,s,b.path[i],'rule').state;assert.equal(new Set(s.visited).size,s.visited.length)}
 assert(s.finished);assert.equal(s.current,b.path.at(-1));
});
test('cards stay unique until the available distinct pool is exhausted',()=>{
 const dim={columns:4,rows:3},pool=Array.from({length:8},(_,i)=>({id:'w'+i,text:'слово '+i})),b=createMaze(dim,pool,[{id:'n',text:'неподходящее'}],'rule',1,seeded(4)),visible=b.path.slice(1).map(i=>b.cells[i].item.id);
 assert.equal(new Set(visible).size,8);
});
test('arrow modes keep selectable direction formats and diagonal moves',()=>{
 const dim={columns:7,rows:4},sequential=createMaze(dim,['x'],[],'arrows',2,seeded(7),'sequential'),counted=createMaze(dim,['x'],[],'arrows',2,seeded(7),'counted');
 assert(sequential.commands.every(c=>c.steps===1));assert(counted.commands.every(c=>c.steps>=1&&c.steps<=4));
 let diagonal=false;for(let seed=1;seed<=80&&!diagonal;seed++){const b=createMaze(dim,['x'],[],'arrows',4,seeded(seed),'diagonal');diagonal=b.commands.some(c=>/[↖↗↙↘]/.test(c.direction));}
 assert(diagonal);assert.equal(mazeCommands([0,5,10,11],4,2,'diagonal').some(c=>/[↖↗↙↘]/.test(c.direction)),true);for(let seed=1;seed<=80;seed++){const b=createMaze(dim,['x'],[],'arrows',4,seeded(seed),'diagonal');assert.equal(new Set(b.path).size,b.path.length);let s=initialMaze();for(const command of b.commands){const move=moveMaze(b,s,command.target,'arrows');assert(move.correct);s=move.state;assert.equal(new Set(s.visited).size,s.visited.length)}}
});
test('wrong cells do not move the traveller and vertical presentation transposes positions',()=>{
 const dim={columns:4,rows:3},b=createMaze(dim,['yes'],['no'],'rule',1,seeded(1)),first=initialMaze(),wrongTarget=Array.from({length:b.cells.length},(_,i)=>i).find(i=>i!==b.path[1]&&i!==0)!;
 const wrong=moveMaze(b,first,wrongTarget,'rule');assert(!wrong.correct);assert.equal(wrong.state.current,0);assert.equal(wrong.state.errors,1);
 for(let i=0;i<dim.columns*dim.rows;i++)assert.deepEqual(mazePosition(i,dim.columns,false),{row:Math.floor(i/dim.columns),column:i%dim.columns});
 assert.equal(mazeDirection('→',true),'↓');assert.equal(mazeDirection('↗',true),'↙');assert.equal(mazeDirectionLabel('←','letters'),'Л');assert.equal(mazeDirectionLabel('↗','letters'),'ПВ');
});
