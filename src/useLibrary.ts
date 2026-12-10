import {useEffect,useState} from 'react';
import type {Word} from './material-types.ts';
import {loadFamilies} from './library-loader.ts';
import {fetchRuntimeWords} from './design-system/runtime-worker-client.ts';

let cachedWords:Word[]|undefined,libraryRequest:Promise<Word[]>|undefined;
function sharedLibrary(){if(cachedWords)return Promise.resolve(cachedWords);return libraryRequest??=(fetchRuntimeWords().then(data=>{cachedWords=data;return data}).finally(()=>{libraryRequest=undefined}));}
let requested=false;
const listeners=new Set<()=>void>();
/** The catalog has its own data. Do not fetch dictionary details until an actual task needs them. */
export function requestLibrary(){if(requested)return;requested=true;for(const listener of listeners)listener();}
export function useLibrary(deferred=false){
 const [words,setWords]=useState<Word[]>(()=>cachedWords??[]),[error,setError]=useState('');
 useEffect(()=>{
  let active=true,started=false;
  const load=()=>{if(started)return;started=true;sharedLibrary().then(data=>{if(active)setWords(data)}).catch(()=>{if(active)setError('Не удалось загрузить библиотеку. Обновите страницу.')});};
  listeners.add(load);if(!deferred||requested)load();
  return()=>{active=false;listeners.delete(load)};
 },[deferred]);
 return {words,error};
}
export function useFamilies(enabled=true){
 const [families,setFamilies]=useState<import('./matching.ts').Family[]>([]),[error,setError]=useState('');
 useEffect(()=>{if(!enabled||families.length)return;const c=new AbortController();loadFamilies(import.meta.env.BASE_URL+'semantic-graph.json',c.signal).then(v=>{if(!c.signal.aborted)setFamilies(v)}).catch(()=>{if(!c.signal.aborted)setError('Не удалось загрузить связи животных.')});return()=>c.abort()},[enabled,families.length]);
 return {families,error};
}

