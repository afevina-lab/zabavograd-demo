import {useState} from 'react';
import {type ThemeId} from '../../design-system/themes.ts';
import {CardSurface} from '../primitives/Card.tsx';
import {CardArtwork} from '../../CardArtwork.tsx';
import {CaptionText} from '../primitives/CaptionText.tsx';
import {FitCopy} from '../primitives/FitCopy.tsx';
import {SamplePicker,viewOption} from './SamplePicker.tsx';
import type {Word} from '../../material-types.ts';
import type {ConveyorLevel} from '../../conveyor.ts';

export function ConveyorPreview({word,words,text,material,captions,setCaptions,setMaterial,level,stopCenter}:{theme:ThemeId;word?:Word;words?:Word[];text?:string;material:string;captions:boolean;setCaptions:(v:boolean)=>void;setMaterial:(v:string)=>void;level:ConveyorLevel;stopCenter:boolean}){
 const [index,setIndex]=useState(0);word=words?.length?words[index%words.length]:word;
 const duration=({'very-slow':14,slow:11,easy:8,medium:6,hard:4})[level];
 return <div className="v-conveyor-preview"><div className="v-conveyor-preview-stage">
  <div className={'v-conveyor-preview-motion '+(stopCenter?'has-stop':'')} style={{animationDuration:duration+'s'}} onAnimationIteration={()=>setIndex(i=>i+1)}>
   <CardSurface className="v-conveyor-preview-card">
    {['pictures','words'].includes(material)&&<SamplePicker name="Вид карточки" options={[viewOption('Картинка',material==='pictures',()=>setMaterial('pictures')),viewOption('Слово',material==='words',()=>setMaterial('words'))]}/>}
    {material==='pictures'&&word?.variants?.[0]?<CardArtwork image={word.variants[0]} label={word.label}/>:<FitCopy game>{word?.label||text||'Карточка'}</FitCopy>}
    {material==='pictures'&&word&&<button type="button" className="v-sample-caption" aria-label="Подпись карточки" aria-pressed={captions} onClick={()=>setCaptions(!captions)}>{captions?<CaptionText>{word.label}</CaptionText>:'+ подпись'}</button>}
   </CardSurface>
  </div>
 </div></div>;
}
