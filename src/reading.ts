import {materialLevel,readingLengths,readingPatternBands,difficultyShares} from './material-difficulty-profile.ts';
import {readingPhenomena} from './reading-phenomena.ts';
import type {TextDisplay,TextMaterial,Word,MemoryMode} from './material-types.ts';
import type {Learning} from './learning.ts';

export const vowels=[...'аеёиоуыэюя'];
export const consonants=[...'бвгджзйклмнпрстфхцчшщ'];
export const alphabet=[...'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'];
export const syllablePatterns={
 VV:'Гласный + гласный',
 CV:'Прямые: согласный + гласный',
 VC:'Обратные: гласный + согласный',
 VCV:'Гласный + согласный + гласный',
 CCV:'Согласный + согласный + гласный',
 VCC:'Гласный + согласный + согласный',
 CVC:'Согласный + гласный + согласный',
 CCCV:'Три согласных + гласный',CCVC:'Два согласных + гласный + согласный',CVCC:'Согласный + гласный + два согласных',VCCC:'Гласный + три согласных'
} as const;
export type Pattern=keyof typeof syllablePatterns;
export type ContentKind='letters'|'words'|'syllables';
export type ReadingUnitMode='basic'|'phrase'|'sentence';
export type ReadingUnitSelection={value:ReadingUnitMode;change:(value:ReadingUnitMode)=>void;reason?:string};
export function speechReadingReason(learning:Learning):string|undefined{
 if(learning.mode!=='reading')return 'Составной материал доступен в режиме чтения.';
 if(learning.exclusions?.some(rule=>rule.learning.mode!=='lexical'))return 'Для словосочетаний и предложений из дополнительных исключений пока доступна только лексическая тема.';
 if(learning.additional?.some(rule=>rule.learning.mode!=='lexical'))return 'Для словосочетаний и предложений из дополнительных условий пока доступна только лексическая тема.';
 if(learning.queryConstraint)return 'Условия составного поиска пока недоступны для словосочетаний и предложений.';
 const {available,required}=readingOptions(learning);
 if(!available.length)return 'Выберите доступные буквы.';
 if(required.some(letter=>!available.includes(letter)))return 'Обязательная буква должна быть среди доступных.';
}
export type ReadingOptions={splitSyllables?:boolean;available:string[];required:string[];min:number;max:number;excludeClusters:boolean;withoutVowelReduction?:boolean;withoutConsonantChanges?:boolean};
export const textOf=(s:string)=>s.normalize('NFC').toLocaleLowerCase('ru').replace(/\u0301/g,'');
export const wordLength=(s:string)=>[...textOf(s)].length;
export const maxWordLength=(words:Word[])=>Math.max(3,...words.filter(w=>/^[а-яё]+$/i.test(textOf(w.label))).map(w=>wordLength(w.label)));
export const readingOptions=(l:Learning):ReadingOptions=>{const level=materialLevel(l),profile=l.mode==='reading'&&level<6?readingLengths[Math.min(4,level-1)]:[1,Infinity];const simple=l.mode==='reading'&&level<=2;return {available:alphabet,required:[],min:profile[0],max:profile[1],excludeClusters:simple,withoutVowelReduction:simple,withoutConsonantChanges:simple,splitSyllables:l.mode==='reading'&&level<=3,...l.reading,...(level>2?{withoutConsonantChanges:false}:{})};};
export const contentKinds=(l:Learning):ContentKind[]=>l.contentKinds??['words'];
export const effectivePatterns=(l:Learning):Pattern[]=>(l.syllablePatterns??(l.mode==='reading'?(Object.keys(syllablePatterns) as Pattern[]):['CV','VC'])).filter(p=>!(l.reading?.excludeClusters&&p.includes('CC')));
export const preferredPatterns=(l:Learning):Pattern[]=>{const all=effectivePatterns(l),level=materialLevel(l);return l.mode==='reading'&&!l.syllablePatterns&&level<6?all.filter(p=>difficultyShares[level-1][(readingPatternBands[p]??5)-1]>0):all;};
export const hasClusters=(s:string)=>new RegExp('['+consonants.join('')+']{2}').test(textOf(s));
export function matchesReading(w:Word,l:Learning){
 const r={...readingOptions(l),min:l.reading?.min??1,max:l.reading?.max??Infinity,excludeClusters:l.reading?.excludeClusters??false,withoutVowelReduction:l.reading?.withoutVowelReduction??false,withoutConsonantChanges:materialLevel(l)<=2&&(l.reading?.withoutConsonantChanges??false)},text=textOf(w.label),letters=[...text];
 const phenomena=w.readingPhenomena??readingPhenomena(w.label,w.phonemes);
 if(!w.materialKind&&((r.withoutVowelReduction&&(!phenomena||phenomena.vowelReduction))||(r.withoutConsonantChanges&&(!phenomena||phenomena.consonantChange))))return false;
 return /^[а-яё]+$/.test(text)&&letters.every(c=>r.available.includes(c))&&
 (w.materialKind==='letters'||r.required.every(c=>letters.includes(c)))&&(!r.excludeClusters||!hasClusters(text))&&
 (!!w.materialKind||(letters.length>=r.min&&letters.length<=r.max));
}
export function includesReading(l:Learning):boolean{return l.mode==='reading'||(l.additional||[]).some(r=>includesReading(r.learning));}
export function includesSyllables(l:Learning):boolean{return (['reading','automation','differentiation'].includes(l.mode)&&contentKinds(l).some(k=>k==='syllables'||k==='letters'))||(l.additional||[]).some(r=>includesSyllables(r.learning));}
export function requiresTextMaterial(l:Learning):boolean{return includesReading(l)||includesSyllables(l);}
export function compatibleSinglePresentation<T extends string>(requested:T,l:Learning,text:T):T{return requiresTextMaterial(l)?text:requested;}
/** Text is mandatory for reading, including nested additional conditions. */
export function compatibleReadingDisplay(mode:string,l:Learning):string{
 if(includesSyllables(l))return 'word-word';
 return includesReading(l)&&!mode.split('-').includes('word')?'word-word':mode;
}
export function compatibleMemoryMode(mode:MemoryMode,l:Learning):MemoryMode{
 return l.mode==='math'||l.mode==='exercise'?'word-word':compatibleReadingDisplay(mode,l) as MemoryMode;
}

