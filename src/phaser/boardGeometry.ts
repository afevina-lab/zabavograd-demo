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
