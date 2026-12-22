import {exerciseFormats} from './format-registry.ts';
import {resolveExercisePresentation,taskFormatOptions} from './format-compatibility.ts';
import type {Learning} from '../learning.ts';
import type {Word,Filters} from '../material-types.ts';
import {taskById} from '../task-registry.ts';

export function exerciseViews(words:Word[],filters:Filters,learning:Learning,change:(next:Learning)=>void,minimum=1){
 const exercise=learning.exercise;
 if(learning.mode!=='exercise'||!exercise)return;
 const task=taskById(exercise.task);
 // Numeric/geometry faces are currently configured by their dedicated renderer.
 if(!task||task.module==='Математика')return;
 return taskFormatOptions(words,filters,learning,exerciseFormats,minimum).map(option=>({
  id:option.id,label:option.label,reason:option.reason,
  selected:resolveExercisePresentation(exercise)===option.id,
  choose:()=>{
   if(!option.reason&&(option.id==='image'||option.id==='word'))
    change({...learning,exercise:{...exercise,presentation:option.id}});
  }
 }));
}
