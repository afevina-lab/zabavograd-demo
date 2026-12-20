import type {TaskPreset} from '../task-presets.ts';
import type {Mechanic} from '../exercise-types.ts';
export const sceneNames={eye:'Зоркий глаз',domino:'Домино',odd:'Четвёртый лишний'};
export type SceneGame=keyof typeof sceneNames;
export function isSceneGame(game:string):game is SceneGame{return Object.hasOwn(sceneNames,game)}
// These scenes compare individual stimuli. Reuse the single-word catalog,
// without offering prompt/answer exercises that require a different check.
export function catalogFor(game:string):Mechanic{return game==='sudoku'||isSceneGame(game)?'memory':game as Mechanic}
export function acceptsSceneTask(game:string,p:TaskPreset){
 if(game==='sudoku')return p.learning.mode!=='exercise';
 if(!isSceneGame(game))return true;
 if(game==='domino'&&p.learning.mode==='exercise')return p.learning.exercise?.task==='number-quantity';
 if(game==='odd')return p.learning.mode==='lexical'&&!!p.learning.categoryPaths?.length;
 return !['exercise','math'].includes(p.learning.mode);
}