// These are pronounced teaching combinations, not lexical phonetic analyses.
// Generate speech-task combinations conservatively: no iotated vowels, final
// voiced obstruents, assimilation clusters or hard/soft spelling exceptions.
function combinationSounds(text:string):Pick<Word,'phonemes'|'sounds'>|null{
 if(/[еяёю]/.test(text)||/[жшц][и]|[чщй][ыэ]|[гкх][ы]/.test(text))return null;
 const chars=[...text];
 const phonemes=chars.map((c,i)=>consonants.includes(c)?
  (['ч','щ','й'].includes(c)||chars[i+1]==='и'&&!['ж','ш','ц'].includes(c)?c+"'":c):c);
 const voiced='бвгджз',voiceless='пфктшсцчщх';
 if(voiced.includes(chars.at(-1)!))return null;
 for(let i=0;i<chars.length-1;i++){
  const a=chars[i],b=chars[i+1];
  if(consonants.includes(a)&&consonants.includes(b)&&
    ((voiced.includes(a)&&voiceless.includes(b))||(voiceless.includes(a)&&voiced.replace('в','').includes(b))))return null;
 }
 const sounds:NonNullable<Word['sounds']>={};
 phonemes.forEach((s,i)=>{
  const c=chars[i],before=i>0&&consonants.includes(chars[i-1])?phonemes[i-1]:null;
  const after=i<chars.length-1&&consonants.includes(chars[i+1])?phonemes[i+1]:null;
  const eligible=!(consonants.includes(c)&&after?.endsWith("'"));
  (sounds[s]??=[]).push({position:i===0?'начало':i===chars.length-1?'конец':'середина',before:consonants.includes(c)?before:null,after:consonants.includes(c)?after:null,index:i,letter:c,letterIndex:i,eligibility:eligible?'eligible':'before_soft_consonant'});
 });
 return {phonemes,sounds};
}
export function generateCombinations(l:Learning):Word[]{
 if(!['reading','automation','differentiation'].includes(l.mode)||!contentKinds(l).includes('syllables'))return [];
 const allowed=l.mode==='reading'?readingOptions(l).available:alphabet;
 const pools={C:consonants.filter(c=>allowed.includes(c)),V:vowels.filter(c=>allowed.includes(c))};
 const result:Word[]=[];
 for(const pattern of effectivePatterns(l)){
  let texts=[''];
  for(const slot of pattern as Iterable<'C'|'V'>)texts=texts.flatMap(prefix=>pools[slot].map(c=>prefix+c));
  if(l.mode==='reading')texts=texts.filter(t=>(l.reading?.required||[]).every(c=>t.includes(c)));
  if(texts.length>2400){const step=Math.ceil(texts.length/2400);texts=texts.filter((_,i)=>i%step===0);}
  for(const label of texts){
   const phonetics=l.mode==='reading'?{}:combinationSounds(label);
   if(phonetics===null)continue;
   const w:Word={id:'combination:'+label,label,textMaterial:{text:label,unit:'syllable'},materialKind:'syllables',syllablePattern:pattern,topic:null,subcategory:null,position:'',type:null,opposition:[],weight:100,images:0,...phonetics};
   if(l.mode!=='reading'&&l.targetSlots?.[pattern]!==undefined){
    const slots=l.targetSlots[pattern]!;
    if(!slots.some(i=>l.sounds.includes(w.phonemes?.[i]||'')))continue;
   }
   if(l.mode!=='reading'||matchesReading(w,l))result.push(w);
  }
 }
 return result;
}
export const syllableChainLength=(l:Learning)=>Math.min(4,Math.max(1,Math.round(l.syllableChainLength||1)));
/** Each part has already passed the same sound/letter filters. Bound the pool without
 * a Cartesian product; keep separately pronounced units and stable IDs. */
