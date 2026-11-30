import {useLayoutEffect,useRef,type Ref} from 'react';
import {surfaceForGeometry,type CardSurfaceKind} from './cardSurface.ts';
import {cardGeometry} from '../foundation/cardGeometry.ts';
export function useCardGeometry<T extends HTMLElement>(forwarded?:Ref<T>){
 const current=useRef<T|null>(null);
 useLayoutEffect(()=>{
  const el=current.current;if(!el)return;
  const measure=()=>{
   const css=getComputedStyle(el);
   if(el.dataset.requestedSurface)el.dataset.surface=surfaceForGeometry(el.dataset.requestedSurface as CardSurfaceKind,el.offsetWidth,el.offsetHeight);
   const box=cardGeometry(el.offsetWidth,el.offsetHeight,parseFloat(css.getPropertyValue('--v-card-slice-ratio'))||.22,parseFloat(css.getPropertyValue('--v-card-safe-ratio'))||.14);
   el.style.setProperty('--v-card-slice-size',box.slice+'px');
   el.style.setProperty('--v-card-safe-inset',box.inset+'px');
   el.style.setProperty('--v-card-content-gap',box.gap+'px');
  };
  const observer=new ResizeObserver(measure);observer.observe(el);measure();
  return()=>observer.disconnect();
 });
 return (el:T|null)=>{current.current=el;if(typeof forwarded==='function')forwarded(el);else if(forwarded)forwarded.current=el};
}
