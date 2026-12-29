import type {Scene} from 'phaser';
import {clientToBoard} from './boardGeometry.ts';

export type SceneCardDrag={move:(x:number,y:number)=>void;end:()=>void};
export type LiftSceneCard=(source:HTMLElement)=>SceneCardDrag|undefined;
export type BeginSceneCardDrag=(source:HTMLElement,x:number,y:number)=>SceneCardDrag;

/** Keep the original in its hand and project the pointer-held copy onto the scene. */
export function createSceneCardDrag(scene:Scene,board:HTMLElement,lift?:LiftSceneCard):BeginSceneCardDrag{
 const toBoard=(x:number,y:number)=>clientToBoard(board.getBoundingClientRect(),scene.scale.width,scene.scale.height,x,y);
 return (source,x,y)=>{
  const rect=source.getBoundingClientRect(),corner=toBoard(rect.left,rect.top),opposite=toBoard(rect.right,rect.bottom);
  const grip=toBoard(x,y);
  const render=()=>{
   const clone=source.cloneNode(true) as HTMLElement;
   clone.removeAttribute('data-match-card');
   clone.removeAttribute('data-motion-id');
   clone.removeAttribute('data-scene-card-moving');
   clone.setAttribute('aria-hidden','true');
   clone.inert=true;
   clone.dataset.sceneDragCard='true';
   Object.assign(clone.style,{width:(opposite.x-corner.x)+'px',height:(opposite.y-corner.y)+'px',boxSizing:'border-box',margin:'0',translate:'none',transition:'none',animation:'none'});
   const floating=scene.add.dom(corner.x,corner.y,clone).setOrigin(0).setDepth(10);
   floating.pointerEvents='none';
   return {move:(x:number,y:number)=>floating.setPosition(x,y),end:()=>{if(floating.scene)floating.destroy()}};
  };
  const floating=lift?.(source)??render();
  let pointerX=x,pointerY=y;
  const position=()=>{
   const point=toBoard(pointerX,pointerY);
   floating.move(point.x-(grip.x-corner.x),point.y-(grip.y-corner.y));
  };
  scene.events.on('postupdate',position);
  return {
   move:(nextX,nextY)=>{pointerX=nextX;pointerY=nextY;position()},
   end:()=>{scene.events.off('postupdate',position);floating.end()}
  };
 };
}