export function syllableChains(parts:Word[],length:number):Word[]{
 const groups=new Map<string,Word[]>(),out=new Map<string,Word>();
 for(const part of parts){const pattern=part.syllablePattern||'';const bin=groups.get(pattern)||[];bin.push(part);groups.set(pattern,bin);}
 for(const bin of groups.values()){
  const n=bin.length;for(let i=0;i<Math.min(n,120);i++){
   const start=Math.floor(i*n/Math.min(n,120));
   for(const step of [1,-1,2]){
    const chosen=Array.from({length},(_,j)=>bin[(start+j*step+n*length)%n]);
    if(n>=length&&new Set(chosen.map(w=>w.id)).size!==length)continue;
    const label=chosen.map(w=>w.label).join('–');
    out.set(label,{...chosen[0],id:'chain:'+chosen.map(w=>w.id).join('|'),label,textMaterial:{text:label,unit:'syllable'},syllableParts:chosen,phonemes:chosen.every(w=>w.phonemes)?chosen.flatMap(w=>w.phonemes||[]):undefined,sounds:undefined});
   }
  }
 }
 return [...out.values()];
}
export function materialCandidates(words:Word[],l:Learning):Word[]{
 const letters:Word[]=l.mode==='reading'&&contentKinds(l).includes('letters')?readingOptions(l).available.map(label=>({id:'letter:'+label,label,textMaterial:{text:label,unit:'letter'},materialKind:'letters',topic:null,subcategory:null,position:'',type:null,opposition:[],weight:100,images:0})):[];
 const generated=[...letters,...generateCombinations(l)].concat((l.additional||[]).flatMap(r=>materialCandidates([],r.learning)));
 // A spelled word and the same generated combination are one visible answer.
 const unique=new Map<string,Word>();
 for(const w of generated)unique.set(w.label,w);
 return [...words,...unique.values()];
}
/**
 * Written syllables for beginner reading, not line-break hyphenation.
 * Each syllable contains exactly one vowel. A soft/hard sign cannot start a
 * syllable, Й belongs to the previous syllable, and consonant clusters are
 * kept together only when they form a familiar Russian onset (ве-сна,
 * се-стра). This avoids unreadable groups such as по-дсо-лнух.
 *
 * Some Russian words admit more than one phonetic segmentation; use a
 * predictable, child-readable spelling here rather than changing word data.
 */
