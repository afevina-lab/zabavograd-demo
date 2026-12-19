import {useEffect,useLayoutEffect,useRef} from 'react';
import {Button} from '../primitives/Buttons.tsx';
import {CardArtwork} from '../../CardArtwork.tsx';
import type {CatalogNode} from '../../settings/task-catalog.ts';

type Level={nodes:CatalogNode[];title:string;selected:string[];anchor?:string};
type Rect={x:number;y:number;w:number;h:number};
const overlap=(a:Rect,b:Rect)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));

// Workshop positioning: keep the opening card visible and avoid a detached submenu.
function placeChild(p:Rect,a:Rect,w:number,h:number,W:number,H:number){
 const gap=10;
 const clamp=(n:number,max:number)=>Math.max(4,Math.min(n,max-4));
 const choices=[
  {x:a.x+a.w+gap,y:clamp(a.y-18,H-h),w:Math.min(w,W-a.x-a.w-gap-4),h},
  {x:Math.max(4,a.x-gap-w),y:clamp(a.y-18,H-h),w:Math.min(w,a.x-gap-4),h},
  {x:clamp(a.x-12,W-w),y:a.y+a.h+gap,w,h:Math.min(h,H-a.y-a.h-gap-4)},
  {x:clamp(a.x-12,W-w),y:Math.max(4,a.y-gap-h),w,h:Math.min(h,a.y-gap-4)}
 ];
 const score=(r:Rect)=>r.w*r.h-overlap(p,r)*.05;
 return choices.filter(r=>r.w>0&&r.h>0&&!overlap(a,r)).sort((l,r)=>score(r)-score(l))[0]||p;
}

function layout(host:HTMLElement){
 const W=host.clientWidth,H=host.clientHeight;
 if(!W||!H)return;
 const mobile=innerWidth<=780;
 let p:Rect={x:4,y:4,w:W-8,h:H-8},a=p;
 const origin=host.getBoundingClientRect();
 for(const [index,panel] of Array.from(host.children as HTMLCollectionOf<HTMLElement>).entries()){
  if(mobile&&!panel.classList.contains('v-current'))continue;
  const grid=panel.querySelector<HTMLElement>('.v-task-tiles')!;
  const count=Math.max(1,grid.childElementCount),dense=count>=9,root=!index||mobile;
  const available=Math.max(300,W-100),target=Math.max(150,Math.min(235,Math.floor((W-32)/4)));
  let cols=mobile?Math.max(1,Math.min(count,Math.floor((W-20)/120))):root?
   Math.min(count,Math.max(2,Math.min(count===8?4:5,Math.floor((W-24)/138),Math.ceil(Math.sqrt(count*W/H))))):
   Math.min(dense?7:5,count,Math.max(1,Math.floor((available-14)/((dense?130:target)+10))));
  const rows=Math.ceil(count/cols),gap=dense?7:10;
  const width=Math.min(W-8,available,Math.max(300,cols*((dense?140:target)+10)+24));
  const card=Math.max(dense?88:112,Math.min(dense?125:175,Math.floor((H-70-10*(rows-1))/rows)));
  const height=Math.min(H-50,Math.max(154,rows*card+10*(rows-1)+44));
  if(!root)p=placeChild(p,a,width,height,W,H);
  if(!root)cols=Math.max(1,Math.min(cols,Math.floor((p.w-12)/125)));
  Object.assign(panel.style,{left:p.x+'px',top:p.y+'px',width:p.w+'px',height:p.h+'px'});
  const fit=Math.floor((grid.clientHeight-15-gap*(rows-1))/rows);
  const size=Math.max(dense?88:98,Math.min(root?210:dense?125:175,fit));
  const side=Math.max(108,Math.min(mobile?164:size,Math.floor((grid.clientWidth-12-gap*(cols-1))/cols)));
  grid.style.gridTemplateColumns='repeat('+cols+', '+(root?side+'px':'minmax(0,1fr)')+')';
  grid.style.gridAutoRows=(root?side:size)+'px';
  const anchor=grid.querySelector<HTMLElement>('[data-anchor]');
  if(anchor){
   const bounds=grid.getBoundingClientRect(),initial=anchor.getBoundingClientRect();
   if(initial.bottom>bounds.bottom)grid.scrollTop+=initial.bottom-bounds.bottom+6;
   else if(initial.top<bounds.top)grid.scrollTop-=bounds.top-initial.top+6;
   const box=anchor.getBoundingClientRect();
   a={x:box.left-origin.left,y:box.top-origin.top,w:box.width,h:box.height};
  }
 }
}

