import {pickUniqueMaterial} from './task-material-policy.ts';
export type MazeMode='rule'|'arrows';
export type MazeLayout='auto'|'horizontal'|'vertical';
export type MazeArrowPresentation='sequential'|'counted'|'diagonal';
export type MazeDirectionDisplay='arrows'|'letters';
export const MAZE_CELL_RANGES:readonly [number,number][]=[[12,12],[15,23],[24,32],[33,41],[42,50]];
export type Direction='↑'|'↓'|'←'|'→'|'↖'|'↗'|'↙'|'↘';
export const MAZE_GRIDS=['6x4','5x3','9x5','3x3','4x3','4x4','7x4','5x5','8x5'] as const;
export type MazeGrid=typeof MAZE_GRIDS[number];
export function fixedMazeDimensions(grid:MazeGrid):MazeDimensions{const [columns,rows]=grid.split('x').map(Number);return {columns,rows,count:columns*rows}}
export type MazeDimensions={columns:number;rows:number;count?:number};
export function mazeCellCount(dim:MazeDimensions){return dim.columns*dim.rows}
export type MazeCommand={direction:Direction;steps:number;target:number;cells:number[]};
export type MazeBoard<T>=MazeDimensions&{path:number[];cells:{item:T;allowed:boolean}[];commands:MazeCommand[]};
const gridOptions=(level:number)=>{const [min,max]=MAZE_CELL_RANGES[Math.max(0,Math.min(4,Math.round(level)-1))],result:MazeDimensions[]=[];for(let rows=level<=1?3:4;rows<=10;rows++)for(let columns=rows;columns<=10;columns++){const count=rows*columns;if(count>=min&&count<=max&&columns>=rows)result.push({columns,rows,count})}return result};
export function mazeDimensions(level:number,width=1200,height=800,layout:MazeLayout='auto'):MazeDimensions{
 const vertical=layout==='vertical'||layout==='auto'&&height>width,options=gridOptions(level),candidates=options.length?options:[{columns:4,rows:3,count:12}];
 const availableWidth=Math.max(160,width-36),availableHeight=Math.max(160,height-220),gap=3;
 return candidates.map(dim=>{const columns=vertical?dim.rows:dim.columns,rows=vertical?dim.columns:dim.rows,cell=Math.min((availableWidth-gap*(columns-1))/columns,(availableHeight-gap*(rows-1))/rows);return {dim,cell:cell*(dim.columns/dim.rows>2?0.93:1)}}).sort((a,b)=>b.cell-a.cell||(b.dim.count||0)-(a.dim.count||0))[0].dim;
}
export function adjacent(a:number,b:number,dim:MazeDimensions,diagonal=false){const {columns}=dim,y=Math.abs(Math.floor(a/columns)-Math.floor(b/columns)),x=Math.abs(a%columns-b%columns),count=mazeCellCount(dim);return a>=0&&b>=0&&a<count&&b<count&&(diagonal?Math.max(x,y)===1:x+y===1)}
export function direction(a:number,b:number,columns:number):Direction{const y=Math.sign(Math.floor(b/columns)-Math.floor(a/columns)),x=Math.sign(b%columns-a%columns);return y<0?(x<0?'↖':x>0?'↗':'↑'):y>0?(x<0?'↙':x>0?'↘':'↓'):x>0?'→':'←'}

