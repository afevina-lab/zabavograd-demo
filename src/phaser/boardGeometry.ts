/** Rectangles in scene coordinates, measured against the allocated board area. */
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