export function TaskTiles({levels,onExplore,onToggle,onBack}:{levels:Level[];onExplore:(n:CatalogNode)=>void;onToggle:(n:CatalogNode)=>void;onBack:(i:number)=>void}){
 const host=useRef<HTMLDivElement>(null),timer=useRef(0),last=useRef(''),depth=levels.length-1;
 const openedAt=useRef<{x:number;y:number}|null>(null);
 const back=useRef(onBack),exitPoint=useRef<{x:number;y:number}|null>(null);
 const reset=()=>{clearTimeout(timer.current);last.current=''};
 useLayoutEffect(()=>{back.current=onBack;layout(host.current!)});
 useLayoutEffect(()=>{
  const el=host.current!,resize=()=>layout(el),observer=new ResizeObserver(resize);
  observer.observe(el);
  return ()=>observer.disconnect();
 },[]);
 useEffect(()=>{
  reset();
  const el=host.current!,dialog=el.closest('.v-task-catalog')!;
  let exit=0;
  function schedule(x:number,y:number){
   const target=document.elementFromPoint(x,y);
   if(!depth||innerWidth<=780||!target||!dialog.contains(target)||
      target.closest('.v-current,.v-parent [data-anchor],.v-task-path,.v-catalog-actions')){
    clearTimeout(exit);exit=0;exitPoint.current=null;return;
   }
   exitPoint.current={x,y};
   if(!exit)exit=window.setTimeout(()=>back.current(depth-1),440);
  }
  function track(event:Event){
   const e=event as PointerEvent;
   if(e.pointerType!=='mouse')return;
   // Movement over the parent heading also counts as leaving the opening point.
   const point=openedAt.current;
   if(point&&Math.hypot(e.clientX-point.x,e.clientY-point.y)>=12)openedAt.current=null;
   schedule(e.clientX,e.clientY);
  }
  // A stationary pointer can still be outside the next surviving branch.
  const point=exitPoint.current;
  if(point)schedule(point.x,point.y);
  dialog.addEventListener('pointermove',track);
  return ()=>{reset();clearTimeout(exit);dialog.removeEventListener('pointermove',track)};
 },[depth]);
 return <div ref={host} className="v-cascade">{levels.map((level,i)=>{
  const active=i===depth,parent=i===depth-1;
  return <section key={i} className={'v-task-layer '+(active?'v-current':parent?'v-parent':'v-older')} inert={!active&&!parent}>
   <div className="v-level-title">{i?level.title:'Все категории'}</div>
   <div className={'v-task-tiles '+(active?'v-task-tile-viewport':'')+(level.nodes.length>=9?' v-dense':'')}>
    {level.nodes.map(n=>{
     const anchor=!active&&level.anchor===n.id,selected=anchor||level.selected.includes(n.id);
     return <Button tone="secondary" className={'v-layer-card'+(active?' v-task-tile':'')} key={n.id}
      data-anchor={anchor||undefined} aria-pressed={selected} disabled={!n.children.length&&!n.preset}
      onPointerMove={e=>{
       if(!active||e.pointerType!=='mouse'||innerWidth<=780||!n.children.length||(!e.movementX&&!e.movementY)||last.current===n.id)return;
       const point=openedAt.current;
       if(point&&Math.hypot(e.clientX-point.x,e.clientY-point.y)<12)return;
       openedAt.current=null;
       const x=e.clientX,y=e.clientY;
       reset();last.current=n.id;const card=e.currentTarget;
       timer.current=window.setTimeout(()=>{if(card.matches(':hover')&&card.closest('.v-current')){openedAt.current={x,y};onExplore(n)}},320);
      }} onPointerLeave={reset} onClick={e=>{openedAt.current={x:e.clientX,y:e.clientY};reset();if(active)onToggle(n);else onBack(i)}}>
      {n.picture&&<span className="v-task-tile-picture"><CardArtwork image={n.picture.image} label=""/></span>}
      <strong>{n.title}</strong>
      <span className="v-task-tile-check" aria-hidden="true">{selected?(anchor?'−':'✓'):null}</span>
      {!!n.children.length&&<span className="v-level-more" aria-hidden="true">›</span>}
      {!n.children.length&&!n.preset&&<small>{n.unavailableReason||'Пока нет заданий для этой игры'}</small>}
     </Button>
    })}
   </div>
  </section>
 })}</div>
}
