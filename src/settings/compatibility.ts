import {supportsPerception} from '../derived-formats.ts';
import type {Learning} from '../learning.ts';
import type {Mechanic} from '../exercise-types.ts';
import type {TaskPreset} from '../task-presets.ts';

export const capabilities:Record<string,string[]>={
 memory:['Пара','Совпадение по признаку','Запоминание'],
 matching:['Пара','Совпадение по признаку','Однозначное соответствие'],
 sorting:['Классификация'],transformations:['Воспроизведение'],
 conveyor:['Да/нет'],maze:['Да/нет'],arrows:['Маршрут'],
 odd:['Исключение'],eye:['Совпадение'],domino:['Совпадение'],sudoku:['Ограничения']
};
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

export const exerciseEngines:Mechanic[]=['memory','matching','transformations','sorting','conveyor','maze'];
export function matchingTags(game:string,tags:string[],arrows=false){
 const available=capabilities[game==='maze'&&arrows?'arrows':game]||[];
 return tags.filter(tag=>available.includes(tag));
}
export function mazeMode(l:Learning,mode:'arrows'|'rule'){
 if(l.mode==='structure'||l.namingLanguage)return 'arrows';
 if(l.mode==='math'||l.mode==='exercise'&&l.exercise?.task!=='figure-rule')return 'rule';
 return mode;
}
export function soundAction(route:string,arrows=false,check='none'){
 if(route==='odd')return 'Исключение';
 if(route==='sorting')return 'Распределение';
 if(route==='maze'&&!arrows||route==='conveyor'&&check==='material')return 'Отбор по условию';
 return 'Называние';
}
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

export function setupTags(game:string,p:TaskPreset){
 if(p.perception&&!supportsPerception(game,p.perception))return [];
 return presetActions(p).filter(action=>setupActions[game]?.includes(action));
}
