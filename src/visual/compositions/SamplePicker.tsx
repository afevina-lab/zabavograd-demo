import {HoverPanel} from './HoverPanel.tsx';
export type ViewOption={label:string;selected:boolean;choose:()=>void};
export function viewOption(label:string,selected:boolean,choose:()=>void):ViewOption{return {label,selected,choose}}
export function pictureOptions(pictures:boolean,change:(pictures:boolean)=>void){
 return [viewOption('Картинки',pictures,()=>change(true)),viewOption('Слова',!pictures,()=>change(false))];
}
export function SamplePicker({options,name}:{options:ViewOption[];name:string}){
 if(!options.length)return null;
 return <HoverPanel name={name} triggerClass="v-face-trigger" panelClass="v-face-menu" panelLabel="Вид карточки">{close=><>
   <strong>{name==='Рубашка карточки'?'Рубашка':name}</strong>
   {options.map(o=><button type="button" key={o.label} aria-pressed={o.selected} onClick={e=>{e.preventDefault();e.stopPropagation();close();o.choose()}}>{o.label}</button>)}
 </>}</HoverPanel>
}
