import {CardSkin} from '../primitives/CardSkin.tsx';
import {CardSurface} from '../primitives/Card.tsx';
import {visualClasses} from '../primitives/classNames.ts';
import type {CSSProperties,ReactNode,Ref} from 'react';
export type TransformationArtwork={kind:'flip'|'depth'|'rays';background?:string;back?:string;glass?:string;frame?:string};
export type TransformationClasses={root:string;background:string;chamber:string;back:string;flipBack:string;flipFront:string;content:string;rays:string;glass:string;frame:string};
const classes:TransformationClasses={root:'v-transformation-scene',background:'v-transformation-background',chamber:'v-transformation-chamber',back:'v-transformation-back',flipBack:'v-transformation-flip-back',flipFront:'v-transformation-flip-front',content:'v-transformation-content',rays:'v-transformation-rays',glass:'v-transformation-glass',frame:'v-transformation-frame'};
/** Artwork URLs and transformation state are supplied by the adapter, never inferred here. */
export function TransformationView({scene,phase,count,small,children,rootRef,layout,paused,programmatic=false,classNames=classes}:{scene:TransformationArtwork;programmatic?:boolean;phase:string;count:number;small:boolean;children:ReactNode;classNames?:TransformationClasses;rootRef:Ref<HTMLDivElement>;layout?:{chamber:CSSProperties;content:CSSProperties};paused:boolean}){
 classNames=visualClasses(classes,classNames);
 return <div ref={rootRef} className={classNames.root} data-scene={programmatic?'flip':scene.kind} data-programmatic={programmatic} data-phase={phase} data-paused={paused||undefined}>
  {scene.background&&<img className={classNames.background} src={scene.background} alt=""/>}
  {layout&&<div className={classNames.chamber} style={layout.chamber}>
   {!programmatic&&(scene.kind==='flip'?<><CardSkin back className={classNames.back+' '+classNames.flipBack}/><CardSkin className={classNames.back+' '+classNames.flipFront}/></>:scene.back&&<img className={classNames.back} src={scene.back} alt=""/>)}
   <div className={classNames.content} style={layout.content} data-count={count} data-small={small} aria-live="polite">{programmatic?<CardSurface surface="programmatic" className="v-transformation-programmatic">{children}</CardSurface>:children}</div>
   {!programmatic&&scene.kind==='rays'&&<div className={classNames.rays} aria-hidden="true"/>}
   {!programmatic&&scene.glass&&<img className={classNames.glass} src={scene.glass} alt=""/>}
   {!programmatic&&scene.frame&&scene.kind!=='flip'&&<img className={scene.kind==='depth'?classNames.back:classNames.frame} src={scene.frame} alt=""/>}
  </div>}
 </div>;
}
