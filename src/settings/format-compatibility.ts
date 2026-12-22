import {formatOptions,type FormatId} from './format-registry.ts';
import {taskById} from '../task-registry.ts';
import {learningPool,type Learning} from '../learning.ts';
import type {Word,Filters} from '../material-types.ts';
export function compatibleFormats(l:Learning, supported:readonly FormatId[]):FormatId[]{
 const task=l.mode==='exercise'?taskById(l.exercise?.task||''):undefined;
 const allowed:readonly FormatId[]=task?task.presentations:l.mode==='math'?['word','number']:l.mode==='reading'?['word']:['image','word','outline','silhouette'];
 return supported.filter(id=>allowed.includes(id));
}
export function formatMaterial(words:Word[],id:FormatId):Word[]{
 if(['image','outline','silhouette'].includes(id))return words.filter(w=>!!w.variants?.length);
 if(id==='sounds')return words.filter(w=>!!w.phonemes?.length);
 if(id==='syllables')return words.filter(w=>!!w.syllableCount);
 if(id==='number')return words.filter(w=>w.numericValue!==undefined);
 return words;
}
export function taskFormatOptions(words:Word[],f:Filters,l:Learning,supported:readonly FormatId[],minimum=1){
 const allowed=compatibleFormats(l,supported);
 const pool=learningPool(words,f,l);
 return formatOptions(allowed,id=>!allowed.includes(id)||formatMaterial(pool,id).length>=minimum);
}
