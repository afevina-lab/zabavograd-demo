import type {MaterialDifficulty} from '../material-difficulty-profile.ts';
import type {Word} from '../material-types.ts';
import type {Learning} from '../learning.ts';
export type ResolvedDifficulty=1|2|3|4|5;
export type Difficulty=ResolvedDifficulty|6;
export const MATERIAL_DIFFICULTY_LABELS=['Очень простая','Простая','Средняя','Сложная','Очень сложная','Любая'] as const;
export const DIFFICULTY_LABELS=MATERIAL_DIFFICULTY_LABELS;
/** Draw a random concrete level only on selection, not on render. */
export function resolveGameDifficulty(level:Difficulty,rng=Math.random):ResolvedDifficulty{return level===6?Math.max(1,Math.min(5,Math.floor(rng()*5)+1)) as ResolvedDifficulty:level;}
export function gameRecommendations(game:string,level:Difficulty,resolvedLevel:ResolvedDifficulty=resolveGameDifficulty(level)){
 const effective=level===6?resolvedLevel:level,n=effective-1;
 return {level,resolvedLevel:effective,quantity:(game==='maze'?[12,15,28,40,45]:game==='memory'?[3,4,6,8,10]:game==='sorting'?[2,3,4,6,8]:game==='matching'?[2,3,4,6,8]:[6,8,12,18,24])[n],speed:n<2?'easy':n===2?'medium':'hard'} as const;
}
/** Recommendations only: never remove an explicitly requested topic, sound or form. */
export function materialPreference(_w:Word,_l:Learning):number{return 1;}
export function recommendedSeconds(game:string,quantity:number,material:MaterialDifficulty,play:Difficulty,preview=false):number{
 const effort=1+((material===6?3:material)-1)*.12,pace=1.35-((play===6?3:play)-1)*.12;
 const base=game==='memory'?12+Math.pow(quantity,1.45)*5*(preview?.8:1):quantity*(game==='matching'?12:game==='sorting'?9:game==='conveyor'?7:12);
 return Math.max(30,Math.min(1800,Math.ceil(base*effort*pace/5)*5));
}
