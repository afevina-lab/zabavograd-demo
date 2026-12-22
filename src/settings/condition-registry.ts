import {conditionVocabulary} from './condition-vocabulary.ts';
import {taskById} from '../task-registry.ts';
import type {Learning} from '../learning.ts';
const wordConditions=['sound','letter','position','cluster','structure','syllables','topic'] as const;
const numericTasks=new Set(['composition','neighbors','comparison','parity','number-quantity']);
export const conditions=[...conditionVocabulary,{id:'topic',labels:['Лексическая тема']},{id:'language',labels:['Язык']},{id:'article',labels:['С артиклем']},{id:'geometry',labels:['Признак фигур']}] as const;
export function conditionIds(l:Learning):readonly string[]{
 if(l.mode==='math')return ['arithmetic','range','answer','zero'];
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
export const registeredConditionLabels=()=>conditions.flatMap(c=>[...c.labels]);
