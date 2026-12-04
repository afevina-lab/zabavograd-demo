import {pronunciationLevel} from '../speech-difficulty.ts';
import type {Word} from '../material-types.ts';
import type {Learning} from '../learning.ts';
export type Difficulty=1|2|3|4|5;
export const DIFFICULTY_LABELS=['Очень простая','Простая','Средняя','Сложная','Очень сложная'] as const;
export function gameRecommendations(game:string,level:Difficulty){
 const n=level-1;
 return {level,quantity:(game==='memory'?[3,4,6,8,10]:game==='sorting'?[2,3,4,6,8]:game==='matching'?[2,3,4,6,8]:[6,8,12,18,24])[n],speed:n<2?'easy':n===2?'medium':'hard'} as const;
}
/** Recommendations only: never remove an explicitly requested topic, sound or form. */
export function materialPreference(w:Word,l:Learning):number{
 const level=l.materialDifficulty;if(!level||l.selectionMode==='approved')return 1;
 const familiarity=Math.max(.05,Math.min(1,(w.weight||10)/100));
 const speech=l.mode==='automation'||l.mode==='differentiation'?l:l.additional?.find(r=>r.learning.mode==='automation'||r.learning.mode==='differentiation')?.learning;
 const lexical=l.mode==='lexical'||l.additional?.some(r=>r.learning.mode==='lexical');
 const syllables=w.syllableCount??3;
 const complexity=speech?((pronunciationLevel(w,speech.sounds)??5)-1)/4:lexical?0:Math.min(1,(syllables-1)/5+Math.max(0,w.label.length-7)/30);
 const pressure=(3-level)/2;
 const agePreference=w.acquisitionAge&&lexical&&w.acquisitionAge>[3,5,7,12,Infinity][level-1]?.valueOf()?0.45:1;
 return Math.max(.15,Math.exp(pressure*(1.7*familiarity-1.2*complexity)))*agePreference;
}
export function recommendedSeconds(game:string,quantity:number,material:Difficulty,play:Difficulty,preview=false):number{
 const effort=1+(material-1)*.12,pace=1.35-(play-1)*.12;
 const base=game==='memory'?12+Math.pow(quantity,1.45)*5*(preview?.8:1):quantity*(game==='matching'?12:game==='sorting'?9:game==='conveyor'?7:12);
 return Math.max(30,Math.min(1800,Math.ceil(base*effort*pace/5)*5));
}
