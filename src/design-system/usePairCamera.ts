import {useLayoutEffect,useRef,type RefObject} from 'react';
import type {Round} from '../model.ts';
import {pairCamera} from '../memory-camera.ts';
/** Shared pair feedback: games supply state and scene references only. */
export function usePairCamera(cameraRef:RefObject<HTMLDivElement|null>,stageRef:RefObject<HTMLDivElement|null>,round:Round|null){
 const previousMatched=useRef<string[]>([]);
 useLayoutEffect(()=>{
  const camera=cameraRef.current;
  if(!camera)return;
  if(!round||round.matched.length===0){
   previousMatched.current=[];
   camera.classList.remove('zg-camera-zoom');camera.dataset.zooming='false';
   return;
  }
  const newlyMatched=round.matched.filter(id=>!previousMatched.current.includes(id));
  previousMatched.current=[...round.matched];
  if(newlyMatched.length!==1||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const keys=new Set(round.deck.filter(card=>card.word.id===newlyMatched[0]).map(card=>card.key));
  const cards=[...camera.querySelectorAll<HTMLElement>('.card[data-card-key]')]
   .filter(card=>keys.has(card.dataset.cardKey||''));
  const stage=stageRef.current;
  if(cards.length!==2||!stage)return;
  camera.dataset.zooming='false';
  const bounds=stage.getBoundingClientRect(),phone=Math.min(innerWidth,innerHeight)<=600;
  // Pause card transforms while measuring their actual positions across nested grids.
  const boxes=cards.map(c=>{const previous=c.style.animation;c.style.animation='none';const r=c.getBoundingClientRect();c.style.animation=previous;return {x:r.left-bounds.left,y:r.top-bounds.top,w:r.width,h:r.height}});
  const view=pairCamera(bounds,boxes.map(r=>({x:r.x,y:r.y,width:r.w,height:r.h})));
  camera.style.transformOrigin='0 0';
  camera.style.setProperty('--zg-camera-scale',String(view.scale));
  camera.style.setProperty('--zg-camera-x',view.x+'px');
  camera.style.setProperty('--zg-camera-y',view.y+'px');
  cards.forEach(card=>{card.dataset.matchDevice=phone?'phone':'desktop';});
  // Re-arm the same animation on every pair, not just the first.
  camera.classList.remove('zg-camera-zoom');camera.dataset.zooming='false';
  void camera.offsetWidth;
  camera.dataset.zooming='true';
 },[round?.matched.join('|'),round?.deck]);
}