const syllableVowels='АЕЁИОУЫЭЮЯ';
const readableOnsets=new Set([
 'БЛ','БР','ВЗ','ВЛ','ВН','ВР','ГЛ','ГН','ГР','ДВ','ДР','ЖД',
 'ЗВ','ЗД','ЗЛ','ЗН','КВ','КЛ','КР','ПЛ','ПР',
 'СВ','СЛ','СМ','СН','СП','СТ','СТВ','СТЛ','СТН','СТР',
 'ТВ','ТР','ФЛ','ФР','ХВ','ХЛ','ХР','ЧТ','ШЛ','ШН',
 'СКВ','СКЛ','СКР','СПЛ','СПР','ВСТ','ВСТР'
]);
function writtenSyllableCut(chars:string[],leftVowel:number,rightVowel:number):number{
 const start=leftVowel+1;
 const between=chars.slice(start,rightVowel);
 if(between.length===0)return rightVowel; // а-ист, по-эт
 // Ъ is a separator; Ь before another consonant closes the previous
 // syllable (дель-фин, паль-то). Before a vowel Ь stays with its onset
 // (се-мья, во-ро-бьи) instead of becoming a syllable's first letter.
 const hard=between.lastIndexOf('Ъ');
 if(hard!==-1)return start+hard+1;
 const soft=between.lastIndexOf('Ь');
 if(soft!==-1)return soft===between.length-1?start:start+soft+1;
 const glide=between.lastIndexOf('Й');
 if(glide!==-1)return start+glide+1; // май-ка, чай-ник
 if(between.length===1)return start; // во-да
 // Prefer a pronounceable onset; otherwise close the previous syllable
 // before the last consonant: под-сол-нух, кош-ка, кор-зина.
 for(let i=0;i<between.length-1;i++){
  if(readableOnsets.has(between.slice(i).join('')))return start+i;
 }
 return rightVowel-1;
}
export function divideIntoSyllables(word:string):string{
 const original=[...word];
 // Keep acute stress marks attached to the preceding vowel if present.
 const indexed=original.flatMap((c,i)=>c==='\u0301'?[]:[{char:c.toLocaleUpperCase('ru'),index:i}]);
 const chars=indexed.map(c=>c.char);
 const vowels=chars.flatMap((c,i)=>syllableVowels.includes(c)?[i]:[]);
 if(vowels.length<2)return word;
 const cuts=new Set(vowels.slice(0,-1).map((v,i)=>indexed[writtenSyllableCut(chars,v,vowels[i+1])].index));
 return original.map((c,i)=>(cuts.has(i)?'-':'')+c).join('');
}
/** Display-only syllable support; never changes spelling used by filters or IDs. */
export function readingLabel(text:string,l:Learning):string{
 if(!includesReading(l)&&!l.reading?.splitSyllables)return text;
 const upper=text.toLocaleUpperCase('ru');
 if(!readingOptions(l).splitSyllables)return upper;
 return upper.replace(/[А-ЯЁ\u0301]+/g,divideIntoSyllables);
}
export function readingFace(input:string|TextMaterial,learning?:Learning,word?:Pick<Word,'materialKind'|'textMaterial'>):TextDisplay{
 const material=typeof input==='string'?{...word?.textMaterial,text:input}:input;
 const {text}=material;
 const label=learning?readingLabel(text,learning):text;
 const unit=material.unit??(word?.materialKind==='letters'?'letter':word?.materialKind==='syllables'?'syllable':undefined);
 const split=label!==text&&label!==text.toLocaleUpperCase('ru');
 return {...material,kind:'text',text:label,unit,variant:split?'syllable-split':undefined};
}
