import {formatLabel} from './format-registry.ts';
import type {Learning} from '../learning.ts';
import {taskById} from '../task-registry.ts';

export function exerciseViews(learning:Learning,change:(next:Learning)=>void){
 const exercise=learning.exercise;
 if(learning.mode!=='exercise'||!exercise)return;
 const task=taskById(exercise.task);
 if(!task||task.module==='Математика'||task.presentations.length!==2)return;
 return task.presentations.map(presentation=>({
  label:formatLabel(presentation),
  selected:(exercise.presentation??'word')===presentation,
  choose:()=>change({...learning,exercise:{...exercise,presentation,target:undefined}})
 }));
}
