import {useEffect,useState} from 'react';
import type {Word} from './material-types.ts';
import {loadFamilies} from './library-loader.ts';
import {fetchRuntimeWords} from './design-system/runtime-worker-client.ts';
import {FULL} from './library-sections.ts';

let cachedWords:Word[]|undefined,cachedMask:number|null=null,requestedMask:number|null=null;
const requests=new Map<number,Promise<Word[]>>();
const listeners=new Set<(mask:number)=>void>();
function sharedLibrary(mask:number){
 if(cachedWords&&cachedMask!==null&&(cachedMask&mask)===mask)return Promise.resolve(cachedWords);
 let p=requests.get(mask);if(!p){p=fetchRuntimeWords(mask).then(data=>{if(requestedMask===mask){cachedWords=data;cachedMask=mask}return data}).finally(()=>requests.delete(mask));requests.set(mask,p)}return p;
}
/** Upgrade the view only when a selected task requires additional fields.
 * Previously fetched sections stay cached for the rest of this page. */
export function requestLibrary(mask=FULL){
 const next=(requestedMask??0)|mask;
 if(requestedMask===next)return;requestedMask=next;for(const listener of listeners)listener(next);
}
export function useLibrary(deferred=false){
 const [words,setWords]=useState<Word[]>(()=>cachedWords??[]),[error,setError]=useState('');
 useEffect(()=>{
  let active=true,serial=0;
  const load=(mask:number)=>{const id=++serial;sharedLibrary(mask).then(data=>{if(active&&serial===id){setWords(data);setError('')}}).catch(()=>{if(active&&serial===id)setError('Не удалось загрузить библиотеку. Обновите страницу.')});};
  listeners.add(load);if(!deferred)requestLibrary(FULL);if(requestedMask!==null)load(requestedMask);
  return()=>{active=false;listeners.delete(load)};
 },[deferred]);
 return {words,error};
}
export function useFamilies(enabled=true){
 const [families,setFamilies]=useState<import('./matching.ts').Family[]>([]),[error,setError]=useState('');
 useEffect(()=>{if(!enabled||families.length)return;const c=new AbortController();loadFamilies(import.meta.env.BASE_URL+'semantic-graph.json',c.signal).then(v=>{if(!c.signal.aborted)setFamilies(v)}).catch(()=>{if(!c.signal.aborted)setError('Не удалось загрузить связи животных.')});return()=>c.abort()},[enabled,families.length]);
 return {families,error};
}

