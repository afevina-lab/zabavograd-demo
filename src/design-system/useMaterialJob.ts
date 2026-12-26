import {useEffect,useMemo,useState} from 'react';
import type {Word} from '../material-types.ts';
import {runMaterialJob,type MaterialJob,type MaterialResult,type LearningJobResult} from '../material-jobs.ts';
import {libraryNeededForLearning,libraryMaskForLearning} from '../library-requirements.ts';
import {FULL} from '../library-sections.ts';
import {fetchMaterialJob,runtimeHasMask,runtimeMask} from './runtime-worker-client.ts';
type Outcome={result:MaterialResult|null;error:string};
const waiting:Outcome={result:null,error:''},cache=new WeakMap<Word[],Map<string,Outcome>>();
function failure(e:unknown):Outcome{return {result:null,error:e instanceof Error?e.message:'Не удалось подобрать материал.'}}
export function useMaterialJob(words:Word[],job:MaterialJob,game:string,enabled=true){
 const learning=job.kind==='sorting'?undefined:job.learning;
 const needsData=job.kind==='sorting'||libraryNeededForLearning(learning)||(job.kind==='learning'&&!!job.includeUniverse);
 const speechReading=job.kind==='learning'&&!!job.speechReading;
 const required=job.kind==='sorting'||speechReading?FULL:libraryMaskForLearning(learning,game);
 const ready=enabled&&(!needsData||runtimeHasMask(words,required)),offload=ready&&needsData&&(speechReading||runtimeMask(words)!==undefined);
 const key=JSON.stringify(job);
 const [state,setState]=useState<{words:Word[];key:string;outcome:Outcome}|null>(null);
 const direct=useMemo<Outcome>(()=>{if(!ready||offload)return waiting;try{return {result:runMaterialJob(words,job),error:''}}catch(e){return failure(e)}},[words,key,ready,offload]);
 const known=offload?cache.get(words)?.get(key):undefined;
 useEffect(()=>{
  if(!offload||known)return;
  let active=true;
  fetchMaterialJob(words,job).then(result=>{
   const outcome={result,error:''};let store=cache.get(words);if(!store){store=new Map();cache.set(words,store)}
   store.set(key,outcome);if(store.size>12)store.delete(store.keys().next().value!);
   if(active)setState({words,key,outcome});
  }).catch(e=>{if(active)setState({words,key,outcome:failure(e)});});
  return()=>{active=false};
 },[words,key,offload,known]);
 const outcome=offload?(known||(state?.words===words&&state.key===key?state.outcome:waiting)):direct;
 return {...outcome,busy:enabled&&(!ready||offload&&!outcome.result&&!outcome.error)};
}
const empty:LearningJobResult={kind:'learning',automatic:[],manual:[],universe:[]};
export function useLearningJob(words:Word[],job:Extract<MaterialJob,{kind:'learning'}>,game:string,enabled=true){
 const state=useMaterialJob(words,job,game,enabled);
 return {...(state.result?.kind==='learning'?state.result:empty),poolBusy:state.busy,poolError:state.error};
}
