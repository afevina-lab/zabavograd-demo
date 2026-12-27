export const derivedFormats=['outline','silhouette','noise'] as const;
export type DerivedFormat=typeof derivedFormats[number];
export type Mechanic='memory'|'matching'|'sorting'|'conveyor'|'transformations'|'maze';
export type TextMaterialUnit='letter'|'syllable'|'word'|'phrase'|'sentence'|'riddle'|'purePhrase'|'tongueTwister'|'text';
export type TextMaterialSource={kind:'speech-constructor';entryIds:readonly string[];frameId?:string;model?:string;relationIds?:readonly string[]};
export type TextMaterial={text:string;unit?:TextMaterialUnit|'number'|'expression';source?:TextMaterialSource};
export type TextDisplay=TextMaterial&{kind:'text';variant?:'syllable-split'};
export const schemaVariants={
 sound:['positions','sounds','school'],
 syllable:['count','stress'],
} as const;
export type SoundSchemeVariant=typeof schemaVariants.sound[number];
export type SyllableSchemeVariant=typeof schemaVariants.syllable[number];
export type SoundSchemeDisplay={kind:'sounds';tokens:string[];level:SoundSchemeVariant;positions?:number[];targetSound?:string;stress?:number};
export type SyllableSchemeDisplay={kind:'syllables';count:number;variant?:SyllableSchemeVariant;stress?:number};
export type Display=TextDisplay|{kind:'image';src:string;label:string;scale?:number}|SoundSchemeDisplay|SyllableSchemeDisplay|{kind:'quantity';count:number;srcs:string[];seed:number;labels?:string[]}|{kind:'composition';whole:number|null;parts:[number|null,number|null]}|{kind:'comparison';left:number;right:number;operator?:string;srcs?:string[];seed:number}|{kind:'shape';shape:string;color?:string;scale?:number};
export type Exercise={task:string;prompt:Display;response:Display;side?:'prompt'|'response';group:string;sourceId?:string;expected?:boolean};
export type SemanticValue={id:string;label:string;facet?:string};
export type LexicalFacts={possibleAttributes?:SemanticValue[];typicalAttributes?:SemanticValue[];possibleActions?:SemanticValue[];typicalActions?:SemanticValue[];voices?:SemanticValue[]};
export type DepictedFact=SemanticValue&{kind:'attribute'|'action';polarity:'present'|'absent'};
export type CategoryTypicality='prototype'|'typical'|'atypical'|'conditional';
export type Characteristicness='characteristic'|'allowed'|'contextual';
export type ScopedLexicalContext={label:string;role:string;target_id?:string;target_label?:string;category_path?:string};
export type ScopedRelation={type:string;direction:string;target_id:string;target_label:string;characteristicness?:Characteristicness};
export type ImageVariant={sceneView?:'outline'|'silhouette'|'same';lexicalContext?:ScopedLexicalContext[];scopedRelations?:ScopedRelation[];depictedCount?:number;quantityUnit?:'inferred';id:string;src:string;depictedFacts?:DepictedFact[];derived?:Partial<Record<DerivedFormat,string>>;bounds?:{x:number;y:number;width:number;height:number;sourceWidth:number;sourceHeight:number}};
export type MemoryMode='word-word'|'word-image'|'image-image'|`image-${DerivedFormat}`;
export type SoundOccurrence={position:string;before:string|null;after:string|null;index?:number;cluster?:string|null;letter?:string|null;letterIndex?:number|null;alignment?:string;eligibility?:string};
export type FormMaterial={variants?:ImageVariant[];formRole?:'diminutive'|'plural'|'singular'|'alternative';sourceId?:string;diminutiveImageAllowed?:boolean;label:string;weight:number;acquisitionAge?:number;ageSource:'own'|'inherited'|'unknown';phonemes?:string[]|null;sounds?:Record<string,SoundOccurrence[]>;letters?:Record<string,{index:number;position:string|null}[]>;syllableCount?:number;dataDisputed?:boolean};
export type Word = {textMaterial?:TextMaterial;pairExclusions?:{type:string;targetIds:string[];targetCategories:string[]}[];genusAncestors?:{id:string;lemma:string}[];government?:{case:string;preposition:string;role:string;participants:string[]}[];riddles?:{id:string;text:string;answer:string;variantId?:string;textOnly?:boolean;sourceUrl?:string}[];speechName?:{family:string;gender:'masc'|'femn';style:'short'|'full'|'affectionate';usage:'child_speech_participant'};numericValue?:number;meaning?:string|null;partOfSpeech?:string|null;grammar?:Record<string,unknown>;autoQuantityAllowed?:boolean;formMaterials?:Record<string,FormMaterial>;selectionManual?:boolean;selectionPriority?:number;mathBand?:1|2|3|4|5;selectionProfile?:{level:1|2|3|4|5;band:1|2|3|4|5;lexical:boolean};categoryTypicality?:Record<string,CategoryTypicality>;acquisitionAge?:number;imageability?:'high'|'medium'|'low'|'very_low';offspringOf?:string;exercise?:Exercise;relations?:{type:string;targetId:string;label:string;characteristicness?:Characteristicness;forms?:Record<string,string>}[];translations?:Record<string,{text:string;article?:string;countable?:boolean;number?:string;disputed?:boolean}>;countForms?:{one:string;two:string;five:string};readingPhenomena?:{vowelReduction:boolean;consonantChange:boolean}|null;stressSyllable?:number;stressedVowel?:string;syllableCount?:number;gender?:string;inflections?:Record<string,string>;dataDisputed?:boolean;semanticFacts?:LexicalFacts;attributeFacet?:string;aliasOf?:string;formRole?:'diminutive'|'plural'|'singular'|'alternative';formWeight?:number;formOf?:string;diminutiveImageAllowed?:boolean;answer?:string;suggestedForms?:{diminutive?:string;plural?:string};verifiedForms?:{diminutive?:string;plural?:string};materialKind?:"syllables"|"letters";syllableParts?:Word[];syllablePattern?:string;letters?:Record<string,{index:number;position:string|null}[]>;taskWeights?:{lexical_topic?:number};categories?:string[];phonemes?:string[]|null;variants?:ImageVariant[];sounds?:Record<string,SoundOccurrence[]>;id:string;label:string;topic:string|null;subcategory:string|null;position:string;type:number|null;opposition:string[];weight:number;images:number|null};
type ReadingMaterialFields=Pick<Word,'materialKind'|'textMaterial'>;
export function textMaterialUnit(word:ReadingMaterialFields):TextMaterial['unit']{
 return word.textMaterial?.unit??(word.materialKind==='letters'?'letter':word.materialKind==='syllables'?'syllable':undefined);
}
/** The UI keeps plural content keys for its saved selections. */
export function basicReadingKind(word:ReadingMaterialFields){
 const unit=textMaterialUnit(word);
 return unit==='letter'?'letters':unit==='syllable'?'syllables':undefined;
}
export type Filters = {longStructures?:number[];topic:string;subcategory:string;position:string;types:number[];untyped:boolean;noOpposition:boolean};

