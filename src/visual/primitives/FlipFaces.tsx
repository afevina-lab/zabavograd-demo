import {CardSkin} from './CardSkin.tsx';
import type {CardSurfaceKind} from './cardSurface.ts';
import {visualClasses} from './classNames.ts';
import type {CSSProperties,ReactNode} from 'react';
const classes={inner:'v-flip-inner',back:'v-flip-back',front:'v-flip-front'};
/** Both faces share one transform owner; the game decides which face is visible. */
export function FlipFaces({back,backColor,front,frontStyle,surface='picture',revealed=false,classNames=classes}:{back:ReactNode;backColor?:string;front:ReactNode;frontStyle?:CSSProperties;surface?:CardSurfaceKind;revealed?:boolean;classNames?:typeof classes}){
 classNames=visualClasses(classes,classNames);
 return <span className={classNames.inner} data-revealed={revealed}><span className={classNames.back}><CardSkin back backColor={backColor}/>{back}</span><span className={classNames.front} data-surface={surface} style={frontStyle}><CardSkin/>{front}</span></span>;
}

