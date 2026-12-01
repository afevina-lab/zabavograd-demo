import {Button} from '../primitives/Buttons.tsx';
export type AlbumTab='material'|'task'|'rules'|'preview'|'appearance';
export function AlbumTabs({value,onChange,compact,id}:{value:AlbumTab;onChange:(v:AlbumTab)=>void;compact:boolean;id:string}){
 const tabs: [AlbumTab,string,string][]=[['material','▦','Материал'],['task','✎','Задание'],['rules','⚑','Правила'],...(compact?[['preview','◉','Предпросмотр'],['appearance','◐','Оформление']] as [AlbumTab,string,string][]:[])];
 return <nav className="v-album-tabs" role="tablist" aria-label="Разделы настройки">{tabs.map(([key,icon,label])=><Button tone="quiet" key={key} role="tab" id={id+'-'+key} aria-controls={id+'-page'} aria-selected={key===value} onClick={()=>onChange(key)}><span className="v-album-tab-icon" data-icon={icon} aria-hidden="true"/>{label}</Button>)}</nav>;
}
