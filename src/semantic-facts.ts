import type {Word,ImageVariant,SemanticValue} from './material-types.ts';
export type SemanticQuestion='possible_attribute'|'typical_attribute'|'pictured_attribute'|'possible_action'|'typical_action'|'pictured_action'|'voice';
/** No missing entry or merely possible attribute is ever automatically false. */
export function semanticAnswer(word:Word,question:SemanticQuestion,valueId:string,variant?:ImageVariant):true|false|null {
 if(question==='pictured_attribute'||question==='pictured_action'){
  const actual=variant&&word.variants?.find(v=>v.id===variant.id&&v.src===variant.src);
  if(!actual)return null;
  const fact=actual.depictedFacts?.find(f=>f.id===valueId&&f.kind===(question==='pictured_attribute'?'attribute':'action'));
  return fact?fact.polarity==='present':null;
 }
 const f=word.semanticFacts||{};
 let values:SemanticValue[];
 switch(question){
  case 'possible_attribute':values=[...(f.possibleAttributes||[]),...(f.typicalAttributes||[])];break;
  case 'typical_attribute':values=f.typicalAttributes||[];break;
  case 'possible_action':values=[...(f.possibleActions||[]),...(f.typicalActions||[]),...(f.voices||[])];break;
  case 'typical_action':values=[...(f.typicalActions||[]),...(f.voices||[])];break;
  case 'voice':values=f.voices||[];break;
 }
 return values.some(v=>v.id===valueId)?true:null;
}
export function eligibleSemanticNegative(word:Word,question:SemanticQuestion,id:string,variant?:ImageVariant){return semanticAnswer(word,question,id,variant)===false;}
