export type MazeMode='rule'|'arrows';
export type MazeLayout='auto'|'horizontal'|'vertical';
export type MazeArrowPresentation='sequential'|'counted'|'diagonal';
export type MazeDirectionDisplay='arrows'|'letters';
export const MAZE_CELL_RANGES:readonly [number,number][]=[[12,12],[15,23],[24,32],[33,41],[42,50]];
export type Direction='↑'|'↓'|'←'|'→'|'↖'|'↗'|'↙'|'↘';
export type MazeDimensions={columns:number;rows:number;count?:number};
export function mazeCellCount(dim:MazeDimensions){return dim.columns*dim.rows}
export type MazeCommand={direction:Direction;steps:number;target:number;cells:number[]};
export type MazeBoard<T>=MazeDimensions&{path:number[];cells:{item:T;allowed:boolean}[];commands:MazeCommand[]};
const gridOptions=(level:number)=>{const [min,max]=MAZE_CELL_RANGES[Math.max(0,Math.min(4,Math.round(level)-1))],result:MazeDimensions[]=[];for(let rows=3;rows<=10;rows++)for(let columns=3;columns<=10;columns++){const count=rows*columns;if(count>=min&&count<=max&&columns>=rows)result.push({columns,rows,count})}return result};
export function mazeDimensions(level:number,width=1200,height=800,layout:MazeLayout='auto'):MazeDimensions{
 const vertical=layout==='vertical'||layout==='auto'&&height>width,options=gridOptions(level),candidates=options.length?options:[{columns:3,rows:4,count:12}];
 const availableWidth=Math.max(160,width-36),availableHeight=Math.max(160,height-220),gap=3;
 return candidates.map(dim=>{const columns=vertical?dim.rows:dim.columns,rows=vertical?dim.columns:dim.rows,cell=Math.min((availableWidth-gap*(columns-1))/columns,(availableHeight-gap*(rows-1))/rows);return {dim,cell}}).sort((a,b)=>b.cell-a.cell||(b.dim.count||0)-(a.dim.count||0))[0].dim;
}
export function adjacent(a:number,b:number,dim:MazeDimensions,diagonal=false){const {columns}=dim,y=Math.abs(Math.floor(a/columns)-Math.floor(b/columns)),x=Math.abs(a%columns-b%columns),count=mazeCellCount(dim);return a>=0&&b>=0&&a<count&&b<count&&(diagonal?Math.max(x,y)===1:x+y===1)}
export function direction(a:number,b:number,columns:number):Direction{const y=Math.sign(Math.floor(b/columns)-Math.floor(a/columns)),x=Math.sign(b%columns-a%columns);return y<0?(x<0?'↖':x>0?'↗':'↑'):y>0?(x<0?'↙':x>0?'↘':'↓'):x>0?'→':'←'}
/** A chord-free serpentine route traverses every other lane and reverses direction at each turn. */
function snakePath(dim:MazeDimensions,horizontal=true):number[]{
 const {columns,rows}=dim,count=mazeCellCount(dim),rowRoute:number[]=[],columnRoute:number[]=[];
 for(let r=0;r<rows;r+=2){const lane=Array.from({length:columns},(_,c)=>r*columns+c);if((r/2)%2)lane.reverse();rowRoute.push(...lane);if(r+1<rows)rowRoute.push((r+1)*columns+(lane.at(-1)!%columns))}
 for(let c=0;c<columns;c+=2){const lane=Array.from({length:rows},(_,r)=>r*columns+c);if((c/2)%2)lane.reverse();columnRoute.push(...lane);if(c+1<columns)columnRoute.push(lane.at(-1)!+1)}
 const route=horizontal?rowRoute:columnRoute;
 return route.filter((value,index)=>index===0||route[index-1]!==value).filter(value=>value>=0&&value<count);
}
function diagonalPath(dim:MazeDimensions,rng=Math.random,horizontal=true):number[]{
 const count=mazeCellCount(dim),goal=count-1,route=[0],seen=new Set(route);let budget=count*500;
 const minimumMoves=Math.ceil(count*.5);let diagonalMoves=0;
 const visit=(at:number):boolean=>{if(at===goal)return route.length-1>=minimumMoves&&diagonalMoves>0;if(--budget<=0)return false;
  const choices=Array.from({length:count},(_,n)=>n).filter(n=>adjacent(at,n,dim,true)&&!seen.has(n)).map(n=>({n,key:rng(),diagonal:Math.abs(Math.floor(n/dim.columns)-Math.floor(at/dim.columns))===1&&Math.abs(n%dim.columns-at%dim.columns)===1})).sort((a,b)=>a.key-b.key);
  for(const {n,diagonal}of choices){seen.add(n);route.push(n);if(diagonal)diagonalMoves++;if(visit(n))return true;if(diagonal)diagonalMoves--;route.pop();seen.delete(n)}return false;
 };
 return visit(0)?route:snakePath(dim,horizontal);
}
export function mazePath(dim:MazeDimensions,diagonal=false,rng=Math.random,horizontal=true):number[]{const {columns,rows}=dim;if(!Number.isInteger(columns)||!Number.isInteger(rows)||columns<3||columns>20||rows<3||rows>20)throw Error('Недопустимый размер поля.');return diagonal?diagonalPath(dim,rng,horizontal):snakePath(dim,horizontal)}
export function mazeRuleCardCounts(dim:MazeDimensions,horizontal=true){const path=mazePath(dim,false,Math.random,horizontal),count=mazeCellCount(dim);return {correct:Math.max(0,path.length-1),incorrect:count-path.length,moves:path.length-1,pathLength:path.length}}
export function mazeCommands(path:number[],columns:number,level:number,presentation?:MazeArrowPresentation):MazeCommand[]{
 const result:MazeCommand[]=[],numbered=presentation?presentation!=='sequential':level>=3;
 for(let i=1;i<path.length;){const d=direction(path[i-1],path[i],columns),cells=[path[i++]];while(numbered&&i<path.length&&cells.length<4&&direction(path[i-1],path[i],columns)===d)cells.push(path[i++]);result.push({direction:d,steps:cells.length,target:cells.at(-1)!,cells})}return result;
}
const itemKey=<T,>(item:T)=>{const v=item as any;return v?.id??v?.text??String(item)};
const shuffled=<T,>(items:T[],rng:()=>number)=>{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
export function createMaze<T>(dim:MazeDimensions,positive:T[],negative:T[],mode:MazeMode,level=1,rng=Math.random,presentation?:MazeArrowPresentation,horizontalRoute=true):MazeBoard<T>{
 if(!positive.length)throw Error('Нет подходящего материала. Измените учебную задачу.');
 if(mode==='rule'&&!negative.length)throw Error('Нужны подходящие и неподходящие карточки. Уточните правило или выберите режим со стрелками.');
 const diagonal=mode==='arrows'&&(presentation?presentation==='diagonal':level>=4),path=mazePath(dim,diagonal,rng,horizontalRoute),onPath=new Set(path),count=mazeCellCount(dim),used=new Set<string>(),pools=[shuffled(positive,rng),shuffled(negative,rng)],assigned:T[]=[];
 const cells=Array.from({length:count},(_,i)=>{const isPath=onPath.has(i),pool=mode==='rule'?(isPath?pools[0]:pools[1]):shuffled([...positive,...negative],rng);const neighbors=assigned.flatMap((v,n)=>adjacent(i,n,dim,diagonal)?[itemKey(v)]:[]);let options=pool.filter(item=>!used.has(itemKey(item))&&!neighbors.includes(itemKey(item)));if(!options.length)options=pool.filter(item=>!neighbors.includes(itemKey(item)));if(!options.length)options=pool;const item=(i===0?pool[0]:options[Math.min(options.length-1,Math.floor(rng()*options.length))]) as T;if(i!==0)used.add(itemKey(item));assigned[i]=item;return {item,allowed:mode==='arrows'||isPath}});
 return {...dim,count,path,cells,commands:mazeCommands(path,dim.columns,level,presentation)};
}
export type MazeProgress={current:number;visited:number[];command:number;errors:number;started:boolean;finished:boolean};
export const initialMaze=():MazeProgress=>({current:0,visited:[0],command:0,errors:0,started:true,finished:false});
export function moveMaze<T>(board:MazeBoard<T>,state:MazeProgress,target:number,mode:MazeMode):{state:MazeProgress;correct:boolean}{
 if(state.finished)return {state,correct:false};
 const goal=board.path.at(-1)??0,command=board.commands[state.command];
 const commandCells=mode==='arrows'?(command?.cells||[]):[target],uniqueStep=new Set(commandCells).size===commandCells.length&&commandCells.every(cell=>!state.visited.includes(cell));
 const correct=state.started&&uniqueStep&&!state.visited.includes(target)&&(mode==='arrows'?target===command?.target:target===board.path[state.command+1]&&adjacent(state.current,target,board)&&board.cells[target]?.allowed===true);
 if(!correct)return {state:{...state,errors:state.errors+1},correct:false};
 const visited=[...state.visited,...(mode==='arrows'?command.cells:[target])],finished=target===goal;
 return {state:{...state,current:target,visited,command:state.command+1,finished},correct:true};
}
export function mazePosition(index:number,columns:number,vertical:boolean){const row=Math.floor(index/columns),column=index%columns;return vertical?{row:column,column:row}:{row,column}}
export function mazeDirection(value:Direction,vertical:boolean):Direction{return vertical?({'↑':'←','→':'↓','↓':'→','←':'↑','↖':'↖','↗':'↙','↘':'↘','↙':'↗'} as const)[value]:value}
export function mazeDirectionLabel(value:Direction,display:MazeDirectionDisplay):string{if(display==='arrows')return value;return ({'↑':'В','↓':'Н','←':'Л','→':'П','↖':'ЛВ','↗':'ПВ','↙':'ЛН','↘':'ПН'} as Record<Direction,string>)[value]}
