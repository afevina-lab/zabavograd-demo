export type MazeMode='rule'|'arrows';
export type MazeLayout='auto'|'horizontal'|'vertical';
export type Direction='↑'|'↓'|'←'|'→'|'↖'|'↗'|'↙'|'↘';
export type MazeDimensions={columns:number;rows:number};
export type MazeCommand={direction:Direction;steps:number;target:number;cells:number[]};
export type MazeBoard<T>=MazeDimensions&{path:number[];cells:{item:T;allowed:boolean}[];commands:MazeCommand[]};
export function mazeDimensions(level:number):MazeDimensions{const i=Math.max(0,Math.min(4,Math.round(level)-1));return {columns:[3,4,5,6,7][i],rows:[3,3,4,4,5][i]}}
export function adjacent(a:number,b:number,{columns,rows}:MazeDimensions,diagonal=false){const y=Math.abs(Math.floor(a/columns)-Math.floor(b/columns)),x=Math.abs(a%columns-b%columns);return a>=0&&b>=0&&a<columns*rows&&b<columns*rows&&(diagonal?Math.max(x,y)===1:x+y===1)}
export function direction(a:number,b:number,columns:number):Direction{const y=Math.sign(Math.floor(b/columns)-Math.floor(a/columns)),x=Math.sign(b%columns-a%columns);return y<0?(x<0?'↖':x>0?'↗':'↑'):y>0?(x<0?'↙':x>0?'↘':'↓'):x>0?'→':'←'}
function directPath({columns,rows}:MazeDimensions){const path=[0];for(let x=1;x<columns;x++)path.push(x);for(let y=1;y<rows;y++)path.push(y*columns+columns-1);return path}
/** Every route starts at the top left and ends at the bottom right. */
export function mazePath(dim:MazeDimensions,diagonal=false,rng=Math.random):number[]{
 const {columns,rows}=dim;if(!Number.isInteger(columns)||!Number.isInteger(rows)||columns<3||columns>7||rows<3||rows>7)throw Error('Недопустимый размер поля.');
 const goal=columns*rows-1,route=[0],seen=new Set(route);let budget=4000;
 const visit=(at:number):boolean=>{if(at===goal)return true;if(--budget<=0)return false;
  const choices=Array.from({length:columns*rows},(_,n)=>n).filter(n=>adjacent(at,n,dim,diagonal)&&!seen.has(n)).map(n=>({n,key:rng()})).sort((a,b)=>a.key-b.key);
  for(const {n}of choices){seen.add(n);route.push(n);if(visit(n))return true;route.pop();seen.delete(n)}return false;
 };
 return visit(0)?route:directPath(dim);
}
export function mazeCommands(path:number[],columns:number,level:number):MazeCommand[]{
 const result:MazeCommand[]=[];
 for(let i=1;i<path.length;){const d=direction(path[i-1],path[i],columns),cells=[path[i++]];while(level>=3&&i<path.length&&cells.length<4&&direction(path[i-1],path[i],columns)===d)cells.push(path[i++]);result.push({direction:d,steps:cells.length,target:cells.at(-1)!,cells})}return result;
}
export function createMaze<T>(dim:MazeDimensions,positive:T[],negative:T[],mode:MazeMode,level=1,rng=Math.random):MazeBoard<T>{
 if(!positive.length)throw Error('Нет подходящего материала. Измените учебную задачу.');
 if(mode==='rule'&&!negative.length)throw Error('Нужны подходящие и неподходящие карточки. Уточните правило или выберите режим со стрелками.');
 let path=mazePath(dim,mode==='arrows'&&level>=4,rng);if(mode==='rule'&&path.length===dim.columns*dim.rows)path=directPath(dim);
 const onPath=new Set(path),choose=(pool:T[])=>pool[Math.min(pool.length-1,Math.floor(rng()*pool.length))];
 const cells=Array.from({length:dim.columns*dim.rows},(_,i)=>({item:choose(mode==='rule'&&!onPath.has(i)?negative:positive),allowed:mode==='arrows'||onPath.has(i)}));
 return {...dim,path,cells,commands:mazeCommands(path,dim.columns,level)};
}
export type MazeProgress={current:number;visited:number[];command:number;errors:number;started:boolean;finished:boolean};
export const initialMaze=():MazeProgress=>({current:0,visited:[0],command:0,errors:0,started:false,finished:false});
export function moveMaze<T>(board:MazeBoard<T>,state:MazeProgress,target:number,mode:MazeMode):{state:MazeProgress;correct:boolean}{
 if(state.finished)return {state,correct:false};
 const goal=board.cells.length-1;
 if(!state.started&&target===0)return {state:{...state,started:true},correct:true};
 if(state.started&&state.current===goal&&target===goal)return {state:{...state,finished:true},correct:true};
 const command=board.commands[state.command];
 const correct=state.started&&(mode==='arrows'?target===command?.target:adjacent(state.current,target,board)&&board.cells[target]?.allowed===true);
 if(!correct)return {state:{...state,errors:state.errors+1},correct:false};
 return {state:{...state,current:target,visited:[...state.visited,...(mode==='arrows'?command.cells:[target])],command:state.command+1},correct:true};
}
/** Transpose presentation: start and finish retain their opposite corners. */
export function mazePosition(index:number,columns:number,vertical:boolean){const row=Math.floor(index/columns),column=index%columns;return vertical?{row:column,column:row}:{row,column}}
export function mazeDirection(value:Direction,vertical:boolean):Direction{return vertical?({'↑':'←','→':'↓','↓':'→','←':'↑','↖':'↖','↗':'↙','↘':'↘','↙':'↗'} as const)[value]:value}
