import {useState} from 'react';
import {Button} from './Buttons.tsx';
import {visualClasses} from './classNames.ts';
import {THEMES,THEME_IDS,type ThemeId} from '../../design-system/themes.ts';

export type ThemeChoiceClasses={root:string;choices:string;thumbnail:string;selected:string};
const classes:ThemeChoiceClasses={root:'v-theme-section',choices:'v-theme-choice',thumbnail:'v-theme-thumbnail',selected:'is-selected'};
export function ThemeChoice({value,onChange,classNames=classes,thumbnailThemeClass=false}:{value:ThemeId;onChange:(value:ThemeId)=>void;classNames?:ThemeChoiceClasses;thumbnailThemeClass?:boolean}){
 const [expanded,setExpanded]=useState(false);
 const current=THEMES[value];
 classNames=visualClasses(classes,classNames);
 return <div className={classNames.root} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setExpanded(false)}} onKeyDown={e=>{if(e.key==='Escape')setExpanded(false)}}>
 <button type="button" className="v-theme-trigger" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)} style={{backgroundImage:'url("'+import.meta.env.BASE_URL+current.scene.background+'")'}}><span>{current.label}</span></button>
 <div hidden={!expanded} className={classNames.choices} role="group" aria-label="Оформление игры">
  {THEME_IDS.map(id=><Button tone="quiet" key={id} aria-pressed={value===id} className={value===id?classNames.selected:undefined} onClick={()=>{onChange(id);setExpanded(false)}}>
   <i className={[classNames.thumbnail,thumbnailThemeClass?id:''].filter(Boolean).join(' ')} aria-hidden="true" style={{backgroundColor:THEMES[id].palette.accent,backgroundImage:THEMES[id].scene.background?`url("${import.meta.env.BASE_URL+THEMES[id].scene.background}")`:undefined}}/>
   {THEMES[id].label}
  </Button>)}
 </div></div>;
}
