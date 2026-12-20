import {Fragment} from 'react';
import {HoverPanel} from './HoverPanel.tsx';
export type ViewOption={divider?:boolean;label:string;selected:boolean;choose:()=>void};
export function viewOption(label:string,selected:boolean,choose:()=>void,divider=false):ViewOption{return {label,selected,choose,divider}}
export function pictureOptions(pictures:boolean,change:(pictures:boolean)=>void){
 return [viewOption('Картинки',pictures,()=>change(true)),viewOption('Слова',!pictures,()=>change(false))];
}
export function SamplePicker({options,name}:{options:ViewOption[];name:string}){
 if(!options.length)return null;
 return <HoverPanel name={name} triggerClass="v-face-trigger" panelClass="v-face-menu" panelLabel="Вид карточки">{close=><>
   <strong>{name==='Рубашка карточки'?'Рубашка':name}</strong>
   {options.map((o,i)=><Fragment key={o.label}>{i>0&&o.divider&&<hr/>}<button type="button" key={o.label} aria-pressed={o.selected} onClick={e=>{e.preventDefault();e.stopPropagation();close();o.choose()}}>{o.label}</button></Fragment>)}
 </>}</HoverPanel>
}
