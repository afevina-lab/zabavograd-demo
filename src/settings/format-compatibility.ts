import {formats,formatOptions,formatMaterial,lexicalFormats,type FormatId,type ExercisePresentation,exerciseFormats} from './format-registry.ts';
import {exercisePresentations,isBinaryGame} from '../task-registry.ts';
import {learningPool,type Learning} from '../learning.ts';
import {requiresTextMaterial,includesSyllables} from '../reading.ts';
import type {Word,Filters} from '../material-types.ts';
import {validExercisePool} from '../exercise-generator.ts';

export function compatibleFormats(l:Learning,supported:readonly FormatId[],otherFaces:readonly FormatId[]=[]):FormatId[]{
 const allowed:readonly FormatId[]=l.mode==='exercise'&&l.exercise?exercisePresentations(l.exercise):l.mode==='math'?['number']:includesSyllables(l)||requiresTextMaterial(l)&&!otherFaces.includes('word')?['word']:lexicalFormats;
 return supported.filter(id=>allowed.includes(id));
}

export function materialFormatOptions(words:Word[],allowed:readonly FormatId[],minimum=1){
 return formatOptions(allowed,id=>formatMaterial(words,id).length>=minimum);
}

/** A single source for compatibility, including a mechanical data predicate.
 * For a shared face (e.g. sorting), every affected learning configuration must
 * accept the face. The caller supplies the actual renderer's capabilities. */
export function compatibleFormatOptions(learnings:readonly Learning[],supported:readonly FormatId[],hasMaterial:(id:FormatId)=>boolean=()=>true,otherFaces:readonly FormatId[]=[]){
 const allowed=supported.filter(id=>learnings.every(l=>compatibleFormats(l,supported,otherFaces).includes(id)));
 return formatOptions(allowed,hasMaterial).map(o=>!allowed.includes(o.id)&&o.id!=='word'&&supported.includes(o.id)&&formats[o.id].implemented&&
  learnings.some(l=>l.mode!=='math'&&l.mode!=='exercise'&&requiresTextMaterial(l)&&!otherFaces.includes('word'))?{...o,reason:'Для задания необходим текстовый материал'}:o);
}

/** Shared face selector: mechanics supply supported formats, not pedagogical restrictions. */
export function faceFormatOptions(words:Word[],l:Learning,supported:readonly FormatId[],otherFaces:readonly FormatId[],minimum=1){
 return compatibleFormatOptions([l],supported,id=>formatMaterial(words,id).length>=minimum,otherFaces);
}

// Cache complete candidate configurations, not the currently displayed selection.
// A topic, target, language, exclusion, difficulty or requested count changes the key.
const cache=new WeakMap<Word[],Map<string,ReturnType<typeof formatOptions>>>();
export function taskFormatOptions(words:Word[],f:Filters,l:Learning,supported:readonly FormatId[]=exerciseFormats,minimum=1,otherFaces:readonly FormatId[]=[]){
 const key=JSON.stringify([f,l,supported,minimum,otherFaces]);
 let entries=cache.get(words);
 if(!entries){entries=new Map();cache.set(words,entries);}
 const previous=entries.get(key);if(previous)return previous;
 const options=compatibleFormatOptions([l],supported,id=>{
  if(l.mode!=='exercise'||!l.exercise)return formatMaterial(learningPool(words,f,l),id).length>=minimum;
  if(!isExercisePresentation(id))return false;
  const exercise={...l.exercise,presentation:id};
  const rows=learningPool(words,f,{...l,exercise});
  // A sorting group's target deliberately limits it to one answer class.
  if(exercise.game==='sorting'&&exercise.target)return rows.length>=minimum;
  if(isBinaryGame(exercise.game)&&!exercise.target&&rows.every(w=>w.exercise?.expected===undefined))
   return new Set(rows.map(w=>w.exercise?.group)).size>=2&&rows.length>=minimum;
  return rows.length>=minimum&&validExercisePool(rows,exercise.game);
 },otherFaces);
 if(entries.size>=64)entries.clear();
 entries.set(key,options);
 return options;
}
function isExercisePresentation(id:FormatId):id is ExercisePresentation{return (exerciseFormats as readonly FormatId[]).includes(id);}

export {exercisePresentations,resolveExercisePresentation} from '../task-registry.ts';
