import {withinMaterialLevel,eligibleMaterial} from './material-eligibility.ts';
import {pickWords,materialSelectionExcess} from './material-selection.ts';
import type {Word} from './material-types.ts';
import {groups,containsExcludedSound,matchesSound,typicalConfusions,type Learning} from './learning.ts';
import {distinctCaptions} from './material-policy.ts';
import {taskById} from './task-registry.ts';
/** Images are a pedagogical default only when the task benefits from them.
 * A visual quantity/shape remains a visual object even in a text-first direction. */
export function defaultPresentation(l:Learning,direction?:string):'pictures'|'words'{
 if(l.mode==='reading'||l.mode==='math'||l.searchTarget==='letter'||l.contentKinds?.some(k=>k!=='words'))return 'words';
 if(l.mode==='exercise'){
  const task=l.exercise?.task||'';
  if(['one-many','speech-count','number-quantity','figure-name','object-shape'].includes(task))return 'pictures';
  if(l.exercise?.presentation==='image')return 'pictures';
  if(l.exercise?.presentation==='word'||direction==='Русский язык'||direction==='Математика'||taskById(task)?.module==='Математика'||task==='translation')return 'words';
 }
 if(direction==='Русский язык'||direction==='Математика')return 'words';
 return 'pictures';
}
export const supportsDistractorChoice=(l:Learning)=>['lexical','automation','search'].includes(l.mode);
export function validDistractor(w:Word,l:Learning){
 if((l.exclusionsEdited===false?[]:l.excludedSounds||[]).filter(s=>!l.sounds.includes(s)).some(s=>containsExcludedSound(w,s)))return false;
 if(l.mode==='lexical')return !(w.categories||[]).some(p=>(l.categoryPaths?.length?l.categoryPaths:l.topics||[]).some(t=>p===t||p.startsWith(t+'/')||t.startsWith(p+'/')));
 if(['automation','search','differentiation'].includes(l.mode))return !l.sounds.some(s=>l.searchTarget==='letter'?!!w.letters?.[s]?.length:containsExcludedSound(w,s));
 return true;
}
const common=(a:string[],b:string[])=>{let i=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++;return i};
export function distractorRank(w:Word,l:Learning):0|1|2|3{
 if(l.mode==='lexical'){
  const paths=l.categoryPaths?.length?l.categoryPaths:l.topics||[],targets=paths.filter(t=>!paths.some(p=>p!==t&&t.startsWith(p+'/')));
  let best:0|1|2|3=3;
  for(const t of targets)for(const p of w.categories||[]){const a=t.split('/'),b=p.split('/'),n=common(a,b);
   const rank=n>=2&&n===a.length-1&&n<b.length?0:n>=2?1:n===1?2:3;
   best=Math.min(best,rank) as 0|1|2|3;
  }return best;
 }
 if(['automation','search','differentiation'].includes(l.mode)&&l.searchTarget!=='letter'){
  const same=new Set(Object.values(groups).filter(g=>g.some(s=>l.sounds.includes(s))).flat().filter(s=>!l.sounds.includes(s)));
  if([...same].some(s=>containsExcludedSound(w,s)))return 0;
  if(l.sounds.flatMap(typicalConfusions).some(s=>containsExcludedSound(w,s)))return 1;
  return 2;
 }
 return 2;
}
export function partitionDifferentiation(words:Word[],l:Learning,target:string){
 const rest=l.sounds.filter(s=>s!==target),contains=(w:Word,s:string)=>containsExcludedSound(w,s);
 return {yes:words.filter(w=>matchesSound(w,target,l)&&!rest.some(s=>contains(w,s))),no:words.filter(w=>!contains(w,target)&&rest.some(s=>matchesSound(w,s,l)))};
}
/** Exact request: exhaust distinct elements before repeating, even with uneven weights. */
export function pickUniqueMaterial<T>(items:T[],count:number,key:(v:T)=>string,rng=Math.random,weight:(v:T)=>number=()=>1,profile?:(v:T)=>Word|undefined):T[]{
 const unique=[...new Map(items.filter(v=>!profile||!profile(v)||withinMaterialLevel(profile(v)!)).map(v=>[key(v),v])).values()],out:T[]=[];
 if(count>0&&!unique.length)throw Error('Недостаточно подходящих карточек.');
 if(profile&&unique.some(v=>profile(v)?.selectionProfile)){while(out.length<count){const source=unique.map((v,i)=>{const w=profile(v);return {...w,id:String(i),label:key(v),weight:Math.max(.001,weight(v)),topic:null,subcategory:null,position:'',type:null,opposition:[],images:0} as Word;});const chosen=pickWords(source,Math.min(source.length,count-out.length),rng);out.push(...chosen.map(w=>unique[Number(w.id)]));}return out;}
 while(out.length<count){const remaining=[...unique];while(remaining.length&&out.length<count){const adjusted=(v:T)=>Math.max(.001,weight(v))**2;let r=rng()*remaining.reduce((s,v)=>s+adjusted(v),0),i=0;while(i<remaining.length-1&&r>=adjusted(remaining[i]))r-=adjusted(remaining[i++]);out.push(remaining.splice(i,1)[0])}}
 return out;
}
export function pickDistractors(words:Word[],count:number,l:Learning,rng=Math.random):Word[]{
 const mode=l.distractorMode||'similar',pool=distinctCaptions(words.map(w=>eligibleMaterial(w,l)).filter((w):w is Word=>!!w)).filter(w=>validDistractor(w,l)&&(mode!=='varied'||distractorRank(w,l)!==0));
 const weights=mode==='varied'?[0,50,30,20]:[50,20,20,10],out:Word[]=[];
 if(count&&!pool.length)throw Error('Нет допустимых неверных ответов.');
 while(out.length<count){
  const bins=weights.map((_,rank)=>pool.filter(w=>distractorRank(w,l)===rank));
  while(out.length<count&&bins.some(b=>b.length)){
   const eligible=bins.flatMap((b,i)=>weights[i]>0?b:[]);if(!eligible.length)break;
   const excess=Math.min(...eligible.map(materialSelectionExcess));
   const tier=bins.map(b=>b.filter(w=>materialSelectionExcess(w)===excess));
   const active=weights.map((w,i)=>tier[i].length?w:0);let r=rng()*active.reduce((a,b)=>a+b,0),i=0;while(i<3&&(active[i]===0||r>=active[i]))r-=active[i++];
   const word=pickUniqueMaterial(tier[i],1,w=>w.id,rng,w=>w.weight,w=>w)[0];out.push(word);bins[i]=bins[i].filter(w=>w.id!==word.id);
  }
 }return out;
}

