import {fittedGridGeometry} from './geometry.ts';
import {useCallback,useLayoutEffect,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {usePlayLayout,type PlayRuntime} from '../../phaser/PlayScene.tsx';
/** Every item remains visible; compact, balanced rows share measured geometry. */
export function FittedGrid<T>({items,label,preferred=360,groups=false,aspectRatio=1,align="center",runtime,grid,onCellSize,onPointerDownCapture,render}:{items:readonly T[];label:string;preferred?:number|((width:number,height:number)=>number);groups?:boolean;aspectRatio?:number;align?:"start"|"center";runtime?:PlayRuntime;grid?:ReturnType<typeof fittedGridGeometry>;onCellSize?:(width:number,height:number)=>void;onPointerDownCapture?:(event:ReactPointerEvent<HTMLDivElement>)=>void;render:(item:T,index:number,total:number,width:number,size:number,height:number)=>ReactNode}){
 const count=items.length;
 const layout=useCallback((width:number,height:number)=>{
  const limit=typeof preferred==='number'?preferred:preferred(width,height);
  return fittedGridGeometry(count,width,height,limit,groups,aspectRatio);
 },[count,preferred,groups,aspectRatio]);
 const {setElement,geometry:measured}=usePlayLayout(runtime,layout);
 const geometry=grid??measured;
 useLayoutEffect(()=>{if(geometry)onCellSize?.(geometry.width,geometry.height)},[geometry,onCellSize]);
 const {lengths,size,gap,width,height}=geometry??layout(1,1);
 let offset=0;
 return <div ref={grid?undefined:setElement} className="v-fitted-grid" aria-label={label} data-groups={groups} onPointerDownCapture={onPointerDownCapture} style={{alignContent:groups?'stretch':align,gap,gridTemplateRows:lengths.length?'repeat('+lengths.length+','+(groups?'minmax(0,1fr)':height+'px')+')':undefined}}>{lengths.map((length,row)=>{const start=offset;offset+=length;return <div className="v-fitted-grid-row" key={row} style={{gap}}>{items.slice(start,offset).map((item,col)=><div className="v-fitted-grid-cell" key={start+col} style={{width,height:'100%'}}>{render(item,start+col,items.length,width,size,height)}</div>)}</div>})}</div>;
}
