import type {Word} from '../material-types.ts';
import type {TaskPreset} from '../task-presets.ts';
import {loadRuntimeLibrary} from '../library-loader.ts';
import {PHONETICS,MORPHOLOGY,SEMANTICS} from '../library-sections.ts';
import {scopedTopicPresets} from '../settings/task-catalog.ts';
import type {MaterialJob} from '../material-jobs.ts';
import {runRuntimeMaterialJob} from './runtime-material-job.ts';
import {packMaterial,type PackedMaterial} from '../material-job-wire.ts';
export type RuntimeRequest={id:number;url:string;mask:number}&({kind:'library'}|{kind:'topic';topic:TaskPreset;presets:TaskPreset[]}|{kind:'material';job:MaterialJob});
export type RuntimeReply={id:number;ok:true;value:Word[]|TaskPreset[]|PackedMaterial}|{id:number;ok:false;error:string};
const worker=globalThis as unknown as {onmessage:((event:MessageEvent<RuntimeRequest>)=>void)|null;postMessage:(data:RuntimeReply)=>void};
const libraries=new Map<number,Promise<Word[]>>();
function get(url:string,mask:number){let p=libraries.get(mask);if(!p){p=loadRuntimeLibrary(url,undefined,mask).catch(e=>{libraries.delete(mask);throw e});libraries.set(mask,p)}return p;}
worker.onmessage=event=>{const message=event.data;void (async()=>{
 try{const words=await get(message.url,message.kind==='topic'?message.mask|PHONETICS|MORPHOLOGY|SEMANTICS:message.mask),value=message.kind==='library'?words:message.kind==='material'?packMaterial(await runRuntimeMaterialJob(words,message.job,message.url),words):scopedTopicPresets(message.topic,message.presets,words);worker.postMessage({id:message.id,ok:true,value});}
 catch(e){worker.postMessage({id:message.id,ok:false,error:e instanceof Error?e.message:String(e)});}
})();};
