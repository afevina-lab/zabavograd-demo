export type MazeMode='rule'|'arrows';
export type Direction='↑'|'↓'|'←'|'→'|'↖'|'↗'|'↙'|'↘';
export type MazeCommand={direction:Direction;steps:number;target:number;cells:number[]};
export type MazeBoard<T>={size:number;path:number[];cells:{item:T;allowed:boolean}[];commands:MazeCommand[]};
export function mazeSize(level:number){return [3,3,4,5,6][Math.max(0,Math.min(4,Math.round(level)-1))]}
export function adjacent(a:number,b:number,size:number,diagonal=false){const y=Math.abs(Math.floor(a/size)-Math.floor(b/size)),x=Math.abs(a%size-b%size);return a>=0&&b>=0&&a<size*size&&b<size*size&&(diagonal?Math.max(x,y)===1:x+y===1)}
export function direction(a:number,b:number,size:number):Direction{const y=Math.sign(Math.floor(b/size)-Math.floor(a/size)),x=Math.sign(b%size-a%size);return y<0?(x<0?'↖':x>0?'↗':'↑'):y>0?(x<0?'↙':x>0?'↘':'↓'):x>0?'→':'←'}
/** A bounded DFS constructs a continuous, self-avoiding route. */
export function mazePath(size:number,diagonal=false,rng=Math.random):number[]{
 if(!Number.isInteger(size)||size<3||size>6)throw Error('Размер поля — от 3 до 6.');
 const row=Math.min(size-1,Math.floor(rng()*size)),start=row*size,goal=(size-1-row)*size+size-1;
 const route=[start],seen=new Set(route);let budget=4000;
 const visit=(at:number):boolean=>{if(at===goal)return true;if(--budget<=0)return false;
  const choices=Array.from({length:size*size},(_,n)=>n).filter(n=>adjacent(at,n,size,diagonal)&&!seen.has(n)).map(n=>({n,key:rng()})).sort((a,b)=>a.key-b.key);
  for(const {n}of choices){seen.add(n);route.push(n);if(visit(n))return true;route.pop();seen.delete(n)}return false;
 };
 if(visit(start))return route;
 const fallback=[start];let at=start;while(Math.floor(at/size)!==Math.floor(goal/size)){at+=Math.floor(at/size)<Math.floor(goal/size)?size:-size;fallback.push(at)}while(at!==goal)fallback.push(++at);return fallback;
}
export function mazeCommands(path:number[],size:number,level:number):MazeCommand[]{
 const result:MazeCommand[]=[{direction:'→',steps:1,target:path[0],cells:[path[0]]}];
 for(let i=1;i<path.length;){const d=direction(path[i-1],path[i],size),cells=[path[i++]];while(level>=3&&i<path.length&&cells.length<4&&direction(path[i-1],path[i],size)===d)cells.push(path[i++]);result.push({direction:d,steps:cells.length,target:cells.at(-1)!,cells})}
 result.push({direction:'→',steps:1,target:size*size,cells:[]});return result;
}
export function createMaze<T>(size:number,positive:T[],negative:T[],mode:MazeMode,level=1,rng=Math.random):MazeBoard<T>{
 if(!positive.length)throw Error('Нет подходящего материала. Измените учебную задачу.');
 if(mode==='rule'&&!negative.length)throw Error('Нужны подходящие и неподходящие карточки. Уточните правило или выберите режим со стрелками.');
 let path=mazePath(size,mode==='arrows'&&level>=4,rng);
 if(mode==='rule'&&path.length===size*size){const goal=path.at(-1)!;let at=path[0];path=[at];while(Math.floor(at/size)!==Math.floor(goal/size)){at+=Math.floor(at/size)<Math.floor(goal/size)?size:-size;path.push(at)}while(at!==goal)path.push(++at)}
 const onPath=new Set(path),choose=(pool:T[])=>pool[Math.min(pool.length-1,Math.floor(rng()*pool.length))];
 const cells=Array.from({length:size*size},(_,i)=>({item:choose(mode==='rule'&&!onPath.has(i)?negative:positive),allowed:mode==='arrows'||onPath.has(i)}));
 return {size,path,cells,commands:mazeCommands(path,size,level)};
}
export type MazeProgress={current:number;visited:number[];command:number;errors:number;finished:boolean};
export const initialMaze=():MazeProgress=>({current:-1,visited:[],command:0,errors:0,finished:false});
export function moveMaze<T>(board:MazeBoard<T>,state:MazeProgress,target:number,mode:MazeMode):{state:MazeProgress;correct:boolean}{
 if(state.finished)return {state,correct:false};
 const exit=target===board.cells.length,command=board.commands[state.command];
 const neighbor=state.current<0?target===board.path[0]:exit?state.current===board.path.at(-1):adjacent(state.current,target,board.size);
 const correct=mode==='arrows'?target===command?.target:neighbor&&(exit||board.cells[target]?.allowed===true);
 if(!correct)return {state:{...state,errors:state.errors+1},correct:false};
 return {state:{...state,current:target,visited:exit?state.visited:[...state.visited,...(mode==='arrows'?command.cells:[target])],command:state.command+1,finished:exit},correct:true};
}

/** Rotate presentation clockwise; logical moves and saved progress stay unchanged. */
export function mazePosition(index:number,size:number,portrait:boolean){const row=Math.floor(index/size),column=index%size;return portrait?{row:column,column:size-1-row}:{row,column}}
export function mazeDirection(value:Direction,portrait:boolean):Direction{return portrait?({'↑':'→','→':'↓','↓':'←','←':'↑','↖':'↗','↗':'↘','↘':'↙','↙':'↖'} as const)[value]:value}
