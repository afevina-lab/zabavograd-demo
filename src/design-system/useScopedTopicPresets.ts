import {useEffect,useState} from 'react';
import type {Word} from '../material-types.ts';
import type {TaskPreset} from '../task-presets.ts';
import {fetchScopedTopic} from './runtime-worker-client.ts';
const empty:TaskPreset[]=[];
const cache=new WeakMap<Word[],Map<string,TaskPreset[]>>();
export function useScopedTopicPresets(topic:TaskPreset|undefined,presets:TaskPreset[],words:Word[],enabled:boolean){
 const key=topic&&enabled&&words.length?JSON.stringify([topic.id,topic.learning.categoryPaths,topic.learning.categoryPathsExact,presets.map(p=>p.id)]):'';
 const [result,setResult]=useState<{key:string;words:Word[];presets:TaskPreset[]}|null>(null);
 useEffect(()=>{
  if(!key||!topic)return;
  let active=true;const old=cache.get(words)?.get(key);
  if(old){setResult({key,words,presets:old});return;}
  fetchScopedTopic(topic,presets,words).then(value=>{let store=cache.get(words);if(!store){store=new Map();cache.set(words,store)}store.set(key,value);if(active)setResult({key,words,presets:value});}).catch(()=>{if(active)setResult({key,words,presets:empty});});
  return()=>{active=false};
 },[key,words,presets,topic]);
 return result?.key===key&&result.words===words?result.presets:empty;
}
