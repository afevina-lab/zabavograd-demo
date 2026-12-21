import type {TaskPreset} from '../task-presets.ts';
import type {Mechanic} from '../exercise-types.ts';
export const sceneNames={eye:'Зоркий глаз',domino:'Домино',odd:'Четвёртый лишний'};
export type SceneGame=keyof typeof sceneNames;
export function isSceneGame(game:string):game is SceneGame{return Object.hasOwn(sceneNames,game)}
// These scenes compare individual stimuli. Reuse the single-word catalog,
// without offering prompt/answer exercises that require a different check.
export function catalogFor(game:string):Mechanic{return game==='sudoku'||isSceneGame(game)?'memory':game as Mechanic}
// A shared catalogue is only a source of presets. Grant access by response and material.
type Action='Называние'|'Вычисление'|'Зрительное сравнение'|'Тематическое исключение'|'Звуковое исключение'|'Геометрическое исключение'|'Количество на костяшках'|'Распределение'|'Отбор по условию';
const common:Action[]=['Называние','Вычисление'];
export const setupActions:Record<string,Action[]>={
 memory:[...common,'Зрительное сравнение'],matching:[...common,'Зрительное сравнение'],
 transformations:common,sorting:['Распределение','Вычисление'],
 conveyor:[...common,'Отбор по условию'],maze:[...common,'Отбор по условию'],
 eye:['Называние','Зрительное сравнение'],domino:['Называние','Зрительное сравнение','Количество на костяшках'],
 odd:['Тематическое исключение','Звуковое исключение','Геометрическое исключение'],
 sudoku:['Называние']
};
export function presetActions(p:TaskPreset):Action[]{
 const l=p.learning;
 if(l.mode==='math')return ['Вычисление'];
 if(p.perception)return ['Зрительное сравнение'];
 if(l.mode==='exercise')return l.exercise?.task==='figure-name'?['Геометрическое исключение']:l.exercise?.task==='number-quantity'?['Количество на костяшках']:[];
 if(l.namingLanguage)return ['Называние'];
 const result:Action[]=['Называние','Распределение'];
 if(l.mode==='lexical'&&l.categoryPaths?.length)result.push('Тематическое исключение');
 if(l.mode==='differentiation'){
  result.push('Отбор по условию');
  if(p.id==='setup:differentiation')result.push('Звуковое исключение');
 }
 return result;
}
export function acceptsSceneTask(game:string,p:TaskPreset){
 if(!isSceneGame(game)&&game!=='sudoku'&&p.learning.mode==='exercise')return true;
 return presetActions(p).some(action=>setupActions[game]?.includes(action));
}
