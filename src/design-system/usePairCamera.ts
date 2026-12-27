import {useLayoutEffect,useRef,type RefObject} from 'react';
import {pairCamera} from '../memory-camera.ts';
import type {Round} from '../model.ts';
import type {memorySceneLayout} from '../visual/games/geometry.ts';

/** Use the same scene slots for camera framing and card placement. */
export function usePairCamera(
 cameraRef:RefObject<HTMLDivElement|null>,
 layout:ReturnType<typeof memorySceneLayout>|undefined,
 deck:Round['deck']|undefined,
 matchedId:string|undefined,
){
 const animation=useRef<Animation|undefined>(undefined);
 useLayoutEffect(()=>{
  const camera=cameraRef.current;
  animation.current=undefined;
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
  animation.current=camera.getAnimations().find(effect=>effect instanceof CSSAnimation&&effect.animationName==='v-camera-zoom');
 },[cameraRef,layout,deck,matchedId]);
 return (elapsed:number)=>{
  if(animation.current)animation.current.currentTime=elapsed;
 };
}
