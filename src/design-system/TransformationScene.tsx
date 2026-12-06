import {CardSurface} from '../visual/primitives/Card.tsx';
import {surfaceForWord} from '../visual/primitives/cardSurface.ts';
import {FitCopy} from '../visual/primitives/FitCopy.tsx';
import type {ReactNode} from 'react';
import {TransformationView,type TransformationClasses} from '../visual/games/TransformationView.tsx';
import type {Word} from '../model.ts';
import {CardArtwork} from '../CardArtwork.tsx';
import {countingImage} from '../exercise-generator.ts';
import {TRANSFORMATION_SCENES} from './themes.ts';
import {assetUrl,type ThemeId} from './themes.ts';
import {transformationResult,type TransformationMode,type TransformationPhase} from '../transformations.ts';
export function TransformationScene({theme,word,mode,phase,children}:{theme:ThemeId;word:Word;mode:TransformationMode;phase:TransformationPhase;children?:ReactNode}){
 const scene=TRANSFORMATION_SCENES[theme],result=transformationResult(mode,phase==='answer');
 const url=(p:string)=>assetUrl(p,import.meta.env.BASE_URL);
 const programmatic=word.exercise?surfaceForWord(word,false,phase==='answer')==='programmatic':Boolean(word.materialKind)||result.kind==='word';
 const resolved={...scene,background:scene.background?url(scene.background):undefined,back:scene.back?url(scene.back):undefined,glass:scene.glass?url(scene.glass):undefined,frame:scene.frame?url(scene.frame):undefined};
 return <TransformationView programmatic={programmatic} scene={resolved} phase={phase} count={result.count} small={result.scale===.5}>
    {children??((result.kind==='word'||word.materialKind)?<FitCopy game>{word.label.toLocaleUpperCase('ru')}</FitCopy>:<div className="v-transformation-object transformation-object"><CardArtwork image={(mode==='many'?countingImage(word):undefined)||word.variants![0]} label={word.label} number={result.count===7?'plural':'singular'}/></div>)}
 </TransformationView>;
}


