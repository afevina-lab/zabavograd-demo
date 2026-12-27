import {basicReadingKind,type Word} from './material-types.ts';
import type {Learning} from './learning.ts';
import {attachMaterialProfile} from './material-difficulty-profile.ts';
import {isCanonicalMaterial,canSelectAutomatically} from './material-policy.ts';

/** Age is a hard ceiling. A reserve may be one task band harder, never several. */
export const withinMaterialLevel=(w:Word)=>{
 const p=w.selectionProfile;if(!p)return true;
 const ageAllowed=!!basicReadingKind(w)||!!w.mathBand||p.level>=5||typeof w.acquisitionAge==='number'&&Number.isFinite(w.acquisitionAge)&&w.acquisitionAge<=[3,5,7,12][p.level-1];
 return ageAllowed&&p.band<=Math.min(5,p.level+1);
};
export function eligibleMaterial(w:Word,l:Learning):Word|null{
 const candidate=attachMaterialProfile(w,l);
 return isCanonicalMaterial(candidate)&&(l.selectionMode==='approved'||canSelectAutomatically(candidate))&&withinMaterialLevel(candidate)?candidate:null;
}
export function manualMaterial(w:Word):Word{
 const {selectionProfile,...rest}=w;return {...rest,selectionManual:true};
}
/** Resolve the actual displayed form; never reuse base-word phonetics for it. */
export function formMaterial(w:Word,label:string):Word{
 if(label===w.label)return w;
 const own=w.formMaterials?.[label];
 return {...w,...own,label,phonemes:own?.phonemes??null,sounds:own?.sounds,letters:own?.letters,stressSyllable:undefined,stressedVowel:undefined,readingPhenomena:undefined,syllableCount:own?.syllableCount,type:null,selectionProfile:undefined};
}
/** A pair/group is admissible only when every required lexical member is. */
export function combineMaterial(w:Word,members:Word[],l:Learning):Word|null{
 const checked=[w,...members].map(v=>eligibleMaterial(v,l));
 if(checked.some(v=>!v))return null;
 const profiles=checked.flatMap(v=>v?.selectionProfile?[v.selectionProfile]:[]);
 const hardest=profiles.reduce<typeof profiles[number]|undefined>((a,b)=>!a||b.band>a.band?b:a,undefined);
 const ages=checked.flatMap(v=>typeof v?.acquisitionAge==='number'?[v.acquisitionAge]:[]);
 return {...checked[0]!,weight:Math.min(...checked.map(v=>v!.weight)),...(ages.length?{acquisitionAge:Math.max(...ages)}:{}),...(hardest?{selectionProfile:hardest}:{})};
}
