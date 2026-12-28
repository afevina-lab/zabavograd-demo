import {surfaceForWord} from '../visual/primitives/cardSurface.ts';
import {readingFace} from '../reading.ts';
import {displayDescriptor} from '../settings/format-registry.ts';
import {FitCopy} from '../visual/primitives/FitCopy.tsx';
import type {ReactNode} from 'react';
import {TransformationView} from '../visual/games/TransformationView.tsx';
import {usePlayLayout,type PlayRuntime} from '../phaser/PlayScene.tsx';
import {transformationSceneLayout} from '../phaser/boardGeometry.ts';
import type {Word} from '../model.ts';
import {CardArtwork} from '../CardArtwork.tsx';
import {TRANSFORMATION_SCENES} from './themes.ts';
import {assetUrl,type ThemeId} from './themes.ts';
import {transformationArtwork,transformationFaceFormat,transformationResult,type TransformationMode,type TransformationPhase} from '../transformations.ts';
export function TransformationScene({theme,word,mode,phase,runtime,paused,children}:{theme:ThemeId;word:Word;mode:TransformationMode;phase:TransformationPhase;runtime:PlayRuntime;paused:boolean;children?:ReactNode}){
 const scene=TRANSFORMATION_SCENES[theme],result=transformationResult(mode,phase==='answer');
 const url=(p:string)=>assetUrl(p,import.meta.env.BASE_URL);
 const text=transformationFaceFormat(mode,phase==='answer',word)==='word'?readingFace(word.label.toLocaleUpperCase('ru'),undefined,word):undefined;
 const programmatic=word.exercise?surfaceForWord(word,false,phase==='answer')==='programmatic':!!text;
 const resolved={...scene,background:scene.background?url(scene.background):undefined,back:scene.back?url(scene.back):undefined,glass:scene.glass?url(scene.glass):undefined,frame:scene.frame?url(scene.frame):undefined};
 const {setElement,geometry}=usePlayLayout(runtime,transformationSceneLayout);
 const layout=geometry?.(programmatic,result.scale);
 return <TransformationView rootRef={setElement} layout={layout} programmatic={programmatic} scene={resolved} phase={phase} paused={paused} count={result.count} small={result.scale===.5}>
    {children??(text?<FitCopy game material={displayDescriptor(text)}>{text.text}</FitCopy>:<div className="v-transformation-object transformation-object" style={layout?.object}><CardArtwork image={transformationArtwork(word,mode)!} label={word.label} number={result.count===7?'plural':'singular'}/></div>)}
 </TransformationView>;
}


