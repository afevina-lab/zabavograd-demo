export type MazeMode='rule'|'arrows';
export type MazeLayout='auto'|'horizontal'|'vertical';
export type MazeArrowPresentation='sequential'|'counted'|'diagonal';
export type MazeDirectionDisplay='arrows'|'letters';
export const MAZE_CELL_RANGES:readonly [number,number][]=[[12,12],[15,23],[24,32],[33,41],[42,50]];
export const MAZE_CELL_DEFAULTS=[12,19,28,37,46] as const;
export type Direction='↑'|'↓'|'←'|'→'|'↖'|'↗'|'↙'|'↘';
export type MazeDimensions={columns:number;rows:number;count?:number};
export function mazeCellCount(dim:MazeDimensions){return Math.max(1,Math.min(dim.columns*dim.rows,dim.count??dim.columns*dim.rows))}
export type MazeCommand={direction:Direction;steps:number;target:number;cells:number[]};
export type MazeBoard<T>=MazeDimensions&{path:number[];cells:{item:T;allowed:boolean}[];commands:MazeCommand[]};
export function mazeDimensions(level:number,count?:number,maxColumns=10,vertical=false):MazeDimensions{const i=Math.max(0,Math.min(4,Math.round(level)-1));if(count===undefined)return {columns:[3,4,5,6,7][i],rows:[3,3,4,4,5][i]};const [min,max]=MAZE_CELL_RANGES[i],cells=Math.max(min,Math.min(max,Math.round(count))),side=Math.ceil(Math.sqrt(cells*1.1)),across=Math.max(3,Math.min(Math.max(3,maxColumns),side)),columns=vertical?Math.ceil(cells/across):across,rows=vertical?across:Math.ceil(cells/across);return {columns,rows,count:cells}}
export function adjacent(a:number,b:number,dim:MazeDimensions,diagonal=false){const {columns}=dim,y=Math.abs(Math.floor(a/columns)-Math.floor(b/columns)),x=Math.abs(a%columns-b%columns),count=mazeCellCount(dim);return a>=0&&b>=0&&a<count&&b<count&&(diagonal?Math.max(x,y)===1:x+y===1)}
export function direction(a:number,b:number,columns:number):Direction{const y=Math.sign(Math.floor(b/columns)-Math.floor(a/columns)),x=Math.sign(b%columns-a%columns);return y<0?(x<0?'↖':x>0?'↗':'↑'):y>0?(x<0?'↙':x>0?'↘':'↓'):x>0?'→':'←'}
function shortestPath(dim:MazeDimensions,diagonal=false){const count=mazeCellCount(dim),goal=count-1,parent=new Map<number,number>([[0,-1]]),queue=[0];while(queue.length&&!parent.has(goal)){const at=queue.shift()!;for(let n=0;n<count;n++)if(!parent.has(n)&&adjacent(at,n,dim,diagonal)){parent.set(n,at);queue.push(n)}}if(!parent.has(goal))return [0,goal];const path:number[]=[];for(let at=goal;at>=0;at=parent.get(at)??-1)path.push(at);return path.reverse()}
/** Every route starts at the top left and ends at the bottom right. */
export function mazePath(dim:MazeDimensions,diagonal=false,rng=Math.random):number[]{
 const {columns,rows}=dim,count=mazeCellCount(dim);if(!Number.isInteger(columns)||!Number.isInteger(rows)||columns<3||columns>20||rows<3||rows>20)throw Error('Недопустимый размер поля.');
 const goal=count-1,route=[0],seen=new Set(route);let budget=Math.max(4000,count*100);
 const minimumMoves=Math.ceil(count*.5),visit=(at:number):boolean=>{if(at===goal)return route.length>=minimumMoves;if(--budget<=0)return false;
  const choices=Array.from({length:count},(_,n)=>n).filter(n=>adjacent(at,n,dim,diagonal)&&!seen.has(n)&&route.every(previous=>previous===at||!adjacent(previous,n,dim,diagonal))).map(n=>({n,key:rng()})).sort((a,b)=>a.key-b.key);
  for(const {n}of choices){seen.add(n);route.push(n);if(visit(n))return true;route.pop();seen.delete(n)}return false;
 };
 return visit(0)?route:shortestPath(dim,diagonal);
}
export function mazeCommands(path:number[],columns:number,level:number,presentation?:MazeArrowPresentation):MazeCommand[]{
 const result:MazeCommand[]=[],numbered=presentation?presentation!=='sequential':level>=3;
 for(let i=1;i<path.length;){const d=direction(path[i-1],path[i],columns),cells=[path[i++]];while(numbered&&i<path.length&&cells.length<4&&direction(path[i-1],path[i],columns)===d)cells.push(path[i++]);result.push({direction:d,steps:cells.length,target:cells.at(-1)!,cells})}return result;
}
export function createMaze<T>(dim:MazeDimensions,positive:T[],negative:T[],mode:MazeMode,level=1,rng=Math.random,presentation?:MazeArrowPresentation):MazeBoard<T>{
 if(!positive.length)throw Error('Нет подходящего материала. Измените учебную задачу.');
 if(mode==='rule'&&!negative.length)throw Error('Нужны подходящие и неподходящие карточки. Уточните правило или выберите режим со стрелками.');
 const diagonal=mode==='arrows'&&(presentation?presentation==='diagonal':level>=4),path=mazePath(dim,diagonal,rng),onPath=new Set(path),count=mazeCellCount(dim),assigned:T[]=[];
 const key=(item:T)=>{const v=item as any;return v?.id??v?.text??String(item)};
 const cells=Array.from({length:count},(_,i)=>{const pool=mode==='rule'&&!onPath.has(i)?negative:positive,neighbors=assigned.flatMap((v,n)=>adjacent(i,n,dim,diagonal)?[key(v)]:[]),options=pool.filter(item=>!neighbors.includes(key(item))),item=options[Math.min(options.length-1,Math.floor(rng()*options.length))]??pool[Math.min(pool.length-1,Math.floor(rng()*pool.length))];assigned[i]=item;return {item,allowed:mode==='arrows'||onPath.has(i)}});
 return {...dim,count,path,cells,commands:mazeCommands(path,dim.columns,level,presentation)};
}
export type MazeProgress={current:number;visited:number[];command:number;errors:number;started:boolean;finished:boolean};
export const initialMaze=():MazeProgress=>({current:0,visited:[0],command:0,errors:0,started:true,finished:false});
export function moveMaze<T>(board:MazeBoard<T>,state:MazeProgress,target:number,mode:MazeMode):{state:MazeProgress;correct:boolean}{
 if(state.finished)return {state,correct:false};
 const goal=mazeCellCount(board)-1,command=board.commands[state.command];
 const correct=state.started&&(mode==='arrows'?target===command?.target:target===board.path[state.command+1]&&adjacent(state.current,target,board)&&board.cells[target]?.allowed===true);
 if(!correct)return {state:{...state,errors:state.errors+1},correct:false};
 const visited=[...state.visited,...(mode==='arrows'?command.cells:[target])],finished=target===goal;
 return {state:{...state,current:target,visited,command:state.command+1,finished},correct:true};
}
/** Convert logical grid coordinates to the vertical presentation when needed. */
export function mazePosition(index:number,columns:number,vertical:boolean){const row=Math.floor(index/columns),column=index%columns;return vertical?{row:column,column:row}:{row,column}}
export function mazeDirection(value:Direction,vertical:boolean):Direction{return vertical?({'↑':'←','→':'↓','↓':'→','←':'↑','↖':'↖','↗':'↙','↘':'↘','↙':'↗'} as const)[value]:value}
export function mazeDirectionLabel(value:Direction,display:MazeDirectionDisplay):string{if(display==='arrows')return value;return ({'↑':'В','↓':'Н','←':'Л','→':'П','↖':'ЛВ','↗':'ПВ','↙':'ЛН','↘':'ПН'} as Record<Direction,string>)[value]}
