import {visualClasses} from '../primitives/classNames.ts';
import type {ReactNode} from 'react';
import {Icon} from '../primitives/Icon.tsx';
import {FitCopy} from '../primitives/FitCopy.tsx';
export type MaterialPreviewClasses={root:string;meta:string;actions:string;message:string;well:string;text:string};
const classes:MaterialPreviewClasses={root:'v-material-preview',meta:'v-preview-meta',actions:'v-preview-actions',message:'v-preview-message',well:'v-fit-copy',text:'v-fit-copy-text'};
export function MaterialPreview({restore,actions,children,message,classNames=classes}:{restore?:()=>void;actions?:ReactNode;children?:ReactNode;message?:ReactNode;classNames?:MaterialPreviewClasses}){
 classNames=visualClasses(classes,classNames);
 return <section className={classNames.root} data-setup-section="preview" aria-label="Материал для игры">
  {actions&&<div className={classNames.meta}><span className="v-preview-label">Материал:</span><div className={classNames.actions}>{actions}{restore&&<button type="button" className="v-control-button v-icon-button" aria-label="Вернуть исключённый материал" title="Вернуть исключённый материал" onClick={restore}><Icon name="Return1"/></button>}</div></div>}
  {message?<FitCopy classNames={{root:classNames.well,text:classNames.text}}><p className={classNames.message} role="status">{message}</p></FitCopy>
   :<div className={classNames.well}><div className={classNames.text}>{children}</div></div>}
 </section>;
}

