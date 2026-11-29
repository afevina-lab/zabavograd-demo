import {useEffect,useRef} from 'react';
/** A deadline belongs to one step. Pauses preserve elapsed time; callbacks fire once. */
export function usePausableDeadline(key:string|null,paused:boolean,duration:number,onComplete:()=>void){
 const state=useRef({key:null as string|null,left:duration,done:false});
 const callback=useRef(onComplete);callback.current=onComplete;
 const pause=useRef(paused);pause.current=paused;
 useEffect(()=>{
  if(state.current.key!==key)state.current={key,left:duration,done:false};
  if(key===null||paused||state.current.done)return;
  const start=performance.now(),current=state.current;
  const timer=setTimeout(()=>{if(current!==state.current||current.done||pause.current)return;current.done=true;callback.current()},Math.max(0,current.left));
  return()=>{clearTimeout(timer);if(!current.done)current.left=Math.max(0,current.left-(performance.now()-start));};
 },[key,paused,duration]);
}
