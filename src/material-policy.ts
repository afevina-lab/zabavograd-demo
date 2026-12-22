import {hasFormatMaterial} from './settings/format-registry.ts';
import type {Word} from './material-types.ts';

/** Historical aliases are references, not selectable material. */
export function isCanonicalMaterial(word:Word):boolean {return !word.speechName&&!word.aliasOf&&!word.dataDisputed;}
/** Availability is independent of teaching eligibility and random selection weight. */
export function hasMaterial(word:Word,pictures=false):boolean {
 return isCanonicalMaterial(word)&&(!pictures||hasFormatMaterial(word,'image'));
}
export function canSelectAutomatically(word:Word):boolean {
 return isCanonicalMaterial(word)&&Number.isFinite(word.weight)&&word.weight>0;
}
/** Compatibility filter for the existing R practice option, using current sounds. */
export function hasROpposition(word:Word):boolean {
 if(word.phonemes===null)return true;
 return word.phonemes?word.phonemes.some(s=>["р'",'л',"л'",'й',"й'"].includes(s)):word.opposition.length>0;
}
export function materialWeight(word:Word,lexical=false):number {
 return lexical?(word.taskWeights?.lexical_topic??word.weight):word.weight;
}
export function availableMaterial(words:Word[],pictures=false,automatic=true):Word[] {
 return words.filter(word=>hasMaterial(word,pictures)&&(!automatic||canSelectAutomatically(word)));
}
/** A word-face matching game needs distinguishable captions; the library keeps every sense. */
export function distinctCaptions(words:Word[]):Word[]{
 const seen=new Map<string,Word>();
 for(const word of words){const caption=word.label.normalize('NFC').toLowerCase(),prior=seen.get(caption);if(!prior||word.selectionProfile&&prior.selectionProfile&&word.selectionProfile.band<prior.selectionProfile.band)seen.set(caption,word);}
 return [...seen.values()];
}
