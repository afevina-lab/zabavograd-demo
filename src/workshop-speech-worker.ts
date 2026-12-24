import {createSpeechConstructor,speechTextMaterial} from './speech-constructor.ts';
import {readingFace} from './reading.ts';
import type {SpeechFrames,SpeechOptions,SpeechFrame} from './speech-constructor.ts';
import type {SpeechGraph,SpeechEdge} from './speech-semantics.ts';
import {loadRuntimeLibrary,loadPackedJson,loadSpeechFrames} from './library-loader.ts';
type Preview={version:1;source_sha256:string;summary:{verified:number;drafts:number;relations:number;types:Record<string,{count:number}>;roles:Record<string,unknown>};review:unknown[];candidate:{frames:SpeechFrame[];relations:SpeechEdge[];frameCount:number;relationCount:number;migrated:number;skipped:string[]}|null;candidate_error?:string};
type Request={id:number;type:'init'|'generate';base:string;mode:'canonical'|'candidate';options?:SpeechOptions;expectedSource?:string;reload?:boolean};
const scope=globalThis as unknown as {onmessage:((event:MessageEvent<Request>)=>void)|null;postMessage:(data:unknown)=>void};
let cachedBase='',cached:Promise<Awaited<ReturnType<typeof load>>>|undefined;
async function load(base:string){
 const url=(p:string)=>new URL(p,base).href;
 const [words,frames,graph,preview]=await Promise.all([
  loadRuntimeLibrary(url('../../library.json')),loadSpeechFrames(url('../../grammar-frames.json')),
  loadPackedJson(url('../../semantic-graph.json')) as Promise<SpeechGraph>,
  loadPackedJson(url('speech-preview.json')) as Promise<Preview>
 ]);
 if(preview.version!==1||!/^[a-f0-9]{64}$/.test(preview.source_sha256)||graph.schema!=='semantic_game_graph_v1')throw Error('Некорректная версия речевого материала');
 const constructors={canonical:createSpeechConstructor(words,frames,graph),candidate:null as ReturnType<typeof createSpeechConstructor>|null};
 const mergedFrames=new Map(frames.frames.map(f=>[f.id,f]));
 const mergedGraph=new Map(graph.relations.map(r=>[r.id,r]));
 if(preview.candidate){
  for(const f of preview.candidate.frames)mergedFrames.set(f.id,f);
  for(const r of preview.candidate.relations)mergedGraph.set(r.id,r);
  if(mergedFrames.size!==preview.candidate.frameCount||mergedGraph.size!==preview.candidate.relationCount)throw Error('Несовместимые версии кандидата и библиотеки');
  constructors.candidate=createSpeechConstructor(words,{schema:'speech_frames_game_v1',frames:[...mergedFrames.values()]},{schema:'semantic_game_graph_v1',relations:[...mergedGraph.values()]});
 }
 const byId=new Map(words.map(w=>[w.id,w]));
 const evidence={canonical:new Map(graph.relations.map(r=>[r.id,r])),candidate:mergedGraph};
 const categories=[...new Set(words.flatMap(w=>w.categories||[]).flatMap(p=>p.split('/').map((_,i,a)=>a.slice(0,i+1).join('/'))))].filter(p=>!['Действия','Признаки','Абстрактные понятия','Вспомогательные'].includes(p.split('/')[0])).sort((a,b)=>a.localeCompare(b,'ru'));
 const sounds=[...new Set(words.flatMap(w=>[...Object.keys(w.sounds||{}),...Object.values(w.formMaterials||{}).flatMap(f=>Object.keys(f.sounds||{}))]))].filter(s=>s.trim()&&s!=='V').sort((a,b)=>a.localeCompare(b,'ru'));
 const list=(f:SpeechFrames['frames'])=>f.map(x=>({id:x.id,verb:x.verb_id,label:(byId.get(x.verb_id)?.label||x.verb_id)+' · '+x.semantic_intent,hasAgent:x.roles.some(r=>r.role==='agent'),roles:x.roles.map(r=>r.role)})).sort((a,b)=>a.label.localeCompare(b.label,'ru'));
 return {constructors,preview,categories,sounds,evidence,frames:{canonical:list(frames.frames),candidate:list([...mergedFrames.values()])},byId,words:words.length};
}
scope.onmessage=e=>{const m=e.data;void(async()=>{try{
 if(!cached||cachedBase!==m.base||m.reload){cachedBase=m.base;cached=load(m.base).catch(err=>{cached=undefined;throw err;});}
 const data=await cached;
 if(m.type==='init'){
  scope.postMessage({id:m.id,source:data.preview.source_sha256,summary:data.preview.summary,review:data.preview.review,candidate:data.preview.candidate?{frameCount:data.preview.candidate.frameCount,relationCount:data.preview.candidate.relationCount,migrated:data.preview.candidate.migrated,skipped:data.preview.candidate.skipped}:null,candidateError:data.preview.candidate_error,categories:data.categories,sounds:data.sounds,frames:data.frames,words:data.words});
  return;
 }
 if(m.expectedSource&&m.expectedSource!==data.preview.source_sha256)throw Error('Каталог и генератор относятся к разным снимкам. Обновите мастерскую после публикации.');
 const generator=data.constructors[m.mode];
 if(!generator||!m.options)throw Error('Выбранный источник недоступен');
 const result=generator.generate(m.options);
 const rows=result.items.map(item=>({...item,display:readingFace(speechTextMaterial(item)),evidence:(item.relationIds||[]).flatMap(id=>{const e=data.evidence[m.mode].get(id);return e?[{id,type:e.type,subject:data.byId.get(e.subject_id)?.label||e.subject_id,object:data.byId.get(e.object_id)?.label||e.object_id,inherit:e.inherit_to_subtypes===true}]:[]}),tokens:item.tokens.map(t=>{const w=data.byId.get(t.entryId);return {entryId:t.entryId,label:t.label,role:t.role,lemma:w?.label,phonemes:t.phonemes,eligibleSounds:t.eligibleSounds,category:w?.categories?.[0],image:w?.formMaterials?.[t.label]?.variants?.[0]?.src??(t.label===w?.label?w?.variants?.[0]?.src:undefined)};})}));
 scope.postMessage({id:m.id,...result,items:rows,source:data.preview.source_sha256,mode:m.mode});
 }catch(err){scope.postMessage({id:m.id,error:err instanceof Error?err.message:String(err)});}})();};
