import {basicReadingKind,type Word} from './material-types.ts';
import type {Learning} from './learning.ts';
import {pronunciationLevel,relevantCategoryTypicality,syllableDifficulty} from './speech-difficulty.ts';
import {readingPhenomena} from './reading-phenomena.ts';
export type MaterialDifficulty=1|2|3|4|5|6;
export type MaterialBand=1|2|3|4|5;
export const materialLevel=(l:Learning):MaterialDifficulty=>l.materialDifficulty??6;
export const difficultyShares=[[100,0,0,0,0],[25,75,0,0,0],[10,25,65,0,0],[0,10,30,60,0],[0,0,10,35,55]];
export const lexicalShares=[[100,0,0,0,0],[40,60,0,0,0],[25,35,40,0,0],[10,20,30,40,0],[5,10,20,30,35]];
export const readingLengths=[[2,4],[3,5],[4,7],[5,9],[7,Infinity]] as const;
export const readingPatternBands:Record<string,MaterialBand>={VV:1,CV:1,VC:2,CVC:3,VCV:3,CCV:4,VCC:4,CCCV:5,CCVC:5,CVCC:5,VCCC:5};
export function readingBand(w:Word):MaterialBand{
 const kind=basicReadingKind(w);
 if(kind==='letters')return 1;
 if(kind==='syllables')return readingPatternBands[w.syllablePattern||'']??5;
 const n=[...w.label.normalize('NFC').replace(/\u0301/g,'')].length;
 const facts=w.readingPhenomena??readingPhenomena(w.label,w.phonemes);
 const clusters=/[бвгджзйклмнпрстфхцчшщ]{2}/iu.test(w.label);
 if(n<=4&&!clusters&&facts&&!facts.vowelReduction&&!facts.consonantChange)return 1;
 if(n<=5&&!clusters&&facts&&!facts.vowelReduction&&!facts.consonantChange)return 2;
 if(n>=7&&(n>=10||/[бвгджзйклмнпрстфхцчшщ]{3}/iu.test(w.label)||clusters&&facts?.consonantChange&&facts?.vowelReduction))return 5;
 if(n<=7)return 3;
 if(n<=9)return 4;
 return 5;
}
export function familiarityBand(w:Word):MaterialBand{
 const age=w.acquisitionAge;
 const ageBand=typeof age==='number'&&Number.isFinite(age)?(age<=3?1:age<=5?2:age<=7?3:age<=12?4:5):1;
 const weightBand=w.weight>=75?1:w.weight>=55?2:w.weight>=35?3:w.weight>=15?4:5;
 return Math.max(ageBand,weightBand) as MaterialBand;
}
function lexicalBand(w:Word,l:Learning):MaterialBand{
 return Math.max(familiarityBand(w),relevantCategoryTypicality(w,l)??1) as MaterialBand;
}
export function attachMaterialProfile(w:Word,l:Learning):Word{
 const level=materialLevel(l);
 if(level===6||l.selectionMode==='approved'){const {selectionProfile,selectionManual,...plain}=w;return l.selectionMode==='approved'?{...plain,selectionManual:true}:plain;}
 const rules=[l,...(l.additional||[]).map(r=>r.learning)];
 const speech=rules.filter(r=>r.mode==='automation'||r.mode==='differentiation');
 const lex=rules.filter(r=>r.mode==='lexical');
 const reading=rules.some(r=>r.mode==='reading');
 const bands:number[]=[];
 if(w.exercise&&w.selectionProfile?.level===level)bands.push(w.selectionProfile.band);
 // A short word is not necessarily a familiar word. Letters, generated syllables,
 // and mathematical material are not lexical concepts.
 const isWord=!basicReadingKind(w)&&!w.mathBand&&!['math'].includes(l.mode);
 if(isWord)bands.push(familiarityBand(w));
 for(const r of speech)bands.push(pronunciationLevel(w,r.sounds)??5);
 for(const r of lex)bands.push(lexicalBand(w,r));
 if(reading)bands.push(readingBand(w));
 if(isWord&&l.mode==='exercise'&&l.categoryPaths?.length)bands.push(relevantCategoryTypicality(w,l)??1);
 if(isWord&&l.mode==='exercise'&&['sound-analysis','sound-count','first-sound','last-sound','hard-soft','voiced-voiceless','sound-presence','stressed-vowel','syllable-count','syllable-schema','same-first','same-last'].includes(l.exercise?.task||''))bands.push(syllableDifficulty(w.phonemes||[])??5);
 if(rules.some(r=>r.mode==='structure'))bands.push(w.phonemes?.length?syllableDifficulty(w.phonemes)??5:5);
 if(w.mathBand)bands.push(w.mathBand);
 if(!bands.length)return w;
 return {...w,selectionManual:undefined,selectionProfile:{level,band:Math.max(...bands) as MaterialBand,lexical:!speech.length&&!reading&&(lex.length>0||l.mode==='any'||l.mode==='exercise'&&!w.mathBand)}};
}

