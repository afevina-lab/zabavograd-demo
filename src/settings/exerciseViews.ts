import {exerciseFaceFormat,fixedFormatOptions,formatOptions} from './format-registry.ts';
import {taskFormatOptions} from './format-compatibility.ts';
import type {Learning} from '../learning.ts';
import type {Word,Filters} from '../material-types.ts';
import {exerciseChoiceFormat,exerciseChoiceFormats,exerciseVariableFaces,withExerciseChoiceFormat,type ExerciseFaceSide} from '../task-registry.ts';

/** Use the actual prepared Display for fixed and mixed faces. Even an empty
 * preparation retains all nine entries without pretending a format is ready. */
export function exerciseViews(words:Word[],filters:Filters,learning:Learning,change:(next:Learning)=>void,minimum=1,face:ExerciseFaceSide='prompt',sample?:Word){
 const exercise=learning.exercise;
 if(learning.mode!=='exercise'||!exercise)return;
 const actual=sample?.exercise?.task===exercise.task?exerciseFaceFormat(sample,face==='response'):undefined;
 const side=sample?.exercise?.side==='response'?'response':face;
 if(!exerciseVariableFaces(exercise).includes(side)){
  return (actual?fixedFormatOptions(actual):formatOptions([],()=>false).map(o=>({...o,reason:'Нет подготовленного материала для этой грани'}))).map(o=>({...o,selected:o.id===actual,choose:()=>{}}));
 }
 const selected=exerciseChoiceFormat(exercise);
 return taskFormatOptions(words,filters,learning,exerciseChoiceFormats(exercise),minimum,[],side).map(option=>({
  ...option,
  selected:option.id===(actual??selected),
  choose:()=>{
   if(!option.reason)change({...learning,exercise:withExerciseChoiceFormat(exercise,option.id)});
  }
 }));
}
