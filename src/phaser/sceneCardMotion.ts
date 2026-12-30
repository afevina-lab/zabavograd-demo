import type {Scene,Tweens} from 'phaser';
import {MOTION} from '../design-system/motion.ts';
import {clientToBoard} from './boardGeometry.ts';

type Point={x:number;y:number};
type Motion={offset:Point;tween:Tweens.Tween};
type CardPosition=Point&{element:HTMLElement};
export type SceneCardMotionRefresh=(()=>void)&{setPaused:(paused:boolean)=>void};

/** Animate the DOM cards hosted by the scene without changing their grid slots. */
export function createSceneCardMotion(scene:Scene,board:HTMLElement,skip:()=>boolean){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const active=new Map<HTMLElement,Motion>();
 let previous=new Map<string,CardPosition>(),frames=2,paused=false;
 function clear(element:HTMLElement){
  active.get(element)?.tween.remove();
  active.delete(element);
  element.style.removeProperty('translate');
  delete element.dataset.sceneCardMoving;
 }
 function update(){
  if(!frames||--frames)return;
  const bounds=board.getBoundingClientRect();
  const next=new Map<string,CardPosition>();
  for(const element of board.querySelectorAll<HTMLElement>('[data-motion-id]')){
   const rect=element.getBoundingClientRect();
   const point=clientToBoard(bounds,scene.scale.width,scene.scale.height,rect.left,rect.top);
   const offset=active.get(element)?.offset;
   next.set(element.dataset.motionId!,{element,x:point.x-(offset?.x??0),y:point.y-(offset?.y??0)});
  }
  const skipMotion=paused||skip()||reduced.matches;
  for(const element of active.keys())if(!board.contains(element)||skipMotion)clear(element);
  if(!skipMotion)for(const [id,{element,x,y}] of next){
   const old=previous.get(id);
   if(!old||Math.abs(old.x-x)<=2&&Math.abs(old.y-y)<=2)continue;
   const offset=active.get(element)?.offset;
   const dx=old.x-x+(offset?.x??0),dy=old.y-y+(offset?.y??0);
   if(offset)clear(element);
   const motion={offset:{x:dx,y:dy},tween:scene.tweens.addCounter({
    from:1,to:0,duration:MOTION.layoutMs,ease:'Cubic.Out',
    onUpdate:tween=>{
     const progress=tween.getValue()??0;
     motion.offset={x:dx*progress,y:dy*progress};
     element.style.translate=motion.offset.x+'px '+motion.offset.y+'px';
    },
    onComplete:()=>{
     active.delete(element);
     element.style.removeProperty('translate');
     delete element.dataset.sceneCardMoving;
    }
   })};
   active.set(element,motion);
   element.style.translate=dx+'px '+dy+'px';
   element.dataset.sceneCardMoving='true';
  }
  previous=next;
 }
 scene.events.on('postupdate',update);
 scene.events.once('shutdown',()=>{
  scene.events.off('postupdate',update);
  for(const element of active.keys())clear(element);
 });
 const refresh=(()=>{frames=2}) as SceneCardMotionRefresh;
 refresh.setPaused=next=>{
  if(paused===next)return;
  paused=next;
  if(paused){
   // CSS translate is outside Phaser's tween clock. Remove it synchronously
   // when the teacher pauses, rather than waiting for another postupdate.
   for(const element of [...active.keys()])clear(element);
  }else{
   // Re-measure after resume; never animate from coordinates captured pre-pause.
   previous.clear();
   frames=2;
  }
 };
 return refresh;
}
