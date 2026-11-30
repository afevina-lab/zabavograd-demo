import {TYPE_POLICY} from '../foundation/typography.ts';
import {useLayoutEffect,useRef,type ReactNode} from 'react';

/** Fit the actual word list into two lines. Default to 18px, shrink only when needed. */
export function FitCopy({children,game=false,nowrap=false,classNames}:{children:ReactNode;game?:boolean;nowrap?:boolean;classNames?:{root:string;text:string}}){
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
    let low=1,high=Math.max(availableWidth,availableHeight),best=1;
    for(let i=0;i<TYPE_POLICY.precision;i++){const size=(low+high)/2;inner.style.fontSize=size+'px';if(inner.scrollWidth<=availableWidth+.5&&inner.scrollHeight<=Math.min(availableHeight,size*TYPE_POLICY.gameLineHeight*TYPE_POLICY.gameLines)+.5){best=size;low=size;}else high=size;}
    inner.style.fontSize=Math.floor(best)+'px';return;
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
 return <div className={classNames.root} ref={well}><div className={classNames.text} ref={text}>{children}</div></div>;
}


