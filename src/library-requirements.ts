import type {Learning} from './learning.ts';
/** Pure numeric exercises use generated numbers, not dictionary entries.
 * Keep the conservative full-library route for any lexical/speech conditions. */
export function libraryNeededForLearning(l?:Learning):boolean{
 if(!l||l.categoryPaths?.length||l.additional?.length||l.exclusions?.length||l.sounds.length||l.approvedWordIds?.length)return true;
 if(l.mode==='math')return false;
 if(l.mode!=='exercise'||!l.exercise)return true;
 return !(['composition','neighbors','parity'].includes(l.exercise.task)||l.exercise.task==='comparison'&&!l.exercise.quantityPictures);
}
