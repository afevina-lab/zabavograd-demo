import {useLayoutEffect,useRef} from 'react';

/** Measure in layout pixels so a rotating or flipped card never changes its type size. */
export function CaptionText({children}:{children:string}){
 const ref=useRef<HTMLSpanElement>(null);
 useLayoutEffect(()=>{
  const box=ref.current!,text=box.firstElementChild as HTMLElement;
  function fit(){
   const width=box.clientWidth;
   if(!width)return;
   const size=Math.max(14,Math.min(30,width*.19));
   text.style.fontSize=size+'px';
   if(text.offsetWidth>width){
    text.style.fontSize=Math.max(14,Math.floor(size*width/text.offsetWidth))+'px';
   }
   // Preserve the minimum letter height even for a long label on a phone.
   text.style.transform='scaleX('+Math.min(1,width/Math.max(1,text.offsetWidth))+')';
  }
  const observer=new ResizeObserver(fit);
  observer.observe(box);
  fit();
  document.fonts.ready.then(()=>{if(box.isConnected)fit()});
  return ()=>observer.disconnect();
 },[children]);
 return <span className="v-caption-text" ref={ref} title={children}><span>{children}</span></span>;
}
