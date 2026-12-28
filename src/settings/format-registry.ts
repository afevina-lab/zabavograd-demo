import {derivedFormats} from '../derived-formats.ts';
import {schemaVariants,type Display,type Word} from '../material-types.ts';
import {syllableSchemeStress} from '../schema-presentation.ts';
export const formats={
 image:{label:'Картинка',implemented:true},
 word:{label:'Слово',implemented:true},
 outline:{label:'Контур',implemented:true},
 silhouette:{label:'Силуэт',implemented:true},
 noise:{label:'Зашумлённое изображение',implemented:true},
 sounds:{label:'Звуковая схема',implemented:true},
 syllables:{label:'Слоговая схема',implemented:true},
 number:{label:'Число',implemented:true},
 quantity:{label:'Количество',implemented:true}
} as const;
/** Material identity, presentation and rendering variation are separate.
 * Metadata below must never imply support in a game without a renderer. */
export const materialUnits={
 letter:'Буква',syllable:'Слог',word:'Слово',phrase:'Словосочетание',
 sentence:'Предложение',riddle:'Загадка',purePhrase:'Чистоговорка',
 tongueTwister:'Скороговорка',text:'Текст',number:'Число',
 expression:'Математическое выражение',figure:'Фигура'
} as const;
export type MaterialUnit=keyof typeof materialUnits;
export const representationVariants={
 ...schemaVariants,
 text:['plain','syllable-split'],
 math:['numeral','expression','comparison','composition'],
 visual:['image','quantity','shape']
} as const;
export type RepresentationVariantGroup=keyof typeof representationVariants;
export type RepresentationVariant=typeof representationVariants[RepresentationVariantGroup][number];
export type FormatId=keyof typeof formats;
export const formatLabel=(id:FormatId):string=>formats[id].label;
export const basicFaceFormats=['image','word'] as const;
export const lexicalFormats=['image','word',...derivedFormats] as const;
export const exerciseFormats=['word','image'] as const;
export type ExercisePresentation=typeof exerciseFormats[number];
export function formatAvailability(id:FormatId,allowed:readonly FormatId[],hasMaterial=true){
 return !formats[id].implemented?'Формат пока не реализован':!allowed.includes(id)?'Не поддерживается выбранной задачей':!hasMaterial?'Недостаточно материала':undefined;
}

export function formatOptions(allowed:readonly FormatId[],hasMaterial:(id:FormatId)=>boolean=()=>true){
 return (Object.keys(formats) as FormatId[]).map(id=>({
  id,label:formatLabel(id),reason:formatAvailability(id,allowed,!allowed.includes(id)||hasMaterial(id))
 }));
}

/** Fixed prompts and responses are visible in the common selector without
 * suggesting that a pedagogically defined face is interchangeable. */
export function fixedFormatOptions(id:FormatId,hasMaterial=true,reason='Формат задан текущей конфигурацией'){
 return formatOptions([id],()=>hasMaterial).map(o=>o.id!==id&&formats[o.id].implemented?{...o,reason}:o);
}

export function displayFormat(display:Display):FormatId{
 switch(display.kind){
  case 'text':{
   const unit=displayUnit(display);
   return unit==='number'||unit==='expression'?'number':'word';
  }
  case 'image':case 'shape':return 'image';
  case 'comparison':return display.srcs?.length?'quantity':'number';
  case 'composition':return 'number';
  case 'quantity':case 'sounds':case 'syllables':return display.kind;
 }
}
/** The same rendering face may depict an isolated word, a phrase or a
 * mathematical expression. Do not infer the learning task from the face. */
export function displayUnit(display:Display):MaterialUnit{
 switch(display.kind){
  case 'text':{
   const value=display.text.trim();
   if(display.unit)return display.unit;
   if(/^\d+$/.test(value))return 'number';
   if(/^[\d\s+−×÷=<>?.,-]+$/.test(value))return 'expression';
   if(/[.!?]$/.test(value)&&/\s/.test(value))return 'sentence';
   if(/\s/.test(value))return 'phrase';
   return 'word';
  }
  case 'comparison':case 'composition':return 'expression';
  case 'shape':return 'figure';
  case 'sounds':case 'syllables':return 'word';
  case 'quantity':return 'number';
  case 'image':return 'word';
 }
}
export function displayVariant(display:Display):RepresentationVariant{
 switch(display.kind){
  case 'text':{
   const unit=displayUnit(display);
   return unit==='number'?'numeral':unit==='expression'?'expression':display.variant??'plain';
  }
  case 'image':return 'image';
  case 'sounds':return display.level;
  case 'syllables':return syllableSchemeStress(display)===undefined?'count':'stress';
  case 'quantity':return 'quantity';
  case 'composition':return 'composition';
  case 'comparison':return 'comparison';
  case 'shape':return 'shape';
 }
}
export type DisplayDescriptor={unit:MaterialUnit;format:FormatId;variant:RepresentationVariant};
/** Canonical description consumed by preview and game renderers. */
export function displayDescriptor(display:Display):DisplayDescriptor{
 return {unit:displayUnit(display),format:displayFormat(display),variant:displayVariant(display)};
}
export function materialFaceAttributes({unit,format,variant}:DisplayDescriptor){
 return {'data-material-unit':unit,'data-material-format':format,'data-material-variant':variant};
}
export function resolveExerciseFace(word:Word|undefined,answer=false){
 const e=word?.exercise;
 if(!e)return undefined;
 const display=answer||e.side==='response'?e.response:e.prompt;
 return {task:e.task,display,descriptor:displayDescriptor(display)};
}
export function exerciseFaceFormat(word:Word|undefined,answer=false):FormatId|undefined{
 return resolveExerciseFace(word,answer)?.descriptor.format;
}

/** Data capability of a single lexical item. Derived artwork still undergoes
 * the existing asynchronous image preparation before it can enter a round. */
export function hasFormatMaterial(w:Word,id:FormatId):boolean{
 switch(id){
  case 'image':case 'silhouette':case 'outline':case 'noise':return !!w.variants?.length;
  case 'word':return !!w.label.trim();
  case 'sounds':return !!w.phonemes?.length;
  case 'syllables':return !!w.syllableCount;
  case 'number':{
   if(typeof w.numericValue==='number'&&Number.isFinite(w.numericValue))return true;
   const text=w.textMaterial;
   return !!text?.text.trim()&&displayDescriptor({kind:'text',...text}).format==='number';
  }
  case 'quantity':return false;
 }
}
export function formatMaterial(words:Word[],id:FormatId):Word[]{return words.filter(w=>hasFormatMaterial(w,id));}

/** Composite numeric presentations use the same registered face identifiers. */
export const numericPairFormats={dots:['quantity','quantity'],mixed:['number','quantity']} as const satisfies Record<string,readonly FormatId[]>;
export type NumericPairFormat=keyof typeof numericPairFormats;
export function resolveNumericPairFormat(value:string):NumericPairFormat{return Object.prototype.hasOwnProperty.call(numericPairFormats,value)?value as NumericPairFormat:'dots';}
export function numericPairOptions(){return (Object.keys(numericPairFormats) as NumericPairFormat[]).map(id=>({id,faces:numericPairFormats[id]}));}
