import {conditionVocabulary} from './condition-vocabulary.ts';
import {taskById} from '../task-registry.ts';
import type {Learning} from '../learning.ts';
const wordConditions=['sound','letter','position','cluster','structure','syllables','topic'] as const;
const numericTasks=new Set(['composition','neighbors','comparison','parity','number-quantity']);
export type ConditionGroup='speech'|'reading'|'material'|'math'|'language'|'geometry';
const meta:Record<string,{title:string;group:ConditionGroup}>={
 sound:{title:'Звук',group:'speech'},letter:{title:'Буква',group:'reading'},position:{title:'Позиция звука',group:'speech'},cluster:{title:'Стечение согласных',group:'speech'},
 structure:{title:'Слоговая структура',group:'reading'},syllables:{title:'Количество слогов',group:'reading'},topic:{title:'Лексическая тема',group:'material'},mode:{title:'Учебная задача',group:'material'},
 arithmetic:{title:'Арифметическое действие',group:'math'},range:{title:'Числовой диапазон',group:'math'},answer:{title:'Заданный ответ',group:'math'},zero:{title:'Ноль',group:'math'},tenTransition:{title:'Переход через десяток',group:'math'},
 language:{title:'Язык',group:'language'},article:{title:'Артикль',group:'language'},geometry:{title:'Признак фигур',group:'geometry'}
};
export const conditions=[...conditionVocabulary,{id:'topic',labels:['Лексическая тема']},{id:'language',labels:['Язык']},{id:'article',labels:['С артиклем']},{id:'geometry',labels:['Признак фигур']}].map(condition=>({...condition,...meta[condition.id]}));
export function conditionIds(l:Learning):readonly string[]{
 if(l.mode==='math')return ['arithmetic','range','answer','zero','tenTransition'];
 if(l.mode==='exercise'){
  const t=l.exercise?.task||'';
  if(!taskById(t))return [];
  if(numericTasks.has(t))return ['range'];
  if(t==='figure-rule')return ['geometry'];
  if(t==='figure-name')return [];
  if(t==='translation')return [...wordConditions,'language','article'];
  return wordConditions;
 }
 return wordConditions;
}
export const conditionAvailable=(l:Learning,id:string)=>conditionIds(l).includes(id);
export function conditionOptions(l:Learning){
 const available=new Set(conditionIds(l));
 return conditions.map(condition=>({...condition,available:available.has(condition.id),reason:available.has(condition.id)?undefined:'Не применяется к выбранной задаче'}));
}
export const registeredConditionLabels=()=>conditions.flatMap(c=>[...c.labels]);
