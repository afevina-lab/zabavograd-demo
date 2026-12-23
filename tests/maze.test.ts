import {test} from 'node:test';
import assert from 'node:assert/strict';
import {adjacent,createMaze,initialMaze,mazeDimensions,mazePosition,mazeCellBoxes,mazeDirection,mazeDirectionLabel,generateMazeRoute,moveMaze,MAZE_CELL_RANGES,MAZE_SEGMENT_WEIGHTS,MAZE_GRIDS,fixedMazeDimensions,type MazeMode,type MazeArrowPresentation} from '../src/maze.ts';

test('scene cell boxes follow logical indices after rotation and resize',()=>{
 const dim=fixedMazeDimensions('6x4');
 for(const [vertical,width,height] of [[false,610,406],[true,406,610],[true,326,490]] as const){
  const boxes=mazeCellBoxes(dim,vertical,width,height);
  assert.equal(boxes.length,24);
  for(const [i,{style,row,column}] of boxes.entries()){
   assert.deepEqual({row,column},mazePosition(i,dim.columns,vertical));
   assert.equal(style.left,column*(style.width+2));
   assert.equal(style.top,row*(style.height+2));
   if(i)assert(adjacent(i,i-1,dim)===(i%dim.columns!==0));
  }
  const last=boxes.at(-1)!.style;
  assert(Math.abs(last.left+last.width-width)<1e-8);
  assert(Math.abs(last.top+last.height-height)<1e-8);
 }
});
function seeded(n:number){return ()=>{n=(n+0x6D2B79F5)|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
test('grid count, minimum short side and orientation fit all levels',()=>{
 for(let level=1;level<=5;level++)for(const [width,height] of [[1920,1080],[390,844],[844,390],[1440,900]]){
  const d=mazeDimensions(level,width,height),[min,max]=MAZE_CELL_RANGES[level-1];
  assert(d.count!>=min&&d.count!<=max);assert.equal(d.count,d.columns*d.rows);assert(d.columns>=d.rows);assert(d.rows>=(level===1?3:4));
 }
});
test('all supported grids produce varied, corner-to-corner routes without revisits',()=>{
 const modes:[MazeMode,MazeArrowPresentation][]=[['rule','sequential'],['arrows','sequential'],['arrows','counted'],['arrows','diagonal']];
 for(let level=1;level<=5;level++)for(let rows=level===1?3:4;rows<=10;rows++)for(let columns=rows;columns<=10;columns++){
  const count=rows*columns,[min,max]=MAZE_CELL_RANGES[level-1];if(count<min||count>max)continue;
  const dim={columns,rows};
  for(const [mode,presentation] of modes){
   const signatures=new Set<string>();
   for(let seed=1;seed<=20;seed++){
    const {path,commands}=generateMazeRoute(dim,mode,level,seeded(seed),presentation);
    assert.equal(path[0],0);assert.equal(path.at(-1),count-1);assert.equal(new Set(path).size,path.length);
    assert.deepEqual(commands.flatMap(c=>c.cells),path.slice(1));
    for(let i=1;i<path.length;i++)assert(adjacent(path[i-1],path[i],dim,presentation==='diagonal'));
    if(mode==='rule')for(let i=0;i<path.length;i++)for(let j=i+2;j<path.length;j++)assert(!adjacent(path[i],path[j],dim));
    if(presentation==='sequential')assert(commands.every(c=>c.steps===1));
    else{assert(commands.every(c=>c.steps>=1&&c.steps<=4));assert(commands.every((c,i)=>!i||c.direction!==commands[i-1].direction));}
    if(presentation==='diagonal')assert(commands.some(c=>/[↖↗↙↘]/.test(c.direction)));
    signatures.add(path.join(','));
    if(seed===1)assert.notDeepEqual(generateMazeRoute(dim,mode,level,seeded(seed),presentation,path).path,path);
   }
   assert(signatures.size>=2,'routes should not collapse into fixed shapes');
  }
 }
});
test('counted directions favor medium lengths, without fixed quotas',()=>{
 assert.deepEqual(MAZE_SEGMENT_WEIGHTS,[15,35,35,15]);
 const totals=[0,0,0,0];for(let i=1;i<=100;i++)for(const c of generateMazeRoute({columns:8,rows:6},'arrows',5,seeded(i),'counted').commands)totals[c.steps-1]++;
 assert(totals[1]+totals[2]>totals[0]+totals[3]);
});
test('arrow field contains only selected material; rule field has exactly one valid neighbor',()=>{
 const dim={columns:7,rows:5},yes=['овощ1','овощ2'],no=['фрукт1','фрукт2'];
 for(const [mode,presentation] of [['rule','sequential'],['arrows','counted'],['arrows','diagonal']] as const){
  const b=createMaze(dim,yes,no,mode,4,seeded(10),presentation);let state=initialMaze();
  for(let i=1;i<b.cells.length;i++){
   const {item,allowed}=b.cells[i];assert((allowed?yes:no).includes(item));
   if(mode==='arrows')assert(yes.includes(item));
   for(let j=1;j<i;j++)if(adjacent(i,j,dim))assert.notEqual(item,b.cells[j].item);
  }
  for(const command of b.commands){
   if(mode==='rule'){const valid=b.cells.flatMap((_,i)=>moveMaze(b,state,i,mode).correct?[i]:[]);assert.deepEqual(valid,[command.target]);}
   const moved=moveMaze(b,state,command.target,mode);assert(moved.correct);state=moved.state;
  }
  assert(state.finished);assert.equal(state.current,34);assert.equal(new Set(state.visited).size,state.visited.length);
  const retry=createMaze(dim,yes,no,mode,4,seeded(10),presentation,b.path);assert.notDeepEqual(retry.path,b.path);
 }
});
test('all visible cards stay distinct when sufficient material exists; same labels do not mix as rule distractors',()=>{
 const dim={columns:4,rows:3},pool=Array.from({length:20},(_,i)=>({id:'w'+i,text:'слово '+i}));
 const b=createMaze(dim,pool,[{id:'negative',text:'другое'},{id:'alias',text:'слово 0'}],'rule',1,seeded(4));
 const visible=b.path.slice(1).map(i=>b.cells[i].item.text);assert.equal(new Set(visible).size,visible.length);
 assert(b.cells.filter(c=>!c.allowed).every(c=>c.item.text==='другое'));
 const arrows=createMaze(dim,pool,[],'arrows',1,seeded(3));assert.equal(new Set(arrows.cells.slice(1).map(c=>c.item.text)).size,11);
});
test('wrong cells do not move the traveller; visited cells cannot be used; transpose preserves directions',()=>{
 const dim={columns:4,rows:3},b=createMaze(dim,['yes'],['no'],'rule',1,seeded(1)),first=initialMaze(),wrongTarget=Array.from({length:b.cells.length},(_,i)=>i).find(i=>i!==b.path[1]&&i!==0)!;
 const wrong=moveMaze(b,first,wrongTarget,'rule');assert(!wrong.correct);assert.equal(wrong.state.current,0);assert.equal(wrong.state.errors,1);
 const next=moveMaze(b,first,b.path[1],'rule').state;assert(!moveMaze(b,next,0,'rule').correct);
 for(let i=0;i<dim.columns*dim.rows;i++)assert.deepEqual(mazePosition(i,dim.columns,true),{row:i%dim.columns,column:Math.floor(i/dim.columns)});
 assert.equal(mazeDirection('→',true),'↓');assert.equal(mazeDirection('↗',true),'↙');assert.equal(mazeDirectionLabel('←','letters'),'Л');assert.equal(mazeDirectionLabel('↗','letters'),'ПВ');
});

test('fixed grids include the recommended wide default',()=>{assert.equal(MAZE_GRIDS[0],'6x4');assert.deepEqual(fixedMazeDimensions('9x5'),{columns:9,rows:5,count:45});assert.equal(MAZE_GRIDS.length,9)});
test('every supported fixed grid generates valid routes',()=>{for(const grid of MAZE_GRIDS)for(const mode of ['rule','arrows'] as const)for(const p of ['sequential','counted','diagonal'] as const){const d=fixedMazeDimensions(grid);const b=createMaze(d,['a','b','c'],['x','y','z'],mode,3,seeded(12),p);assert.equal(b.path.at(-1),d.count!-1);assert.equal(b.cells.length,d.count);assert.equal(new Set(b.path).size,b.path.length)}});

test('all accepted moves form exactly the published route, with no branches, revisits or dead ends',()=>{
 for(const grid of MAZE_GRIDS)for(const [mode,p] of [['rule','sequential'],['arrows','sequential'],['arrows','counted'],['arrows','diagonal']] as const)for(let seed=1;seed<=5;seed++){
  const d=fixedMazeDimensions(grid),b=createMaze(d,['a','b'],['x','y'],mode,3,seeded(seed),p);let state=initialMaze();
  for(const command of b.commands){
   assert.deepEqual(b.cells.flatMap((_,i)=>moveMaze(b,state,i,mode).correct?[i]:[]),[command.target]);
   assert(command.cells.every(i=>!state.visited.includes(i)));
   const next=moveMaze(b,state,command.target,mode);assert(next.correct);state=next.state;
  }
  assert(state.finished);assert.deepEqual(state.visited,b.path);assert.equal(state.current,d.count!-1);
 }
});