export type MazeRoute={path:number[];commands:MazeCommand[]};
const COVERAGE:readonly [number,number][]=[[.4,.6],[.45,.65],[.5,.7],[.55,.75],[.6,.8]];
export const MAZE_SEGMENT_WEIGHTS=[15,35,35,15] as const;
const STEPS:readonly [Direction,number,number][]=[['↑',0,-1],['↓',0,1],['←',-1,0],['→',1,0],['↖',-1,-1],['↗',1,-1],['↙',-1,1],['↘',1,1]];
function shuffled<T>(items:readonly T[],rng:()=>number){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function weightedLengths(lengths:number[],rng:()=>number){
 const remaining=[...lengths],ordered:number[]=[];
 while(remaining.length){let draw=rng()*remaining.reduce((sum,n)=>sum+MAZE_SEGMENT_WEIGHTS[n-1],0);let i=0;while(i<remaining.length-1&&draw>=MAZE_SEGMENT_WEIGHTS[remaining[i]-1])draw-=MAZE_SEGMENT_WEIGHTS[remaining[i++]-1];ordered.push(remaining.splice(i,1)[0])}
 return ordered;
}
/** Build commands directly using randomized backtracking. Rule paths are induced
 * paths: nonconsecutive cells cannot share a side. No serpentine fallback. */
function searchMazeRoute(dim:MazeDimensions,mode:MazeMode,level=1,rng=Math.random,presentation:MazeArrowPresentation='sequential',previousPath:readonly number[]=[] ):MazeRoute{
 const {columns,rows}=dim;
 if(!Number.isInteger(columns)||!Number.isInteger(rows)||columns<3||rows<3||columns>10||rows>10)throw Error('Недопустимый размер поля.');
 const count=mazeCellCount(dim),goal=count-1,rule=mode==='rule',diagonal=!rule&&presentation==='diagonal',numbered=!rule&&presentation!=='sequential',directions=STEPS.slice(0,diagonal?8:4);
 const [lo,hi]=COVERAGE[Math.max(0,Math.min(4,Math.round(level)-1))],shortest=(diagonal?Math.max(columns-1,rows-1):columns+rows-2)+1;
 const lower=Math.max(shortest,Math.ceil(count*lo)),upper=Math.max(lower,Math.floor(count*hi));
 const sizes=Array.from({length:count},(_,i)=>i+1).filter(n=>n>=shortest&&n<=count-(rule?1:0)&&(diagonal||(n-shortest)%2===0));
 // Rule routes can vary near the target range because chord-free paths have fewer viable lengths.
 const low=rule?shortest:lower;
 const preferredUpper=rule?Math.min(count-1,shortest+Math.max(2,Math.floor(count*.18))):upper;
 const targets=[...shuffled(sizes.filter(n=>n>=low&&n<=preferredUpper),rng),...sizes.filter(n=>n<low).reverse(),...sizes.filter(n=>n>preferredUpper)];
 const offset=(at:number,dx:number,dy:number)=>{const x=at%columns+dx,y=Math.floor(at/columns)+dy;return x<0||x>=columns||y<0||y>=rows?-1:y*columns+x};
 const neighbors=Array.from({length:count},(_,at)=>directions.map(([,dx,dy])=>offset(at,dx,dy)).filter(n=>n>=0));
 const seen=new Uint8Array(count),path=[0],commands:MazeCommand[]=[];seen[0]=1;
 const distance=(at:number)=>{const x=columns-1-at%columns,y=rows-1-Math.floor(at/columns);return diagonal?Math.max(x,y):x+y};
 const allowed=(cell:number,from:number)=>cell>=0&&!seen[cell]&&(!rule||neighbors[cell].every(n=>!seen[n]||n===from));
 const reachable=(at:number,needed:number)=>{
  const checked=new Uint8Array(count),queue=[at];checked[at]=1;
  for(let i=0;i<queue.length;i++)for(const n of neighbors[queue[i]])if(!checked[n]&&allowed(n,at)){checked[n]=1;queue.push(n)}
  return !!checked[goal]&&queue.length>=needed+1;
 };
 for(const targetLength of targets){
  let budget=count*100;
  const visit=(at:number,hasDiagonal:boolean):boolean=>{
   const remaining=targetLength-path.length;
   if(at===goal)return remaining===0&&(!diagonal||hasDiagonal)&&!(path.length===previousPath.length&&path.every((n,i)=>n===previousPath[i]));
   if(--budget<0||remaining<distance(at)||remaining<=0||!reachable(at,remaining))return false;
   const last=commands.at(-1)?.direction;
   const choices:{direction:Direction;cells:number[];diagonal:boolean}[]=[];
   for(const [d,dx,dy] of directions.filter(([d])=>!numbered||d!==last)){
    const run:number[]=[];let from=at;
    for(let i=0;i<Math.min(numbered?4:1,remaining);i++){
     const n=offset(from,dx,dy);if(!allowed(n,from))break;
     run.push(n);from=n;
     const length=run.length;
     if(n===goal?length===remaining:remaining-length>=distance(n))choices.push({direction:d,cells:[...run],diagonal:!!(dx&&dy)});
     if(n===goal)break;
    }
   }
   for(const length of weightedLengths([...new Set(choices.map(c=>c.cells.length))],rng)){
    for(const choice of shuffled(choices.filter(c=>c.cells.length===length),rng)){
     const {direction:d,cells}=choice,end=cells[length-1];
     for(const n of cells){seen[n]=1;path.push(n)}
     commands.push({direction:d,steps:length,target:end,cells});
     if(visit(end,hasDiagonal||choice.diagonal))return true;
     commands.pop();for(const n of cells){seen[n]=0;path.pop()}
     if(budget<0)return false;
    }
   }
   return false;
  };
  if(visit(0,false))return {path:[...path],commands:[...commands]};
 }
 throw Error('Не удалось построить новый маршрут. Измените размер поля или режим.');
}
/** Prefer medium-length segments in finished routes as well as local choices.
 * Backtracking and tight corners can otherwise overrepresent single steps.
 * Choose among up to four random valid candidates; no fixed per-route quota.
 */
export function generateMazeRoute(dim:MazeDimensions,mode:MazeMode,level=1,rng=Math.random,presentation:MazeArrowPresentation='sequential',previousPath:readonly number[]=[] ):MazeRoute{
 let best=searchMazeRoute(dim,mode,level,rng,presentation,previousPath);
 if(presentation==='sequential'&&mode!=='rule')return best;
 const score=(r:MazeRoute)=>mode==='rule'?r.commands.slice(1).filter((c,i)=>c.direction!==r.commands[i].direction).length/Math.max(1,r.commands.length-1)+rng()*.3:r.commands.filter(c=>c.steps===2||c.steps===3).length/r.commands.length+rng()*.08;
 let quality=score(best);
 for(let i=1;i<4;i++){
  const candidate=searchMazeRoute(dim,mode,level,rng,presentation,previousPath),value=score(candidate);
  if(value>quality){best=candidate;quality=value}
 }
 return best;
}
const itemKey=<T,>(item:T)=>{const v=item as {text?:string;id?:string};return (v?.text??v?.id??String(item)).trim().toLocaleLowerCase('ru')};
export function createMaze<T>(dim:MazeDimensions,positive:T[],negative:T[],mode:MazeMode,level=1,rng=Math.random,presentation:MazeArrowPresentation=level>=4?'diagonal':level>=3?'counted':'sequential',previousPath:readonly number[]=[],select?:(pool:T[],count:number,correct:boolean)=>T[] ):MazeBoard<T>{
 const distinct=(items:T[])=>[...new Map(items.map(item=>[itemKey(item),item])).values()];
 const yes=distinct(positive),yesKeys=new Set(yes.map(itemKey)),no=distinct(negative).filter(item=>!yesKeys.has(itemKey(item)));
 if(!yes.length)throw Error('Нет подходящего материала. Измените учебную задачу.');
 if(mode==='rule'&&!no.length)throw Error('Нужны подходящие и неподходящие карточки. Уточните правило или выберите режим со стрелками.');
 const {path,commands}=generateMazeRoute(dim,mode,level,rng,presentation,previousPath),onPath=new Set(path),count=mazeCellCount(dim),assigned:T[]=[];
 const choose=(pool:T[],n:number,correct:boolean)=>select?select(pool,n,correct):pickUniqueMaterial(pool,n,itemKey,rng);
 const correctCount=mode==='arrows'?count-1:path.length-1,incorrectCount=count-1-correctCount;
 const pools=[choose(yes,correctCount,true),choose(no,incorrectCount,false)];
 const cells=Array.from({length:count},(_,i)=>{
  const allowed=mode==='arrows'||onPath.has(i),pool=allowed?pools[0]:pools[1];
  if(i===0){assigned[i]=yes[0];return {item:yes[0],allowed}}
  const neighbors=assigned.flatMap((v,n)=>n>0&&adjacent(i,n,dim,true)?[itemKey(v)]:[]);
  let options=pool.map((item,index)=>({item,index})).filter(({item})=>!neighbors.includes(itemKey(item)));
  if(!options.length)options=pool.map((item,index)=>({item,index})).filter(({item})=>!assigned.some((v,n)=>n>0&&adjacent(i,n,dim)&&itemKey(v)===itemKey(item)));
  if(!options.length)options=pool.map((item,index)=>({item,index}));
  const {item,index}=options[Math.floor(rng()*options.length)];pool.splice(index,1);assigned[i]=item;
  return {item,allowed};
 });
 // A two-label pool is a bipartite coloring problem, not a random swap problem.
 // Preserve the requested multiset exactly. Each connected component may be flipped independently.
 for(const allowed of [true,false]){
  const slots=cells.flatMap((c,i)=>i>0&&c.allowed===allowed?[i]:[]);
  const labels=[...new Map(slots.map(i=>[itemKey(cells[i].item),cells[i].item])).values()];
  if(labels.length!==2)continue;
  const first=itemKey(labels[0]),required=slots.filter(i=>itemKey(cells[i].item)===first).length;
  const pending=new Set(slots),parts:number[][][]=[];
  while(pending.size){
   const start=pending.values().next().value!,queue=[start],sides:number[][]=[[],[]];pending.delete(start);
   for(let j=0;j<queue.length;j++){
    const at=queue[j],parity=(Math.floor(at/dim.columns)+at%dim.columns)%2;sides[parity].push(at);
    for(const n of pending)if(adjacent(at,n,dim)){pending.delete(n);queue.push(n)}
   }
   parts.push(sides);
  }
  let choices=new Map<number,number[]>([[0,[]]]);
  for(const part of parts){
   const next=new Map<number,number[]>();
   for(const [total,flips] of choices)for(const side of shuffled([0,1],rng)){
    const n=total+part[side].length;if(n<=required&&!next.has(n))next.set(n,[...flips,side]);
   }
   choices=next;
  }
  const exact=choices.get(required);
  if(exact)parts.forEach((part,i)=>part.forEach((side,j)=>side.forEach(at=>{cells[at].item=labels[Number(j!==exact[i])]})));
 }
 // Repair avoidable side-adjacent repeats with swaps inside the same answer pool.
 for(let pass=0;pass<6;pass++)for(let i=1;i<count;i++){
  const conflicts=(at:number,item:T,skip=-1)=>cells.reduce((n,c,j)=>n+Number(j>0&&j!==skip&&adjacent(at,j,dim)&&itemKey(c.item)===itemKey(item)),0);
  if(!conflicts(i,cells[i].item))continue;
  for(let j=1;j<count;j++){if(i===j||cells[i].allowed!==cells[j].allowed||itemKey(cells[i].item)===itemKey(cells[j].item))continue;
   if(conflicts(i,cells[j].item,j)+conflicts(j,cells[i].item,i)<conflicts(i,cells[i].item,j)+conflicts(j,cells[j].item,i)){[cells[i].item,cells[j].item]=[cells[j].item,cells[i].item];break}
  }
 }

 return {...dim,count,path,cells,commands};
}

export type MazeProgress={current:number;visited:number[];command:number;errors:number;started:boolean;finished:boolean};
export const initialMaze=():MazeProgress=>({current:0,visited:[0],command:0,errors:0,started:true,finished:false});
export function moveMaze<T>(board:MazeBoard<T>,state:MazeProgress,target:number,mode:MazeMode):{state:MazeProgress;correct:boolean}{
 if(state.finished)return {state,correct:false};
 const goal=board.path.at(-1)??0,command=board.commands[state.command];
 const commandCells=mode==='arrows'?(command?.cells||[]):[target],uniqueStep=new Set(commandCells).size===commandCells.length&&commandCells.every(cell=>!state.visited.includes(cell));
 const strictRoute=!!command&&command.cells.length===command.steps&&command.cells.at(-1)===command.target&&command.cells.every((cell,i)=>{
  const from=i?command.cells[i-1]:state.current;
  return adjacent(from,cell,board,/[↖↗↙↘]/.test(command.direction))&&direction(from,cell,board.columns)===command.direction&&board.cells[cell]?.allowed===true;
 });
 const correct=state.started&&strictRoute&&uniqueStep&&!state.visited.includes(target)&&target===command?.target&&(mode==='arrows'||adjacent(state.current,target,board)&&board.cells[target]?.allowed===true);
 if(!correct)return {state:{...state,errors:state.errors+1},correct:false};
 const visited=[...state.visited,...(mode==='arrows'?command.cells:[target])],finished=target===goal;
 return {state:{...state,current:target,visited,command:state.command+1,finished},correct:true};
}
export function mazePosition(index:number,columns:number,vertical:boolean){const row=Math.floor(index/columns),column=index%columns;return vertical?{row:column,column:row}:{row,column}}
export function mazeCellBoxes(dim:MazeDimensions,vertical:boolean,boardWidth:number,boardHeight:number,gap=2){
 const columns=vertical?dim.rows:dim.columns,rows=vertical?dim.columns:dim.rows;
 const width=Math.max(0,(boardWidth-gap*(columns-1))/columns);
 const height=Math.max(0,(boardHeight-gap*(rows-1))/rows);
 return Array.from({length:mazeCellCount(dim)},(_,index)=>{
  const {row,column}=mazePosition(index,dim.columns,vertical);
  return {row,column,style:{left:column*(width+gap),top:row*(height+gap),width,height}};
 });
}
export function mazeDirection(value:Direction,vertical:boolean):Direction{return vertical?({'↑':'←','→':'↓','↓':'→','←':'↑','↖':'↖','↗':'↙','↘':'↘','↙':'↗'} as const)[value]:value}
export function mazeDirectionLabel(value:Direction,display:MazeDirectionDisplay):string{if(display==='arrows')return value;return ({'↑':'В','↓':'Н','←':'Л','→':'П','↖':'ЛВ','↗':'ПВ','↙':'ЛН','↘':'ПН'} as Record<Direction,string>)[value]}
