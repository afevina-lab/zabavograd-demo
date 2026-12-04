import type {Word} from './material-types.ts';
import type {Learning} from './learning.ts';
export type SpeechLevel=1|2|3|4|5;
const vowels=new Set(['а','о','у','ы','э','и']);
const normalize=(s:string)=>s.toLocaleLowerCase('ru').replace(/[’ь]/g,"'").replace(/^[йчщ]$/u,m=>m+"'");
const level2=new Set(['с',"с'",'з',"з'","л'"]);
const level3=new Set(['ц','ш','ж',"ч'","щ'",'л']);
const level4=new Set(['р',"р'"]);
export function soundAgeLevel(token:string):SpeechLevel{
 const s=normalize(token);
 return level4.has(s)?4:level3.has(s)?3:level2.has(s)?2:1;
}
/** Extended syllable classification: independent of the selected target sound.
 * Existing Markova filters remain separate. Spoken tokens, not spelling, define clusters.
 */
export function syllableDifficulty(raw:readonly string[]):SpeechLevel|null{
 const chunks:string[][]=[[]];
 for(const token of raw){if(token===' '||token==='-'){if(chunks.at(-1)!.length)chunks.push([]);}else chunks.at(-1)!.push(normalize(token));}
 const levels=chunks.filter(c=>c.length).map(tokens=>{
  const n=tokens.filter(t=>vowels.has(t)).length;if(!n)return null;
  let run=0;const clusters:number[]=[];
  for(const t of [...tokens,'а']){if(vowels.has(t)){if(run>1)clusters.push(run);run=0;}else run++;}
  const closed=!vowels.has(tokens.at(-1)!);
  const c=clusters.length,long=clusters.some(x=>x>=3);
  if(!c){
   if(n<=2&&!closed)return 1;
   if(n<=2||(n===3&&!closed))return 2;
   if(n===3)return 3;
   return 4;
  }
  if(n>=5)return 5;
  if(n===4)return c===1&&!long?4:5;
  if(n===3)return long||c>=3?5:c===1&&!closed?3:4;
  if(long)return c>=2?5:4;
  if(c===1)return 3;
  return c===2?4:5;
 });
 if(!levels.length||levels.some(x=>x===null))return null;
 return Math.max(...levels.map(x=>x!)) as SpeechLevel;
}
export function pronunciationLevel(w:Pick<Word,'phonemes'|'materialKind'>,targets:readonly string[]=[]):SpeechLevel|null{
 if(!w.phonemes?.length)return null;
 const tokens=w.phonemes.map(normalize),targetSet=new Set(targets.map(normalize));
 const syllables=syllableDifficulty(tokens);
 if(syllables===null)return null;
 const other=tokens.filter(t=>t!==' '&&t!=='-'&&!targetSet.has(t));
 const hardest=Math.max(1,...other.map(soundAgeLevel));
 const repeats=tokens.filter(t=>targetSet.has(t)).length;
 const late=other.filter(t=>soundAgeLevel(t)>1).length;
 return Math.min(5,Math.max(hardest,syllables)+(repeats>=2||late>=2?1:0)) as SpeechLevel;
}
export function typicalityLevel(status:string|undefined):SpeechLevel{
 return status==='prototype'?1:status==='typical'||status===undefined?2:status==='atypical'?4:status==='conditional'?5:2;
}
export function relevantCategoryTypicality(w:Word,l:Learning):SpeechLevel|null{
 const categories=w.categoryTypicality;if(!categories)return null;
 const requested=l.categoryPaths?.length?l.categoryPaths:l.topics?.length?l.topics:[];
 if(!requested.length)return null;
 const matches=Object.entries(categories).filter(([p])=>requested.some(r=>p===r||p.startsWith(r+'/')));
 // If a specific leaf is requested, prefer that membership over a broad ancestor.
 if(!matches.length)return null;
 return Math.min(...matches.map(([,s])=>typicalityLevel(s))) as SpeechLevel;
}
export function meetsDifficulty(w:Word,l:Learning):boolean{
 const level=l.materialDifficulty;
 if(!level||l.selectionMode==='approved'||level===5)return true;
 if(l.mode==='automation'||l.mode==='differentiation'){
  const p=pronunciationLevel(w,l.sounds);
  return p!==null&&p<=level;
 }
 if(l.mode==='lexical'){
  const t=relevantCategoryTypicality(w,l);return t===null||t<=level;
 }
 // Explicit Markova selections are a mandatory user setting; do not override them.
 return true;
}
