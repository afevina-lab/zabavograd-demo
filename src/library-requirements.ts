import {CORE,FULL,PHONETICS,MORPHOLOGY,SEMANTICS,TRANSLATIONS} from './library-sections.ts';
import type {Learning} from './learning.ts';
/** Pure numeric exercises use generated numbers, not dictionary entries.
 * Keep the conservative full-library route for any lexical/speech conditions. */
export function libraryNeededForLearning(l?:Learning):boolean{
 if(!l||l.categoryPaths?.length||l.additional?.length||l.exclusions?.length||l.sounds.length||l.approvedWordIds?.length)return true;
 if(l.mode==='math')return false;
 if(l.mode!=='exercise'||!l.exercise)return true;
 return !(['composition','neighbors','parity'].includes(l.exercise.task)||l.exercise.task==='comparison'&&!l.exercise.quantityPictures);
}

/** Sections are additive. Keep a conservative full-data route for nested
 * rules, manual/saved material and games with multi-group or distractor logic. */
export function libraryMaskForLearning(l:Learning|undefined,game:string):number{
 if(!l||!['memory','matching'].includes(game)||l.additional?.length||l.exclusions?.length||l.approvedWordIds?.length||l.selectionMode==='approved')return FULL;
 if(l.namingLanguage)return FULL;
 const speech=PHONETICS|MORPHOLOGY;
 if(l.mode==='any'||l.mode==='lexical')return l.sounds.length||l.excludedSounds?.length?speech:CORE;
 if(['reading','automation','differentiation','search','structure'].includes(l.mode))return speech;
 if(l.mode==='exercise'){
  const task=l.exercise?.task||'';
  if(['number-quantity','comparison','figure-name','object-shape'].includes(task))return CORE;
  if(['sound-analysis','sound-count','syllable-count','syllable-schema','stressed-vowel','first-sound','last-sound','vowel-consonant','sound-presence','hard-soft','voiced-voiceless','same-first','same-last'].includes(task))return PHONETICS;
  if(['one-many','diminutive','gender','speech-count'].includes(task))return speech;
  if(task==='translation')return speech|TRANSLATIONS;
  return speech|SEMANTICS;
 }
 return FULL;
}
