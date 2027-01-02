import {playGameSound} from './game-audio.ts';
import type {BeginSceneCardDrag,SceneCardDrag} from '../phaser/sceneCardDrag.ts';
import {useEffect,useRef,type PointerEvent as ReactPointerEvent} from 'react';
/** The same opaque, pointer-attached card movement in every bank-based game. */
export function useCardDrag(disabled:boolean){
 const active=useRef<(()=>void)|null>(null),suppressUntil=useRef(0);
 useEffect(()=>{if(disabled)active.current?.();return()=>active.current?.()},[disabled]);
 function begin(event:ReactPointerEvent<HTMLElement>,targetAt:string|((x:number,y:number)=>HTMLElement|null),onDrop:(target:HTMLElement,event:PointerEvent)=>void,beginSceneDrag:BeginSceneCardDrag|undefined,onTargetChange?:(target:HTMLElement|null)=>void,sourceOverride?:HTMLElement){
  if(disabled||!beginSceneDrag||event.button!==0||!event.isPrimary)return;
  active.current?.();
  const el=sourceOverride??event.currentTarget,x=event.clientX,y=event.clientY,nativeTarget=event.nativeEvent.target;el.dataset.cardDragPointerDownCurrentTarget=[el.tagName,el.dataset.matchCard||el.dataset.paletteId||'',el.className].join('|');el.dataset.cardDragPointerDownNativeTarget=nativeTarget instanceof Element?[nativeTarget.tagName,nativeTarget.className,nativeTarget.closest<HTMLElement>('[data-match-card],[data-palette-card]')?.getAttribute('data-match-card')||nativeTarget.closest<HTMLElement>('[data-match-card],[data-palette-card]')?.getAttribute('data-palette-id')||''].join('|'):'';
  const {opacity,pointerEvents}=el.style;
  let ended=false,frame=0,highlight:HTMLElement|null=null,pointerX=x,pointerY=y;
  let sceneDrag:SceneCardDrag|undefined;
  const scrollArea=el.closest<HTMLElement>('.stage');
  const resolveTarget=(x:number,y:number)=>typeof targetAt==='string'?document.elementFromPoint(x,y)?.closest<HTMLElement>(targetAt)??null:targetAt(x,y);
  const indicate=()=>{const target=resolveTarget(pointerX,pointerY);if(target!==highlight){highlight?.removeAttribute('data-card-drop-hover');highlight=target;highlight?.setAttribute('data-card-drop-hover','true');onTargetChange?.(target)}};
  const scroll=()=>{if(ended||!sceneDrag)return;if(scrollArea){const r=scrollArea.getBoundingClientRect();if(pointerX>=r.left&&pointerX<=r.right&&pointerY>=r.top&&pointerY<=r.bottom){const dy=pointerY<r.top+48?-6:pointerY>r.bottom-48?6:0;if(dy)scrollArea.scrollTop+=dy;}}indicate();frame=requestAnimationFrame(scroll)};
  try{el.setPointerCapture(event.pointerId);el.dataset.cardDragCapture=String(el.hasPointerCapture(event.pointerId));}catch(error){el.dataset.cardDragCapture='error:'+String(error);}
  const move=(ev:PointerEvent)=>{
   if(ev.pointerId!==event.pointerId||(!sceneDrag&&Math.hypot(ev.clientX-x,ev.clientY-y)<6))return;
   if(!sceneDrag){
    el.dataset.cardDragBridge='called';
    sceneDrag=beginSceneDrag(el,x,y);
    el.dataset.cardDragBridgeResult=sceneDrag?'started':'missing';
    el.style.opacity='0';el.style.pointerEvents='none';
    playGameSound('move');frame=requestAnimationFrame(scroll);
   }
   pointerX=ev.clientX;pointerY=ev.clientY;
   sceneDrag.move(pointerX,pointerY);
  };
  const cleanup=()=>{
   if(ended)return;ended=true;
   document.removeEventListener('pointermove',move,true);document.removeEventListener('pointerup',end,true);document.removeEventListener('pointercancel',cancel,true);el.removeEventListener('lostpointercapture',cancel);
   cancelAnimationFrame(frame);sceneDrag?.end();highlight?.removeAttribute('data-card-drop-hover');if(highlight)onTargetChange?.(null);document.removeEventListener('keydown',escape);
   if(sceneDrag){el.style.opacity=opacity;el.style.pointerEvents=pointerEvents;suppressUntil.current=performance.now()+250;}
   if(el.hasPointerCapture(event.pointerId))el.releasePointerCapture(event.pointerId);
   active.current=null;
  };
  const end=(ev:PointerEvent)=>{if(ev.pointerId!==event.pointerId)return;const target=sceneDrag?resolveTarget(ev.clientX,ev.clientY):null;cleanup();if(target)onDrop(target,ev)};
  const cancel=()=>cleanup();
  const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();cleanup()}};
  document.addEventListener('keydown',escape);
  active.current=cleanup;
  // Track the pointer at document capture level: hiding the source card or a
  // React replacement must not detach the active drag from subsequent moves.
  document.addEventListener('pointermove',move,true);document.addEventListener('pointerup',end,true);document.addEventListener('pointercancel',cancel,true);
  el.addEventListener('lostpointercapture',cancel);
 }
 return {begin,suppressClick:()=>active.current!==null||performance.now()<suppressUntil.current};
}
