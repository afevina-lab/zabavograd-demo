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
export const lexicalFormats=['image','word','outline','silhouette'] as const;
export const exerciseFormats=['word','image'] as const;
export function formatAvailability(id:FormatId,allowed:readonly FormatId[],hasMaterial=true){
 return !formats[id].implemented?'Формат пока не реализован':!allowed.includes(id)?'Не поддерживается выбранной задачей':!hasMaterial?'Недостаточно материала':undefined;
}

export function formatOptions(allowed:readonly FormatId[],hasMaterial:(id:FormatId)=>boolean=()=>true){
 return (Object.keys(formats) as FormatId[]).map(id=>({
  id,label:formatLabel(id),reason:formatAvailability(id,allowed,hasMaterial(id))
 }));
}
