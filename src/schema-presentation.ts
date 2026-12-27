import type {SoundSchemeDisplay,SyllableSchemeDisplay} from './material-types.ts';

export function soundSchemeRole(token:string){
 const letter=token.replace(/[’']/g,'');
 if(letter&&'аэоуыи'.includes(letter))return 'vowel';
 return token!==letter||['ч','щ','й'].includes(letter)?'soft':'hard';
}

/** School schemes use one divided cell for an existing consonant–vowel fusion. */
export function soundSchemeCells({tokens,level}:SoundSchemeDisplay){
 const cells:string[][]=[];
 for(let index=0;index<tokens.length;index++){
  const token=tokens[index],next=tokens[index+1];
  if(level==='school'&&next&&soundSchemeRole(token)!=='vowel'&&soundSchemeRole(next)==='vowel'){
   cells.push([token,next]);
   index++;
  }else cells.push([token]);
 }
 return cells;
}

/** Older displays carry only the 1-based position of stress. */
export function syllableSchemeStress({count,variant,stress}:SyllableSchemeDisplay){
 return variant!=='count'&&stress!==undefined&&Number.isInteger(stress)&&stress>=1&&stress<=count?stress:undefined;
}
