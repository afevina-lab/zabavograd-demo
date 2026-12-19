import {useEffect,useRef} from 'react';
// Wait for the new selection to be computed before launching it.
export function useFreshRound(shuffle:()=>void,start:()=>void,busy=false){
 const pending=useRef(false);
 useEffect(()=>{
  if(!pending.current||busy)return;
  pending.current=false;
  start();
 });
 return ()=>{pending.current=true;shuffle()};
}
