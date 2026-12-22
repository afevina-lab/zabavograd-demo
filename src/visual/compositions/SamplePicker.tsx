import {formatOptions,type FormatId} from '../../settings/format-registry.ts';
import {Fragment} from 'react';
import {HoverPanel} from './HoverPanel.tsx';
export type ViewOption={divider?:boolean;reason?:string;label:string;selected:boolean;choose:()=>void};
export function viewOption(label:string,selected:boolean,choose:()=>void,divider=false):ViewOption{return {label,selected,choose,divider}}
export function pictureOptions(pictures:boolean,change:(pictures:boolean)=>void,requiresText=false):ViewOption[]{
 return formatViews(formatOptions(requiresText?['word']:['image','word']).map(o=>requiresText&&o.id==='image'?{...o,reason:'Для задания необходим текстовый материал'}:o),pictures?'image':'word',id=>change(id==='image'));
}
export function formatViews(options:ReturnType<typeof formatOptions>,selected:FormatId,choose:(id:FormatId)=>void):ViewOption[]{
 return options.map(o=>({...o,selected:o.id===selected,choose:()=>{if(!o.reason)choose(o.id)}}));
}
export function SamplePicker({options,name}:{options:ViewOption[];name:string}){
 if(!options.length)return null;
 return <HoverPanel name={name} triggerClass="v-face-trigger" panelClass="v-face-menu" panelLabel="Вид карточки">{close=><>
   <strong>{name==='Рубашка карточки'?'Рубашка':name}</strong>
   {options.map((o,i)=><Fragment key={o.label}>{i>0&&o.divider&&<hr/>}<button type="button" key={o.label} aria-pressed={o.selected} aria-disabled={!!o.reason} title={o.reason} onClick={e=>{e.preventDefault();e.stopPropagation();if(o.reason)return;close();o.choose()}}>{o.label}</button></Fragment>)}
 </>}</HoverPanel>
}
