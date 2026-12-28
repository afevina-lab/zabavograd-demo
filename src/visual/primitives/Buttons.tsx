import type {AnchorHTMLAttributes,ButtonHTMLAttributes,Ref} from 'react';
import {Icon} from './Icon.tsx';
export type ButtonSize='standard'|'stepper'|'launch'|'trigger'|'chip'|'attached'|'suggestion'|'compact';
export type IconButtonSize='standard'|'toolbar'|'heading'|'answer'|'compact'|'glyph';
export function Button({tone='primary',size='standard',children,className='',...props}:ButtonHTMLAttributes<HTMLButtonElement>&{tone?:'primary'|'secondary'|'quiet';size?:ButtonSize;ref?:Ref<HTMLButtonElement>}){
 return <button type="button" {...props} data-size={size} className={`v-control-button v-button v-button--${tone} ${className}`}>{children}</button>;
}
type IconButtonContent={icon:string;glyph?:never}|{icon?:never;glyph:string};
export function IconButton({label,icon,glyph,size='standard',...props}:Omit<ButtonHTMLAttributes<HTMLButtonElement>,'children'|'aria-label'>&IconButtonContent&{label:string;size?:IconButtonSize;ref?:Ref<HTMLButtonElement>}){
 return <button type="button" {...props} data-size={size} className={`v-control-button v-icon-button ${props.className||''}`} aria-label={label} title={label}>{glyph===undefined?<Icon name={icon}/>:<span aria-hidden="true" className="v-icon-glyph">{glyph}</span>}</button>;
}
export function IconLink({label,icon,size='standard',className='',...props}:Omit<AnchorHTMLAttributes<HTMLAnchorElement>,'children'|'aria-label'|'href'>&{label:string;icon:string;href:string;size?:IconButtonSize}){
 return <a {...props} data-size={size} className={`v-control-button v-icon-button ${className}`} aria-label={label} title={label}><Icon name={icon}/></a>;
}

