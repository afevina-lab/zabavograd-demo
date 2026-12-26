import {useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {clientToBoard} from './boardGeometry.ts';

export type SceneCardDrag={move:(x:number,y:number)=>void;end:()=>void};
export type PlayRuntime={
 key:string;
 frame:(ms:number)=>void;
 dispatch:((command:()=>void)=>void)|null;
 beginCardDrag?:(source:HTMLElement,x:number,y:number)=>SceneCardDrag;
};
export function usePlayScene(key:string,frame:(ms:number)=>void=()=>{}){
 const current=useRef<PlayRuntime>({key,frame,dispatch:null});
 current.current.frame=frame;
 return current.current;
}
/** Read the board slot and publish geometry through the active scene. */
export function usePlayLayout<T>(runtime:PlayRuntime|undefined,layout:(width:number,height:number)=>T){
 const [element,setElement]=useState<HTMLDivElement|null>(null);
 const [result,setResult]=useState<{element:HTMLDivElement;layout:typeof layout;geometry:T}>();
 useLayoutEffect(()=>{
  if(!element)return;
  const apply=()=>setResult({
   element,layout,geometry:layout(element.clientWidth,element.clientHeight)
  });
  const update=()=>runtime?runtime.dispatch?.(apply):apply();
  const observer=new ResizeObserver(update);
  observer.observe(element);
  update();
  return ()=>observer.disconnect();
 },[runtime,element,layout]);
 return {setElement,geometry:result?.element===element&&result.layout===layout?result.geometry:undefined};
}

/** Preserve a partially elapsed turn when the teacher pauses the scene. */
export function useSceneDeadline(key:string|null,paused:boolean,duration:number,fire:()=>void){
 const clock=useRef({key,elapsed:0,fired:false});
 if(clock.current.key!==key)clock.current={key,elapsed:0,fired:false};
 return (ms:number)=>{
  const timer=clock.current;
  if(!key||paused||timer.fired)return;
  timer.elapsed+=ms;
  if(timer.elapsed>=duration){timer.fired=true;fire()}
 };
}

/** One Phaser scene owns the measured board, commands, animation and update
 * loop. React renders the accessible contents of its DOM game object. */
export function PlayScene({runtime,children}:{runtime:PlayRuntime;children:ReactNode}){
 const host=useRef<HTMLDivElement>(null);
 const [root,setRoot]=useState<HTMLElement>();
 useEffect(()=>{
  const el=host.current!;
  let disposed=false,game:import('phaser').Game|undefined;
  void import('phaser').then(({Game,Scene,Scale,CANVAS})=>{
   if(disposed)return;
   class Board extends Scene{
    constructor(){super(runtime.key)}
    create(){
     if(disposed)return;
     const board=document.createElement('div');
     board.className='zg-play-content';
     const surface=this.add.dom(0,0,board).setOrigin(0);
     const toBoard=(x:number,y:number)=>clientToBoard(board.getBoundingClientRect(),this.scale.width,this.scale.height,x,y);
     const size=()=>{
      board.style.width=this.scale.width+'px';
      board.style.height=this.scale.height+'px';
      surface.updateSize();
     };
     size();this.scale.on('resize',size);
     const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
     if(motion){
      surface.setAlpha(.2);
      this.tweens.add({targets:surface,alpha:1,duration:190,ease:'Sine.easeOut'});
     }
     const styles=getComputedStyle(el);
     const palette=['--setup-gold','--ui-accent','--ui-positive','--ui-paper'].map(key=>{
      const value=styles.getPropertyValue(key).trim();
      return /^#[0-9a-f]{6}$/i.test(value)?parseInt(value.slice(1),16):0xffc246;
     });
     const ripple=(event:PointerEvent)=>{
      if(!motion||!(event.target as Element).closest('button:enabled,[data-card-drop-hover]'))return;
      const {x,y}=toBoard(event.clientX,event.clientY);
      const ring=this.add.circle(x,y,12).setStrokeStyle(3,0xffcf55);
      for(let i=0;i<8;i++){
       const angle=i*Math.PI/4,distance=24+(i%3)*10;
       const spark=this.add.star(ring.x,ring.y,4,2,5,palette[i%palette.length]);
       this.tweens.add({targets:spark,x:ring.x+distance*Math.cos(angle),y:ring.y+distance*Math.sin(angle),angle:100,scale:.1,alpha:0,duration:450,ease:'Quad.easeOut',onComplete:()=>spark.destroy()});
      }
      this.tweens.add({targets:ring,scale:2.4,alpha:0,duration:300,ease:'Sine.easeOut',onComplete:()=>ring.destroy()});
     };
     board.addEventListener('pointerup',ripple,true);
     this.events.on('play-command',(apply:()=>void)=>apply());
     runtime.dispatch=apply=>{this.events.emit('play-command',apply)};
     runtime.beginCardDrag=(source,x,y)=>{
      const rect=source.getBoundingClientRect(),corner=toBoard(rect.left,rect.top),opposite=toBoard(rect.right,rect.bottom);
      const grip=toBoard(x,y);
      const clone=source.cloneNode(true) as HTMLElement;
      clone.removeAttribute('data-match-card');
      clone.removeAttribute('data-motion-id');
      clone.setAttribute('aria-hidden','true');
      clone.inert=true;
      clone.dataset.sceneDragCard='true';
      Object.assign(clone.style,{width:(opposite.x-corner.x)+'px',height:(opposite.y-corner.y)+'px',boxSizing:'border-box',margin:'0',transition:'none',animation:'none'});
      const floating=this.add.dom(corner.x,corner.y,clone).setOrigin(0).setDepth(10);
      floating.pointerEvents='none';
      let pointerX=x,pointerY=y;
      const position=()=>{
       const point=toBoard(pointerX,pointerY);
       floating.setPosition(point.x-(grip.x-corner.x),point.y-(grip.y-corner.y));
      };
      this.events.on('postupdate',position);
      return {
       move:(nextX,nextY)=>{pointerX=nextX;pointerY=nextY;position()},
       end:()=>{this.events.off('postupdate',position);if(floating.scene)floating.destroy()}
      };
     };
     this.events.once('shutdown',()=>{
      this.scale.off('resize',size);board.removeEventListener('pointerup',ripple,true);
     });
     const content=document.createElement('div');
     content.className='zg-play-content';board.className='zg-play-layer';
     board.append(content);setRoot(content);
    }
    update(_time:number,delta:number){if(!disposed&&!document.hidden)runtime.frame(Math.min(100,delta))}
   }
   game=new Game({type:CANVAS,parent:el,width:Math.max(1,el.clientWidth),height:Math.max(1,el.clientHeight),
    transparent:true,scale:{mode:Scale.RESIZE},dom:{createContainer:true},audio:{noAudio:true},scene:[new Board()]});
  });
  return ()=>{disposed=true;runtime.dispatch=null;runtime.beginCardDrag=undefined;game?.destroy(true)};
 },[runtime]);
 return <div ref={host} className="zg-play-scene" data-play-scene={runtime.key}>{root&&createPortal(children,root)}</div>;
}
