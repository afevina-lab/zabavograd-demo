import {basicReadingKind,type Word} from './material-types.ts';
import {availableMaterial} from './material-policy.ts';
import {countingImage} from './exercise-generator.ts';
import {requiresTextMaterial} from './reading.ts';
import type {Learning} from './learning.ts';
import type {FormatId} from './settings/format-registry.ts';
export type TransformationMode='small'|'many'|'reading';
export type TransformationPhase='question'|'transforming'|'answer';
export function transformationAnswer(word:Word,mode:TransformationMode):string|null{
 if(mode==='reading')return word.label;
 const form=mode==='small'?(word.verifiedForms?.diminutive||word.suggestedForms?.diminutive):(word.verifiedForms?.plural||word.suggestedForms?.plural||word.inflections?.nomn_plur);
 return typeof form==='string'&&form.trim()?form.trim():null;
}
export function transformationEligibility(word:Word,mode:TransformationMode,learningMode:string):'eligible'|'missing-image'|'unverified-form'|'missing-form-phonetics'{
 if(mode==='reading'&&basicReadingKind(word))return 'eligible';
 if(!word.variants?.length)return 'missing-image';
 if(mode==='many'&&word.autoQuantityAllowed!==undefined&&(!word.autoQuantityAllowed||!countingImage(word)))return 'missing-image';
 if(!transformationAnswer(word,mode))return 'unverified-form';
 if(mode!=='reading'&&!['any','lexical'].includes(learningMode)&&!word.formMaterials?.[transformationAnswer(word,mode)!]?.phonemes?.length)return 'missing-form-phonetics';
 return 'eligible';
}
export function transformationWords(words:Word[]){return availableMaterial(words,true)}
export function transformationResult(mode:TransformationMode,answer:boolean){return {kind:mode==='reading'&&!answer?'word':'image',scale:mode==='small'&&answer?.5:1,count:mode==='many'&&answer?7:1} as const}

/** A restored mode cannot override the text required by a reading task.
 * Exercise and arithmetic cards already have their own prepared prompt/answer. */
export function compatibleTransformationMode(mode:TransformationMode,learning:Learning):TransformationMode{
 return learning.mode==='math'||learning.mode==='exercise'||requiresTextMaterial(learning)||!['small','many','reading'].includes(mode)?'reading':mode;
}
export function transformationFaceFormat(mode:TransformationMode,answer:boolean,word?:Word):FormatId{
 const result=transformationResult(mode,answer);
 if(word&&(basicReadingKind(word)||word.textMaterial))return 'word';
 return result.kind==='word'?'word':result.count>1?'quantity':'image';
}

export function transformationArtwork(word:Word,mode:TransformationMode){
 return (mode==='many'?countingImage(word):undefined)||word.variants?.[0];
}
