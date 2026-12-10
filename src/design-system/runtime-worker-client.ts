import type {Word} from '../material-types.ts';
import type {TaskPreset} from '../task-presets.ts';
import {loadRuntimeLibrary} from '../library-loader.ts';
import {scopedTopicPresets} from '../settings/task-catalog.ts';
import type {RuntimeReply,RuntimeRequest} from './runtime-worker.ts';
type Input={kind:'library'}|{kind:'topic';topic:TaskPreset;presets:TaskPreset[]};
type Result=Word[]|TaskPreset[];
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
function ask(input:Input):Promise<Result>{
 return new Promise((resolve,reject)=>{let w:Worker;try{w=getWorker()}catch(e){reject(e);return}const id=++nextId;
  const timer=setTimeout(()=>stop('Runtime worker timed out'),60000);
  pending.set(id,{resolve,reject,timer});
  try{w.postMessage({...input,id,url:libraryUrl()} satisfies RuntimeRequest)}catch(e){clearTimeout(timer);pending.delete(id);reject(e)}
 });
}
let canonical:Word[]|undefined;
export async function fetchRuntimeWords():Promise<Word[]>{
 try{canonical=await ask({kind:'library'}) as Word[];}catch{canonical=await loadRuntimeLibrary(libraryUrl());}
 return canonical;
}
export async function fetchScopedTopic(topic:TaskPreset,presets:TaskPreset[],words:Word[]):Promise<TaskPreset[]>{
 // Preserve caller-specific material (e.g. filtered/custom libraries) exactly.
 if(words!==canonical||disabled)return scopedTopicPresets(topic,presets,words);
 try{return await ask({kind:'topic',topic,presets:presets.filter(p=>p.learning.exercise)}) as TaskPreset[];}
 catch{return scopedTopicPresets(topic,presets,words);}
}
