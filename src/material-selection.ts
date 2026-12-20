import {difficultyShares,lexicalShares} from './material-difficulty-profile.ts';
import type {Word} from './material-types.ts';
import {canSelectAutomatically} from './material-policy.ts';
import {withinMaterialLevel} from './material-eligibility.ts';
const selectable=(w:Word)=>!w.speechName&&withinMaterialLevel(w)&&(canSelectAutomatically(w)||w.selectionManual&&!w.aliasOf&&!w.dataDisputed);
export const materialSelectionBand=(w:Word):number=>w.selectionProfile?.band??5;
export const materialSelectionExcess=(w:Word):number=>w.selectionProfile?Math.max(0,w.selectionProfile.band-w.selectionProfile.level):0;
export function materialFallbackKey(words:readonly Word[],level:number,manual=false):string{
 if(manual||level>=6)return '';
 return words.filter(w=>w.selectionProfile?.level===level&&materialSelectionExcess(w)>0).map(w=>w.id+':'+w.selectionProfile!.band).sort().join('|');
}
/** Use actual sample size, not the mere availability of reserve words. */
export function preferredMaterialOrder(words:Word[],count:number,rng=Math.random):Word[]{
 const pool=words.filter(selectable),profile=pool.find(w=>w.selectionProfile)?.selectionProfile;
 if(!profile&&!pool.some(w=>(w.selectionPriority??1)>1))return [...pool].map(w=>({w,r:rng()})).sort((a,b)=>a.r-b.r).map(x=>x.w);
 const first=pickWords(pool,Math.min(count,pool.length),rng),ids=new Set(first.map(w=>w.id));
 const rest=pool.filter(w=>!ids.has(w.id)).map(w=>({w,r:rng()})).sort((a,b)=>materialSelectionExcess(a.w)-materialSelectionExcess(b.w)||a.r-b.r).map(x=>x.w);
 return [...first,...rest];
}
export function pickWords(words:Word[],count:number,rng=Math.random):Word[]{
 const pool=words.filter(selectable).slice(),result:Word[]=[];
 if(!Number.isInteger(count)||count<0||count>pool.length)throw new Error('Недостаточно слов для выбранного количества пар.');
 if(new Set(pool.map(w=>w.id)).size!==pool.length)throw new Error('Повторяющиеся слова.');
 while(result.length<count){
  const profile=pool.find(w=>w.selectionProfile)?.selectionProfile;
  let eligible=pool;
  if(profile){
   const shares=(profile.lexical?lexicalShares:difficultyShares)[profile.level-1];
   const groups=shares.map((share,i)=>({share,rows:pool.filter(w=>w.selectionProfile?.band===i+1)})).filter(g=>g.share>0&&g.rows.length);
   if(groups.length){let draw=rng()*groups.reduce((sum,g)=>sum+g.share,0);let g=groups.at(-1)!;for(const x of groups){draw-=x.share;if(draw<0){g=x;break;}}eligible=g.rows;}
   else {const below=pool.filter(w=>(w.selectionProfile?.band??5)<=profile.level);const band=below.length?Math.max(...below.map(w=>w.selectionProfile?.band??5)):Math.min(...pool.map(w=>w.selectionProfile?.band??5));eligible=pool.filter(w=>(w.selectionProfile?.band??5)===band);}
  }
  const weight=(w:Word)=>Math.max(w.selectionManual?1:0,w.weight)**2*(w.selectionPriority??1);
  let n=rng()*eligible.reduce((sum,w)=>sum+weight(w),0);let chosen=eligible.at(-1)!;for(const w of eligible){n-=weight(w);if(n<0){chosen=w;break;}}
  result.push(pool.splice(pool.findIndex(w=>w.id===chosen.id),1)[0]);
 }return result;
}

