import {setupTags} from './compatibility.ts';
export {setupActions,presetActions} from './compatibility.ts';
import type {TaskPreset} from '../task-presets.ts';
import type {Mechanic} from '../exercise-types.ts';
export const sceneNames={eye:'Зоркий глаз',domino:'Домино',odd:'Четвёртый лишний'};
export type SceneGame=keyof typeof sceneNames;
export function isSceneGame(game:string):game is SceneGame{return Object.hasOwn(sceneNames,game)}
// These scenes compare individual stimuli. Reuse the single-word catalog,
// without offering prompt/answer exercises that require a different check.
export function catalogFor(game:string):Mechanic{return game==='sudoku'||isSceneGame(game)?'memory':game as Mechanic}
// A shared catalogue is only a source of presets. Grant access by response and material.
export function acceptsSceneTask(game:string,p:TaskPreset){
 if(!isSceneGame(game)&&game!=='sudoku'&&p.learning.mode==='exercise')return true;
 return setupTags(game,p).length>0;
}
