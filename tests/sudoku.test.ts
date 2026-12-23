import {test} from 'node:test';
import assert from 'node:assert/strict';
import {boardGrid} from '../src/phaser/boardGeometry.ts';
import {canPlaceSudoku,findSudokuLastGap,generateSudoku,isSudokuComplete,solveSudokuByLastGaps,sudokuBoxes,type SudokuDifficulty,type SudokuSize} from '../src/sudoku.ts';
function seeded(seed:number){let value=seed>>>0;return ()=>{value=(value*1664525+1013904223)>>>0;return value/4294967296;};}
const sizes:SudokuSize[]=[3,4,6,9],difficulties:SudokuDifficulty[]=['easy','medium','hard'];
test('scene grid covers every Sudoku board size without gaps',()=>{
 for(const size of sizes){
  const width=317,height=313;
  const cell=boardGrid(width,height,size,size);
  for(let row=0;row<size;row++)for(let column=0;column<size;column++){
   const {left,top,width,height}=cell(row,column);
   if(column)assert(Math.abs(left-cell(row,column-1).left-width)<1e-8);
   if(row)assert(Math.abs(top-cell(row-1,column).top-height)<1e-8);
  }
  const last=cell(size-1,size-1);
  assert(Math.abs(last.left+last.width-width)<1e-8);
  assert(Math.abs(last.top+last.height-height)<1e-8);
 }
});
const expectedBlanks:Record<SudokuSize,Record<SudokuDifficulty,number>>={3:{easy:1,medium:2,hard:3},4:{easy:2,medium:5,hard:8},6:{easy:5,medium:9,hard:13},9:{easy:8,medium:14,hard:21}};
test('3x3 is a row and column mini-sudoku without artificial inner boxes',()=>{
 assert.equal(sudokuBoxes(3),null);
 const grid=[[1,2,3],[2,3,1],[3,1,0]];
 assert(findSudokuLastGap(grid,3));
 assert.equal(findSudokuLastGap(grid,3)?.value,2);
 assert.equal(canPlaceSudoku(grid,3,2,2,2),true);
});
test('last-gap detection only gives an answer when a row, column, or box has one blank',()=>{
 const grid=[[1,2,0,4],[3,0,1,2],[0,4,2,3],[2,3,4,1]];
 assert.deepEqual(findSudokuLastGap(grid,4),{row:0,column:2,value:3,unit:'строке 1'});
 const twoGaps=[[0,0,3,4],[0,0,1,2],[4,1,2,3],[2,3,4,1]];
 assert.equal(findSudokuLastGap(twoGaps,4),null);
});
for(const size of sizes)for(const difficulty of difficulties)test(`generated ${size}x${size} ${difficulty} puzzle is unique and solvable by last gaps`,()=>{
 const puzzle=generateSudoku(size,difficulty,seeded(size*100+difficulties.indexOf(difficulty)+1));
 const result=solveSudokuByLastGaps(puzzle.grid,size);
 const blanks=puzzle.grid.flat().filter(value=>value===0).length;
 assert(result.solved);
 assert.deepEqual(result.grid,puzzle.solution);
 assert(result.steps>0);
 assert.equal(blanks,expectedBlanks[size][difficulty]);
 assert(isSudokuComplete(result.grid,puzzle.solution));
 for(let row=0;row<size;row++)assert.equal(new Set(puzzle.solution[row]).size,size);
 for(let column=0;column<size;column++)assert.equal(new Set(puzzle.solution.map(row=>row[column])).size,size);
 if(size!==3){const box=sudokuBoxes(size)!;for(let top=0;top<size;top+=box.rows)for(let left=0;left<size;left+=box.columns){const values:number[]=[];for(let row=top;row<top+box.rows;row++)for(let column=left;column<left+box.columns;column++)values.push(puzzle.solution[row][column]);assert.equal(new Set(values).size,size);}}
});
