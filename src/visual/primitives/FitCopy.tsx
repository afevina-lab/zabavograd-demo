import {TYPE_POLICY} from '../foundation/typography.ts';
import {useLayoutEffect,useRef,type ReactNode} from 'react';
import {materialFaceAttributes,type DisplayDescriptor} from '../../settings/format-registry.ts';

const measured=new WeakMap<HTMLElement,Map<string,{size:number;viewport:string}>>();
function synchronize(outer:HTMLElement,inner:HTMLElement,best:number){
 const stage=outer.closest<HTMLElement>('.v-live-stage,.play-area');if(!stage)return;
 const key=Math.round(outer.clientWidth/4)+'x'+Math.round(outer.clientHeight/4),viewport=innerWidth+'x'+innerHeight;
 let groups=measured.get(stage);if(!groups){groups=new Map();measured.set(stage,groups)}
 const previous=groups.get(key),size=previous?.viewport===viewport?Math.min(previous.size,best):best;groups.set(key,{size,viewport});
 outer.dataset.fitGroup=key;inner.style.fontSize=size+'px';
 for(const peer of stage.querySelectorAll<HTMLElement>('[data-fit-group]'))if(peer.dataset.fitGroup===key){const text=peer.firstElementChild as HTMLElement|null;if(text)text.style.fontSize=size+'px'}
}
/** Fit the actual word list into two lines. Default to 18px, shrink only when needed. */
export function FitCopy({children,game=false,nowrap=false,classNames,material}:{children:ReactNode;game?:boolean;nowrap?:boolean;classNames?:{root:string;text:string};material?:DisplayDescriptor}){
 classNames??=game?{root:'v-game-copy',text:'v-game-copy-text'}:{root:'v-fit-copy',text:'v-fit-copy-text'};
 const well=useRef<HTMLDivElement>(null),text=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
  const outer=well.current,inner=text.current;
  if(!outer||!inner)return;
  let active=true,frame=0;
  const measure=()=>{
   if(!active)return;
   inner.style.display='block';
   inner.style.webkitLineClamp='unset';
   inner.style.overflow='visible';
   const availableHeight=outer.clientHeight-parseFloat(getComputedStyle(outer).paddingTop)-parseFloat(getComputedStyle(outer).paddingBottom);
   const availableWidth=outer.clientWidth-parseFloat(getComputedStyle(outer).paddingLeft)-parseFloat(getComputedStyle(outer).paddingRight);
   if(game){
    if(availableWidth<=0||availableHeight<=0)return;
    inner.style.whiteSpace=nowrap||!inner.textContent?.trim().includes(' ')?'nowrap':'normal';
    const prose=(inner.textContent?.length??0)>32&&inner.textContent?.includes(' ');
    const lines=prose?Infinity:TYPE_POLICY.gameLines;
    let low=1,high=prose?32:Math.max(availableWidth,availableHeight),best=1;
    for(let i=0;i<TYPE_POLICY.precision;i++){const size=(low+high)/2;inner.style.fontSize=size+'px';if(inner.scrollWidth<=availableWidth+.5&&inner.scrollHeight<=Math.min(availableHeight,size*TYPE_POLICY.gameLineHeight*lines)+.5){best=size;low=size;}else high=size;}
    inner.style.fontSize=Math.floor(best)+'px';if(!prose)synchronize(outer,inner,Math.floor(best));return;
   }
   for(let size=TYPE_POLICY.previewMax;size>=TYPE_POLICY.previewMin;size--){
    inner.style.fontSize=size+'px';
    if(inner.scrollHeight<=availableHeight+1&&inner.scrollWidth<=availableWidth+1)break;
   }
   inner.style.display='-webkit-box';
   inner.style.webkitLineClamp=String(TYPE_POLICY.previewLines);
   inner.style.overflow='hidden';
  };
  const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(measure)};
  const observer=new ResizeObserver(schedule);
  observer.observe(outer);
  schedule();
  document.fonts?.ready.then(()=>{if(active)schedule()});
  return ()=>{active=false;cancelAnimationFrame(frame);observer.disconnect()};
 },[children,game,nowrap]);
 return <div className={classNames.root} ref={well} {...(material&&materialFaceAttributes(material))}><div className={classNames.text} ref={text}>{children}</div></div>;
}


