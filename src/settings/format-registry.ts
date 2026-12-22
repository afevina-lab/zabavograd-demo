import type {Word} from '../material-types.ts';
export const formats={
 image:{label:'Картинка',implemented:true},
 word:{label:'Слово',implemented:true},
 outline:{label:'Контур',implemented:true},
 silhouette:{label:'Силуэт',implemented:true},
 noise:{label:'Зашумлённое изображение',implemented:false},
 sounds:{label:'Звуковая схема',implemented:true},
 syllables:{label:'Слоговая схема',implemented:true},
 number:{label:'Число',implemented:true},
 quantity:{label:'Количество',implemented:true}
} as const;
export type FormatId=keyof typeof formats;
export const formatLabel=(id:FormatId):string=>formats[id].label;
export const basicFaceFormats=['image','word'] as const;
export const lexicalFormats=['image','word','outline','silhouette'] as const;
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

/** Data capability of a single lexical item. Derived artwork still undergoes
 * the existing asynchronous image preparation before it can enter a round. */
export function hasFormatMaterial(w:Word,id:FormatId):boolean{
 switch(id){
  case 'image':case 'silhouette':case 'outline':return !!w.variants?.length;
  case 'word':return !!w.label.trim();
  case 'sounds':return !!w.phonemes?.length;
  case 'syllables':return !!w.syllableCount;
  case 'number':return w.numericValue!==undefined;
  case 'noise':case 'quantity':return false;
 }
}
export function formatMaterial(words:Word[],id:FormatId):Word[]{return words.filter(w=>hasFormatMaterial(w,id));}

/** Composite numeric presentations use the same registered face identifiers. */
export const numericPairFormats={dots:['quantity','quantity'],mixed:['number','quantity']} as const satisfies Record<string,readonly FormatId[]>;
export type NumericPairFormat=keyof typeof numericPairFormats;
export const numericPairLabel=(id:NumericPairFormat):string=>id==='dots'?'Точки':'Цифры и точки';
export function resolveNumericPairFormat(value:string):NumericPairFormat{return Object.prototype.hasOwnProperty.call(numericPairFormats,value)?value as NumericPairFormat:'dots';}
export function numericPairOptions(){return (Object.keys(numericPairFormats) as NumericPairFormat[]).map(id=>({id,label:numericPairLabel(id),faces:numericPairFormats[id]}));}
