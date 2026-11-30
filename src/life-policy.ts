import {starsForScore} from './result-score.ts';
export type LifeMode='manual'|'mistakes'|'both';
/** Legacy 'both' reads as automatic; manual correction is always available. */
export const manualLives=(_mode:LifeMode)=>true;
export const automaticLives=(mode:LifeMode)=>mode!=='manual';
export const spendLives=(value:number,errors=1)=>Math.max(0,Math.round(value*2)-Math.max(0,Math.round(Number.isFinite(errors)?errors:0)))/2;
export function recordErrors(seen:Set<string>,keys:string[]){let count=0;for(const key of keys)if(!seen.has(key)){seen.add(key);count++}return count;}
const openingProfiles=[[3,3,3,3,2,2],[4,4,3,3,3,2],[6,5,4,4,3,3],[8,6,5,4,4,3],[10,7,6,5,4,4],[12,8,7,6,5,4]];
/** Per-card opening allowance; approved starting table, interpolated between board sizes. */
export function memoryOpeningLimit(pairs:number,level=3,preview=false,material=3,format='image-image'){
 const l=Math.max(1,Math.min(5,Math.round(level)));let lo=openingProfiles[0],hi=openingProfiles.at(-1)!;
 for(const row of openingProfiles){if(row[0]<=pairs)lo=row;if(row[0]>=pairs){hi=row;break;}}
 const base=lo[0]===hi[0]?lo[l]:lo[l]+(hi[l]-lo[l])*(pairs-lo[0])/(hi[0]-lo[0]);
 const previewCredit=preview?Math.min(2,Math.floor(20/Math.max(1,pairs*2))):0;
 return Math.max(2,Math.round(base)+(material>=4?1:0)+(format==='word-image'?1:0)-previewCredit);
}
export const memoryStars=(matched:number,total:number,excess=0,manual=0)=>starsForScore(matched,total+Math.max(0,excess+manual)*.5);
