import type {Word} from '../material-types.ts';
import type {TaskPreset} from '../task-presets.ts';
import {loadRuntimeLibrary} from '../library-loader.ts';
import {FULL,PHONETICS,MORPHOLOGY,SEMANTICS} from '../library-sections.ts';
import {scopedTopicPresets} from '../settings/task-catalog.ts';
import type {RuntimeReply,RuntimeRequest} from './runtime-worker.ts';
import type {MaterialJob} from '../material-jobs.ts';
import {runRuntimeMaterialJob} from './runtime-material-job.ts';
import {unpackMaterial,type PackedMaterial} from '../material-job-wire.ts';
type Input={kind:'library'}|{kind:'topic';topic:TaskPreset;presets:TaskPreset[]}|{kind:'material';job:MaterialJob};
type Result=Word[]|TaskPreset[]|PackedMaterial;
let worker:Worker|undefined,disabled=false,nextId=0;
const pending=new Map<number,{resolve:(r:Result)=>void;reject:(e:Error)=>void;timer:ReturnType<typeof setTimeout>}>();
function stop(reason:string){
 disabled=true;worker?.terminate();worker=undefined;
 for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error(reason));}pending.clear();
}
function getWorker(){
 if(disabled||typeof Worker==='undefined')throw Error('Worker unavailable');
 if(!worker){
  worker=new Worker(new URL('./runtime-worker.ts',import.meta.url),{type:'module'});
  worker.onmessage=(event:MessageEvent<RuntimeReply>)=>{const data=event.data,p=pending.get(data.id);if(!p)return;pending.delete(data.id);clearTimeout(p.timer);if(data.ok)p.resolve(data.value);else p.reject(Error(data.error));};
  worker.onerror=()=>stop('Runtime worker failed');
  worker.onmessageerror=()=>stop('Runtime worker message failed');
 }
 return worker;
}
const libraryUrl=()=>new URL(import.meta.env.BASE_URL+'library.json',location.href).href;
function ask(input:Input,mask:number):Promise<Result>{
 return new Promise((resolve,reject)=>{let w:Worker;try{w=getWorker()}catch(e){reject(e);return}const id=++nextId;
  const timer=setTimeout(()=>stop('Runtime worker timed out'),60000);
  pending.set(id,{resolve,reject,timer});
  try{w.postMessage({...input,id,mask,url:libraryUrl()} satisfies RuntimeRequest)}catch(e){clearTimeout(timer);pending.delete(id);reject(e)}
 });
}
const canonical=new WeakMap<Word[],number>();
export function runtimeMask(words:Word[]){return canonical.get(words)}
export function runtimeHasMask(words:Word[],required:number){const mask=runtimeMask(words);return !!words.length&&(mask===undefined||(mask&required)===required)}
export async function fetchRuntimeWords(mask=FULL):Promise<Word[]>{
 let words:Word[];
 try{words=await ask({kind:'library'},mask) as Word[];}catch{words=await loadRuntimeLibrary(libraryUrl(),undefined,mask);}
 canonical.set(words,mask);return words;
}
export async function fetchScopedTopic(topic:TaskPreset,presets:TaskPreset[],words:Word[]):Promise<TaskPreset[]>{
 const mask=runtimeMask(words);
 if(mask===undefined)return scopedTopicPresets(topic,presets,words);
 const required=mask|PHONETICS|MORPHOLOGY|SEMANTICS;
 try{return await ask({kind:'topic',topic,presets:presets.filter(p=>p.learning.exercise)},required) as TaskPreset[];}
 catch{return scopedTopicPresets(topic,presets,(mask&required)===required?words:await loadRuntimeLibrary(libraryUrl(),undefined,required));}
}

export async function fetchMaterialJob(words:Word[],job:MaterialJob){
 const mask=runtimeMask(words);
 if(mask===undefined||disabled)return runRuntimeMaterialJob(words,job,libraryUrl());
 try{return unpackMaterial(await ask({kind:'material',job},mask) as PackedMaterial,words);}
 catch{return runRuntimeMaterialJob(words,job,libraryUrl());}
}
