import type {Word} from '../material-types.ts';
import type {TaskPreset} from '../task-presets.ts';
import {loadRuntimeLibrary} from '../library-loader.ts';
import {scopedTopicPresets} from '../settings/task-catalog.ts';
export type RuntimeRequest={id:number;url:string}&({kind:'library'}|{kind:'topic';topic:TaskPreset;presets:TaskPreset[]});
export type RuntimeReply={id:number;ok:true;value:Word[]|TaskPreset[]}|{id:number;ok:false;error:string};
const worker=globalThis as unknown as {onmessage:((event:MessageEvent<RuntimeRequest>)=>void)|null;postMessage:(data:RuntimeReply)=>void};
let library:Promise<Word[]>|undefined;
function get(url:string){return library??=(loadRuntimeLibrary(url).catch(e=>{library=undefined;throw e}));}
worker.onmessage=event=>{const message=event.data;void (async()=>{
 try{const words=await get(message.url),value=message.kind==='library'?words:scopedTopicPresets(message.topic,message.presets,words);worker.postMessage({id:message.id,ok:true,value});}
 catch(e){worker.postMessage({id:message.id,ok:false,error:e instanceof Error?e.message:String(e)});}
})();};
