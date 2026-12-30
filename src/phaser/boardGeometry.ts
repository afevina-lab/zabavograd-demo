import {sudokuBoxes,type SudokuSize} from '../sudoku.ts';
import {BOARD_METRICS} from '../visual/foundation/geometry.ts';
import {cardGap,fittedGridGeometry} from '../visual/games/geometry.ts';

/** Rectangles in scene coordinates, measured against the allocated board area. */
export function boardRectContains(rect:{left:number;top:number;width:number;height:number},x:number,y:number){
 return x>=rect.left&&x<rect.left+rect.width&&y>=rect.top&&y<rect.top+rect.height;
}
export function clientToBoard(rect:{left:number;top:number;width:number;height:number},width:number,height:number,x:number,y:number){
 return {x:(x-rect.left)*width/(rect.width||1),y:(y-rect.top)*height/(rect.height||1)};
}

export function sortingBankLayout(count:number,width:number,height:number,singleRow=false,aspectRatio=1){
 const boardPadding=12,bankPadding=8;
 const availableWidth=width-2*(boardPadding+bankPadding);
 const availableHeight=height*(height<400?.28:.45)-2*bankPadding;
 const rowHeight=Math.min(180,availableHeight);
 const rowCardSize=Math.max(BOARD_METRICS.bankMinimum,rowHeight*aspectRatio);
 const rowGap=cardGap(rowCardSize);
 const capacity=Math.max(1,Math.floor((availableWidth+rowGap)/(rowCardSize+rowGap)));
 const visibleCount=singleRow?Math.min(count,capacity):count;
 const grid=fittedGridGeometry(visibleCount,availableWidth,singleRow?rowHeight:availableHeight,360,false,aspectRatio);
 const rows=grid.lengths.length;
 const bankHeight=rows*grid.height+Math.max(0,rows-1)*grid.gap+2*bankPadding;
 return {grid,visibleCount,boardPadding,bankPadding,bankHeight};
}

export function boardGrid(width:number,height:number,columns:number,rows:number,gap=0){
 const cellWidth=Math.max(0,(width-gap*(columns-1))/columns);
 const cellHeight=Math.max(0,(height-gap*(rows-1))/rows);
 return (row:number,column:number)=>({
  left:column*(cellWidth+gap),
  top:row*(cellHeight+gap),
  width:cellWidth,
  height:cellHeight
 });
}

/** Sudoku separators use the trailing edges of the cells used for input. */
export function sudokuGridLines(cell:ReturnType<typeof boardGrid>,size:SudokuSize){
 const box=sudokuBoxes(size),edge=cell(size-1,size-1);
 const width=edge.left+edge.width,height=edge.top+edge.height;
 return Array.from({length:size},(_,index)=>{
  const column=cell(0,index),row=cell(index,0);
  const blockColumn=box!==null&&(index+1)%box.columns===0;
  const blockRow=box!==null&&(index+1)%box.rows===0;
  const columnWidth=Math.min(column.width,blockColumn?3:1);
  const rowHeight=Math.min(row.height,blockRow?3:1);
  return [
   {x:column.left+column.width-columnWidth,y:0,width:columnWidth,height,alpha:blockColumn?1:.65},
   {x:0,y:row.top+row.height-rowHeight,width,height:rowHeight,alpha:blockRow?1:.65}
  ];
 }).flat();
}

/** Project the normalized conveyor position into the measured track. */
export function conveyorTrackLayout(width:number,height:number){
 const size=Math.max(0,Math.min(Math.max(96,Math.min(width*.22,280)),height*.85));
 const top=(height-size)/2;
 return {cardAt:(position:number)=>({left:width*position-size/2,top,width:size,height:size})};
}

export function transformationSceneLayout(width:number,height:number){
 const centered=(outerWidth:number,outerHeight:number,width:number,height:number)=>({
  left:(outerWidth-width)/2,top:(outerHeight-height)/2,width,height
 });
 const chamberWidth=Math.min(width,height*4/3),chamberHeight=chamberWidth*3/4;
 const chamber=centered(width,height,chamberWidth,chamberHeight);
 return (programmatic:boolean,scale:number)=>{
  const content=programmatic?centered(chamberWidth,chamberHeight,chamberWidth*.8,chamberHeight*.8):{
   left:chamberWidth*.16,top:chamberHeight*.25,width:chamberWidth*.68,height:chamberHeight*.56
  };
  const object=centered(content.width,content.height,content.width*.75*scale,content.height*.9*scale);
  return {chamber,content,object};
 };
}

/** Place the fixed prompt and answer slots within one measured matching cell. */
export function matchingGroupLayout(width:number,height:number,responseCount:number,wordAnchor:boolean,wordResponses:boolean,riddle:boolean,pictureBank:boolean){
 const columns=wordResponses?1:Math.max(1,Math.min(2,responseCount));
 const rows=Math.ceil(responseCount/columns),gap=8,padding=8,sectionGap=12;
 const innerWidth=Math.max(1,width-2*padding),innerHeight=Math.max(1,height-2*padding);
 const rowSpace=Math.max(1,innerHeight-sectionGap-gap*Math.max(0,rows-1));
 const availableHeight=rowSpace/(rows+1);
 const size=Math.max(1,Math.min((innerWidth-gap*(columns-1))/columns,availableHeight));
 const anchorWidth=riddle?innerWidth:wordAnchor?Math.min(240,innerWidth):size;
 const anchorHeight=riddle?Math.max(1,rowSpace*.55):wordAnchor?Math.max(1,Math.min(48,availableHeight)):size;
 const responseHeight=riddle?Math.min(innerWidth,Math.max(1,rowSpace-anchorHeight)):wordResponses?Math.max(1,Math.min(48,availableHeight)):size;
 const responseWidth=riddle&&pictureBank?responseHeight:wordResponses?Math.min(240,innerWidth):riddle?anchorWidth:size;
 return {columns,gap,padding,sectionGap,anchorWidth,anchorHeight,responseWidth,responseHeight,responseGridWidth:columns*responseWidth+gap*(columns-1)};
}
