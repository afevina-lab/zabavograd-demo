import {visualClasses} from '../primitives/classNames.ts';
import type {ReactNode} from 'react';
export type ToolbarClasses={root:string;navigation:string;status:string;task:string;counters:string;view:string;hint:string};
const classes:ToolbarClasses={root:'v-toolbar',navigation:'v-toolbar-navigation',status:'v-toolbar-status',task:'v-toolbar-task',counters:'v-toolbar-counters',view:'v-toolbar-view',hint:'v-toolbar-hint'};
export type ToolbarProps={tools?:ReactNode;pause:ReactNode;sound:ReactNode;hint:ReactNode;task:ReactNode;counters?:ReactNode;fullscreen:ReactNode;help?:ReactNode;classNames?:ToolbarClasses};
export function Toolbar({tools,pause,sound,hint,task,counters,fullscreen,help,classNames=classes}:ToolbarProps){
 classNames=visualClasses(classes,classNames);
 return <header className={classNames.root}>
  <nav className={classNames.navigation} aria-label="Управление игрой">{pause}{sound}{hint}</nav>
  <strong className={classNames.task}>{task}</strong><div className={classNames.status}><div className={classNames.counters}>{counters}</div></div>
  <div className="v-toolbar-end">{tools}<div className={classNames.view}>{fullscreen}<button type="button" className="v-control-button v-icon-button zg-feedback-trigger" data-size="toolbar" data-zg-feedback="" title="Обратная связь" aria-label="Обратная связь"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4h16v12H9l-5 4z"/><path d="M12 7v4m0 2v.1"/></svg></button></div></div>
  {help&&<p className={classNames.hint+' v-surface--panel'} role="status">{help}</p>}
 </header>;
}
