import type {Word} from './material-types.ts';
import {FULL,sections,mergeLibraryParts,type LibraryIndex,type LibraryPart} from './library-sections.ts';

export function validateRuntimeLibrary(value:unknown):Word[]{
 if(!Array.isArray(value))throw Error('Библиотека должна быть массивом.');
 const ids=new Set<string>();
 for(const word of value){
  if(!word||typeof word.id!=='string'||!word.id||ids.has(word.id)||typeof word.label!=='string'||!Number.isFinite(word.weight)||!Array.isArray(word.opposition))throw Error('Некорректная запись библиотеки.');
  ids.add(word.id);
 }
 return value as Word[];
}
export async function loadLibrary(url:string,signal?:AbortSignal):Promise<Word[]>{
 const response=await fetch(url,{signal,cache:'no-store'});
 if(!response.ok)throw Error(`Не удалось открыть библиотеку: ${response.status}`);
 return validateRuntimeLibrary(await response.json());
}
export async function loadFamilies(url:string,signal?:AbortSignal){
 const data=await loadPackedJson(url,signal) as {families?:unknown};
 if(!Array.isArray(data.families))throw Error('Некорректные связи.');
 return data.families as import('./matching.ts').Family[];
}

/** Static Pages can serve precompressed files without special HTTP headers.
 * If a host/browser cannot decode them, the exact canonical JSON is available. */
export async function loadPackedJson(url:string,signal?:AbortSignal):Promise<unknown>{
 if(typeof DecompressionStream!=='undefined'){
  try{
   const response=await fetch(url+'.gz',{signal,cache:'no-cache'});
   if(response.ok&&response.body){
    const reader=new Response(response.body.pipeThrough(new DecompressionStream('gzip')));
    return await reader.json();
   }
  }catch(e){if(signal?.aborted)throw e;}
 }
 const response=await fetch(url,{signal,cache:'no-cache'});
 if(!response.ok)throw Error('Не удалось загрузить данные: '+response.status);
 return response.json();
}
const runtimeParts=new Map<string,Promise<unknown>>();
function loadPart(url:string){let existing=runtimeParts.get(url);if(!existing){existing=loadPackedJson(url).catch(e=>{runtimeParts.delete(url);throw e});runtimeParts.set(url,existing)}return existing;}
export async function loadRuntimeLibrary(url:string,signal?:AbortSignal,mask=FULL):Promise<Word[]>{
 const base=new URL('.',url).href;
 try{
  const index=await loadPart(base+'library-index.json') as LibraryIndex;
  const parts=await Promise.all(sections.filter(([,bit])=>mask&bit).map(async([name])=>{
   const p=await loadPart(base+'library-sections/'+name+'.json') as LibraryPart;
   if(p.section!==name)throw Error('Incorrect runtime section');return p;
  }));
  if(signal?.aborted)throw new DOMException('Aborted','AbortError');
  return validateRuntimeLibrary(mergeLibraryParts(index,parts));
 }catch(e){
  if(signal?.aborted)throw e;
  // A mixed deployment or a legacy offline copy may lack the split assets.
  // Never select from a partially reconstructed library.
  return validateRuntimeLibrary(await loadPackedJson(url,signal));
 }
}

/** Load only when a speech task is selected; keep the canonical packed export. */
export async function loadSpeechFrames(url:string,signal?:AbortSignal):Promise<import('./speech-constructor.ts').SpeechFrames>{
 const value=await loadPackedJson(url,signal) as import('./speech-constructor.ts').SpeechFrames;
 if(value?.schema!=='speech_frames_game_v1'||!Array.isArray(value.frames))throw Error('Некорректные грамматические рамки.');
 return value;
}
export async function loadSpeechGraph(url:string,signal?:AbortSignal):Promise<import('./speech-semantics.ts').SpeechGraph>{
 const value=await loadPackedJson(url,signal) as import('./speech-semantics.ts').SpeechGraph;
 if(value?.schema!=='semantic_game_graph_v1'||!Array.isArray(value.relations))throw Error('Некорректный граф речевого материала.');
 return value;
}
