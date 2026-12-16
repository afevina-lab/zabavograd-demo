import {useMemo,useState} from 'react';
/** A temporary exclusion belongs to one task, never to the library. */
export function useMaterialOmissions<T extends {label:string}>(source:T[],task:object){
 const [state,set]=useState<{task:object;labels:string[]}>();
 const labels=state?.task===task?state.labels:undefined;
 const words=useMemo(()=>labels?source.filter(w=>!labels.includes(w.label)):source,[source,labels]);
 return {words,omit:(label:string)=>set({task,labels:[...labels??[],label]}),restore:labels?()=>set(undefined):undefined};
}
