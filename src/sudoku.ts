export type SudokuSize=3|4|6|9;
export type SudokuDifficulty='easy'|'medium'|'hard';
export type SudokuMove={row:number;column:number;value:number;unit:string};
export type SudokuPuzzle={size:SudokuSize;grid:number[][];solution:number[][];difficulty:SudokuDifficulty};

export function sudokuBoxes(size:SudokuSize){
 if(size===3)return null;
 if(size===4)return {rows:2,columns:2};
 if(size===6)return {rows:2,columns:3};
 return {rows:3,columns:3};
}
const shuffled=<T,>(values:T[],rng:()=>number)=>{
 const result=[...values];
 for(let i=result.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
 return result;
};
function units(size:SudokuSize){
 const result:{cells:[number,number][];label:string}[]=[];
 for(let row=0;row<size;row++)result.push({cells:Array.from({length:size},(_,column)=>[row,column]),label:`строке ${row+1}`});
 for(let column=0;column<size;column++)result.push({cells:Array.from({length:size},(_,row)=>[row,column]),label:`столбце ${column+1}`});
 const box=sudokuBoxes(size);
 if(box)for(let top=0;top<size;top+=box.rows)for(let left=0;left<size;left+=box.columns){
  const index=(top/box.rows)*(size/box.columns)+left/box.columns+1;
  const cells:[number,number][]=[];
  for(let row=top;row<top+box.rows;row++)for(let column=left;column<left+box.columns;column++)cells.push([row,column]);
  result.push({cells,label:`блоке ${index}`});
 }
 return result;
}
export function canPlaceSudoku(grid:number[][],size:SudokuSize,row:number,column:number,value:number){
 if(value<1||value>size)return false;
 for(let i=0;i<size;i++)if(i!==column&&grid[row][i]===value)return false;
 for(let i=0;i<size;i++)if(i!==row&&grid[i][column]===value)return false;
 const box=sudokuBoxes(size);
 if(box){const top=Math.floor(row/box.rows)*box.rows,left=Math.floor(column/box.columns)*box.columns;
  for(let r=top;r<top+box.rows;r++)for(let c=left;c<left+box.columns;c++)if((r!==row||c!==column)&&grid[r][c]===value)return false;
 }
 return true;
}
/** One permitted teaching move: a row, column, or box with exactly one empty cell. */
export function findSudokuLastGap(grid:number[][],size:SudokuSize):SudokuMove|null{
 for(const unit of units(size)){
  const empty=unit.cells.filter(([row,column])=>grid[row][column]===0);
  if(empty.length!==1)continue;
  const [row,column]=empty[0];
  const used=new Set(unit.cells.map(([r,c])=>grid[r][c]).filter(Boolean));
  const missing=Array.from({length:size},(_,i)=>i+1).find(value=>!used.has(value));
  if(missing!==undefined&&canPlaceSudoku(grid,size,row,column,missing))return {row,column,value:missing,unit:unit.label};
 }
 return null;
}
export function solveSudokuByLastGaps(source:number[][],size:SudokuSize){
 const grid=source.map(row=>[...row]);let steps=0;
 while(true){
  const move=findSudokuLastGap(grid,size);
  if(!move)return {solved:grid.every(row=>row.every(Boolean)),grid,steps};
  grid[move.row][move.column]=move.value;steps++;
 }
}
function countSolutions(source:number[][],size:SudokuSize,limit=2){
 const grid=source.map(row=>[...row]);let count=0;
 const visit=():void=>{
  if(count>=limit)return;
  let best:[number,number,number[]]|null=null;
  for(let row=0;row<size;row++)for(let column=0;column<size;column++)if(!grid[row][column]){
   const candidates=Array.from({length:size},(_,i)=>i+1).filter(value=>canPlaceSudoku(grid,size,row,column,value));
   if(!candidates.length)return;
   if(!best||candidates.length<best[2].length)best=[row,column,candidates];
   if(candidates.length===1)break;
  }
  if(!best){count++;return;}
  const [row,column,candidates]=best;
  for(const value of candidates){grid[row][column]=value;visit();grid[row][column]=0;if(count>=limit)return;}
 };
 visit();return count;
}
function solvedGrid(size:SudokuSize,rng:()=>number){
 const values=shuffled(Array.from({length:size},(_,i)=>i+1),rng);
 const box=sudokuBoxes(size);
 if(!box)return Array.from({length:size},(_,row)=>Array.from({length:size},(_,column)=>values[(row+column)%size]));
 const shuffleBands=shuffled(Array.from({length:size/box.rows},(_,i)=>i),rng);
 const rows=shuffleBands.flatMap(band=>shuffled(Array.from({length:box.rows},(_,i)=>band*box.rows+i),rng));
 const shuffleStacks=shuffled(Array.from({length:size/box.columns},(_,i)=>i),rng);
 const columns=shuffleStacks.flatMap(stack=>shuffled(Array.from({length:box.columns},(_,i)=>stack*box.columns+i),rng));
 return rows.map(row=>columns.map(column=>values[(row*box.columns+Math.floor(row/box.rows)+column)%size]));
}
const blankTargets:Record<SudokuSize,Record<SudokuDifficulty,number>>={
 3:{easy:1,medium:2,hard:3},4:{easy:2,medium:5,hard:8},6:{easy:5,medium:9,hard:13},9:{easy:8,medium:14,hard:21}
};
/** The hardest setting maximizes removals while every next answer remains a last gap. */
export function generateSudoku(size:SudokuSize,difficulty:SudokuDifficulty,rng=Math.random):SudokuPuzzle{
 const target=blankTargets[size][difficulty];let best:SudokuPuzzle|null=null;let bestDistance=Infinity;
 for(let attempt=0;attempt<12;attempt++){
  const solution=solvedGrid(size,rng),grid=solution.map(row=>[...row]);
  let blanks=0;
  for(const [row,column] of shuffled(Array.from({length:size*size},(_,i)=>[Math.floor(i/size),i%size] as [number,number]),rng)){
   if(blanks>=target)break;
   const value=grid[row][column];grid[row][column]=0;
   if(solveSudokuByLastGaps(grid,size).solved&&countSolutions(grid,size)===1)blanks++;
   else grid[row][column]=value;
  }
  const distance=Math.abs(target-blanks);
  if(distance<bestDistance){bestDistance=distance;best={size,grid,solution,difficulty};}
  if(blanks>=target)break;
 }
 if(!best||best.grid.every(row=>row.every(Boolean)))throw Error('Не удалось создать детское судоку.');
 return best;
}
export function isSudokuComplete(grid:number[][],solution:number[][]){return grid.every((row,r)=>row.every((value,c)=>value===solution[r][c]));}
