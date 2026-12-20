import {useLayoutEffect,useRef,type ReactNode} from 'react';
export function SettingsTitle({title,children}:{title:string;children?:ReactNode}){
 const ref=useRef<HTMLSpanElement>(null);
 useLayoutEffect(()=>{
  const text=ref.current!,frame=text.parentElement!;
  const fit=()=>{
   text.style.fontSize='';
   const base=parseFloat(getComputedStyle(frame).fontSize);
   text.style.fontSize=Math.min(base,frame.clientHeight*.44,base*frame.clientWidth*.64/Math.max(1,text.scrollWidth))+'px';
  };
  const observer=new ResizeObserver(fit);observer.observe(frame);fit();
  document.fonts.addEventListener('loadingdone',fit);
  return ()=>{observer.disconnect();document.fonts.removeEventListener('loadingdone',fit)};
 },[title]);
 return <h2 className="v-settings-title"><svg className="zg-game-medallion" viewBox="0 0 400 70" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="zg-title-window-rim" x1="0%" y1="0%" x2="70%" y2="100%"><stop className="zg-title-rim-light" offset="0%"/><stop className="zg-title-rim-mid" offset="38%"/><stop className="zg-title-rim-light" offset="68%"/><stop className="zg-title-rim-mid" offset="100%"/></linearGradient></defs><path className="zg-medallion-exterior" d="M54 10 H143 Q156 10 168 5 Q200 -1 232 5 Q244 10 257 10 H346 Q350 20 362 25 L390 35 L362 45 Q350 50 346 60 H257 Q244 60 232 65 Q200 71 168 65 Q156 60 143 60 H54 Q50 50 38 45 L10 35 L38 25 Q50 20 54 10 Z"/><path className="zg-medallion-window-rim" d="M54 10 H143 Q156 10 168 5 Q200 -1 232 5 Q244 10 257 10 H346 Q350 20 362 25 L390 35 L362 45 Q350 50 346 60 H257 Q244 60 232 65 Q200 71 168 65 Q156 60 143 60 H54 Q50 50 38 45 L10 35 L38 25 Q50 20 54 10 Z" fill="url(#zg-title-window-rim)"/><path className="zg-medallion-window-highlight" d="M54 10 H143 Q156 10 168 5 Q200 -1 232 5 Q244 10 257 10 H346 Q350 20 362 25 L390 35 L362 45 Q350 50 346 60 H257 Q244 60 232 65 Q200 71 168 65 Q156 60 143 60 H54 Q50 50 38 45 L10 35 L38 25 Q50 20 54 10 Z"/><path className="zg-medallion-outer" d="M54 10 H143 Q156 10 168 5 Q200 -1 232 5 Q244 10 257 10 H346 Q350 20 362 25 L390 35 L362 45 Q350 50 346 60 H257 Q244 60 232 65 Q200 71 168 65 Q156 60 143 60 H54 Q50 50 38 45 L10 35 L38 25 Q50 20 54 10 Z"/><path className="zg-medallion-inner" d="M59 16 H143 Q158 16 172 10 Q200 5 228 10 Q242 16 257 16 H341 Q348 27 361 30 L376 35 L361 40 Q348 43 341 54 H257 Q242 54 228 60 Q200 65 172 60 Q158 54 143 54 H59 Q52 43 39 40 L24 35 L39 30 Q52 27 59 16 Z"/><path className="zg-medallion-motif" d="m43 35 7-7 7 7-7 7z m300 0 7-7 7 7-7 7z"/><circle className="zg-medallion-dot" cx="64" cy="35" r="1.7"/><circle className="zg-medallion-dot" cx="336" cy="35" r="1.7"/></svg><span ref={ref} style={{whiteSpace:"nowrap",width:"max-content"}}>{title} ▾</span>{children}</h2>
}
export function PanelTitle({children}:{children:ReactNode}){
 return <h3 className="v-panel-title"><svg className="zg-section-medallion" viewBox="0 0 320 48" preserveAspectRatio="none" aria-hidden="true"><path className="zg-section-outer" d="M28 4H126Q160 -3 194 4H292Q296 14 306 18L319 24 306 30Q296 34 292 44H194Q160 51 126 44H28Q24 34 14 30L1 24 14 18Q24 14 28 4Z"/><path className="zg-section-inner" d="M31 9H126Q160 2 194 9H289Q294 19 307 24Q294 29 289 39H194Q160 46 126 39H31Q26 29 13 24Q26 19 31 9Z"/><path className="zg-section-diamonds" d="M24 24l4 -4 4 4 -4 4z M288 24l4 -4 4 4 -4 4z"/></svg><span>{children}</span></h3>
}
