import {useState,type ReactNode} from 'react';
import {CardSurface} from '../primitives/Card.tsx';
import {FitCopy} from '../primitives/FitCopy.tsx';
import {SamplePicker,type ViewOption} from './SamplePicker.tsx';
import type {ConveyorLevel} from '../../conveyor.ts';

export function ConveyorPreview({cards,options,level,stopCenter}:{cards:ReactNode[];options?:ViewOption[];level:ConveyorLevel;stopCenter:boolean}){
 const [index,setIndex]=useState(0),card=cards.length?cards[index%cards.length]:undefined;
 const duration=({'very-slow':14,slow:11,easy:8,medium:6,hard:4})[level];
 return <div className="v-conveyor-preview"><div className="v-conveyor-preview-stage">
  <div className={'v-conveyor-preview-motion '+(stopCenter?'has-stop':'')} style={{animationDuration:duration+'s'}} onAnimationIteration={()=>setIndex(i=>i+1)}>
   <CardSurface className="v-conveyor-preview-card">
    {options?.length?<SamplePicker name="Вид карточки" options={options}/>:null}
    {card??<FitCopy game>Карточка</FitCopy>}
   </CardSurface>
  </div>
 </div></div>;
}
