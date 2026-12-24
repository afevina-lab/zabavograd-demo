import {balancedRows,fittedGrid} from './geometry.ts';
import {useCallback,useLayoutEffect,type ReactNode} from 'react';
import {usePlayLayout,type PlayRuntime} from '../../phaser/PlayScene.tsx';
/** Every item remains visible; compact, balanced rows share measured geometry. */
export function FittedGrid<T>({items,label,preferred=360,groups=false,aspectRatio=1,align="center",runtime,onCellSize,render}:{items:readonly T[];label:string;preferred?:number;groups?:boolean;aspectRatio?:number;align?:"start"|"center";runtime?:PlayRuntime;onCellSize?:(width:number,height:number)=>void;render:(item:T,index:number,total:number,width:number,size:number,height:number)=>ReactNode}){
 const count=items.length;
 const layout=useCallback((boardWidth:number,boardHeight:number)=>{
  const {columns,rows,size,gap}=fittedGrid(count,boardWidth,boardHeight,preferred,groups,aspectRatio);
  return {lengths:balancedRows(count,rows),size,gap,
   width:groups?Math.max(1,(boardWidth-gap*(columns-1))/columns):size,
   height:groups?Math.max(1,(boardHeight-gap*(rows-1))/rows):size/aspectRatio};
 },[count,preferred,groups,aspectRatio]);
 const {setElement,geometry}=usePlayLayout(runtime,layout);
 useLayoutEffect(()=>{if(geometry)onCellSize?.(geometry.width,geometry.height)},[geometry,onCellSize]);
 const {lengths,size,gap,width,height}=geometry??layout(1,1);
 let offset=0;
 return <div ref={setElement} className="v-fitted-grid" aria-label={label} data-groups={groups} style={{alignContent:groups?'stretch':align,gap,gridTemplateRows:'repeat('+Math.max(1,lengths.length)+','+(groups?'minmax(0,1fr)':(size/aspectRatio)+'px')+')'}}>{lengths.map((length,row)=>{const start=offset;offset+=length;return <div className="v-fitted-grid-row" key={row} style={{gap}}>{items.slice(start,offset).map((item,col)=><div className="v-fitted-grid-cell" key={start+col} style={{width,height:'100%'}}>{render(item,start+col,items.length,width,size,height)}</div>)}</div>})}</div>;
}
