import {useLayoutEffect,useRef,type RefObject} from 'react';
import {pairCamera} from '../memory-camera.ts';
import type {Round} from '../model.ts';
import type {memorySceneLayout} from '../visual/games/geometry.ts';

/** Frame the pair from scene slots and sample all its effects on the same clock. */
export function usePairFeedback(
 cameraRef:RefObject<HTMLDivElement|null>,
 layout:ReturnType<typeof memorySceneLayout>|undefined,
 deck:Round['deck']|undefined,
 matchedId:string|undefined,
){
 const animations=useRef<Animation[]>([]);
 useLayoutEffect(()=>{
  const camera=cameraRef.current;
  animations.current=[];
  if(!camera)return;
  if(!layout||!deck||matchedId===undefined){
   camera.dataset.zooming='false';
   return;
  }
  const boxes=deck.flatMap((card,index)=>{
   const slot=layout.slots[index];
   return card.word.id===matchedId&&slot?[{x:slot.left,y:slot.top,width:slot.width,height:slot.height}]:[];
  });
  const view=pairCamera(layout,boxes);
  camera.style.setProperty('--zg-camera-scale',String(view.scale));
  camera.style.setProperty('--zg-camera-x',view.x+'px');
  camera.style.setProperty('--zg-camera-y',view.y+'px');
  camera.dataset.zooming='true';
  const cards=[...camera.querySelectorAll('[data-pair-motion]')];
  animations.current=[
   ...camera.getAnimations(),
   ...cards.flatMap(card=>card.getAnimations({subtree:true})),
  ].filter(effect=>effect instanceof CSSAnimation&&
   ['v-camera-zoom','v-match-collapse','v-pollen'].includes(effect.animationName));
 },[cameraRef,layout,deck,matchedId]);
 return (elapsed:number)=>{
  for(const animation of animations.current)animation.currentTime=elapsed;
 };
}
