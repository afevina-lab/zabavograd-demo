import type {Word} from '../../material-types.ts';
import {exerciseFaceFormat,fixedFormatOptions,formatOptions,type FormatId} from '../../settings/format-registry.ts';
import {Fragment} from 'react';
import {HoverPanel} from './HoverPanel.tsx';
export type ViewOption={divider?:boolean;reason?:string;label:string;selected:boolean;choose:()=>void};
export function viewOption(label:string,selected:boolean,choose:()=>void,divider=false):ViewOption{return {label,selected,choose,divider}}
export function formatViews(options:ReturnType<typeof formatOptions>,selected:FormatId,choose:(id:FormatId)=>void):ViewOption[]{
 return options.map(o=>({...o,selected:o.id===selected,choose:()=>{if(!o.reason)choose(o.id)}}));
}
export function fixedFormatViews(id:FormatId,hasMaterial=true,reason?:string):ViewOption[]{
 return formatViews(fixedFormatOptions(id,hasMaterial,reason),id,()=>{});
}
export function fixedExerciseFaceViews(word:Word|undefined,answer=false):ViewOption[]|undefined{
 const id=exerciseFaceFormat(word,answer);
 return id?fixedFormatViews(id):undefined;
}
export function SamplePicker({options,name}:{options:ViewOption[];name:string}){
 if(!options.length)return null;
 return <HoverPanel name={name} triggerClass="v-face-trigger" panelClass="v-face-menu" panelLabel="Вид карточки">{close=><>
   <strong>{name==='Рубашка карточки'?'Рубашка':name}</strong>
   {options.map((o,i)=><Fragment key={o.label}>{i>0&&o.divider&&<hr/>}<button type="button" key={o.label} aria-pressed={o.selected} aria-disabled={!!o.reason} title={o.reason} onClick={e=>{e.preventDefault();e.stopPropagation();if(o.reason)return;close();o.choose()}}>{o.label}</button></Fragment>)}
 </>}</HoverPanel>
}
