import type {CSSProperties} from 'react';
import type {Display} from '../../material-types.ts';
import {BOARD_METRICS} from '../foundation/geometry.ts';
const memoryGap=12;
export function memoryLayout(count:number,width:number,height:number){
 return Array.from({length:Math.max(1,Math.min(count,10)-1)},(_,i)=>i+2).map(cols=>{
  const rows=Math.ceil(count/cols);
  return {cols,width:Math.max(0,Math.min((width-36-(cols-1)*memoryGap)/cols,(height-36-(rows-1)*memoryGap)/rows))};
 }).sort((a,b)=>b.width-a.width)[0];
}
export function layoutRows(count:number,columns:number){
 const rows=Array(Math.ceil(count/columns)).fill(columns);
 let missing=rows.length*columns-count;
 for(let i=0;missing;i++,missing--)rows[i%2===0?rows.length-1-Math.floor(i/2):Math.floor(i/2)]--;
 return rows;
}
export function memorySceneLayout(count:number,width:number,height:number){
 const {cols,width:size}=memoryLayout(count,width,height);
 const rows=layoutRows(count,cols),step=size+memoryGap;
 const y=(height-(rows.length*step-memoryGap))/2;
 const slots=rows.flatMap((length,row)=>{
  const x=(width-(length*step-memoryGap))/2;
  return Array.from({length},(_,column)=>({left:x+column*step,top:y+row*step,width:size,height:size}));
 });
 return {width,height,size,slots};
}
/** Center incomplete rows without assigning meaning to card order. */
export function balancedGrid(count:number,width:number,card:number){
 const gap=BOARD_METRICS.gap;
 const capacity=Math.max(1,Math.floor((width+gap)/(card+gap)));
 const columns=Math.max(1,Math.ceil(count/Math.max(1,Math.ceil(count/capacity))));
 return {columns,width:Math.min(width,columns*(card+gap))};
}
export function balancedGridStyle(count:number,width:number,card:number):CSSProperties{
 const grid=balancedGrid(count,width,card);
 return {display:'grid',gridTemplateColumns:'repeat('+grid.columns*2+',minmax(0,1fr))',width:grid.width+'px',maxWidth:'100%',marginInline:'auto',columnGap:0};
}
export function balancedCardStyle(index:number,count:number,width:number,card:number):CSSProperties{
 const {columns}=balancedGrid(count,width,card),row=Math.floor(index/columns),length=Math.min(columns,count-row*columns);
 return {gridColumn:(columns-length)+(index%columns)*2+1+' / span 2',gridRow:row+1,justifySelf:'center'};
}


export const cardGap=(size:number)=>Math.max(2,Math.min(12,size*.04));
export function balancedRows(count:number,rows:number){const base=Math.floor(count/Math.max(1,rows)),extra=count%Math.max(1,rows);return Array.from({length:Math.min(count,rows)},(_,i)=>base+(i<extra?1:0));}
/** All rows use comparable counts; each row is centred by the shared renderer. */
export function fittedGrid(count:number,width:number,height:number,preferred=360,groups=false,aspectRatio=1){
 const total=Math.max(1,count),w=Math.max(1,width),h=Math.max(1,height);let best={columns:1,rows:total,size:0,gap:2};
 for(let proposed=1;proposed<=total;proposed++){const rows=Math.ceil(total/proposed),columns=Math.ceil(total/rows);let size=Math.min(preferred,w/columns,h/rows*(groups?1.35:aspectRatio));for(let n=0;n<12;n++){const gap=groups?12:cardGap(size);size=Math.min(preferred,(w-gap*(columns-1))/columns,(h-gap*(rows-1))/rows*(groups?1.35:aspectRatio));}const shape=(c:number,r:number)=>Math.abs(Math.log((c/r*(groups?1:1/aspectRatio))/(w/h)));if(size>best.size+1e-6||(Math.abs(size-best.size)<=1e-6&&shape(columns,rows)<shape(best.columns,best.rows)))best={columns,rows,size,gap:groups?12:cardGap(size)};}
 return {...best,size:Math.max(1,Math.floor(best.size*64)/64)};
}
/** Leave space for a second row and column in the measured area below the title. */
/** A two-sided quantity presentation needs horizontal space for both sets and the operator. */
export function materialDisplayAspectRatio(display?:Display){
 return display?.kind==='comparison'&&display.srcs?.length?2:1;
}
export function sortingPlacedCardLimit(width:number,height:number,bankSize:number,aspectRatio=1){
 if(aspectRatio>1)return Math.max(1,Math.min(360,bankSize*.9,width,height*aspectRatio));
 const limit=Math.min(200,bankSize*.78);
 return Math.max(1,Math.min(limit,(Math.min(width,height)-cardGap(limit))/2));
}
export function fittedGridGeometry(count:number,width:number,height:number,preferred=360,groups=false,aspectRatio=1){
 const {columns,rows,size,gap}=fittedGrid(count,width,height,preferred,groups,aspectRatio);
 return {lengths:balancedRows(count,rows),size,gap,
  width:groups?Math.max(1,(width-gap*(columns-1))/columns):size,
  height:groups?Math.max(1,(height-gap*(rows-1))/rows):size/aspectRatio};
}
