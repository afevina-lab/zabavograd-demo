import {CardArtwork} from './CardArtwork.tsx';
import {ExerciseFace} from './ExerciseFace.tsx';
import {readingFace} from './reading.ts';
import {displayDescriptor} from './settings/format-registry.ts';
import {FitCopy} from './visual/primitives/FitCopy.tsx';
import {CaptionText} from './visual/primitives/CaptionText.tsx';
import type {ConveyorCard} from './conveyor.ts';
import type {Learning} from './learning.ts';

/** The preview and play adapters display the same prepared card, not a
 * separately chosen dictionary word. Spelling errors and generated prompts
 * therefore remain visible exactly as in the actual game. */
export function ConveyorFace({card,learning,material,captions,toggleCaption}:{card:ConveyorCard;learning:Learning;material:string;captions:boolean;toggleCaption?:()=>void}){
 const materialText=card.textUnit?{text:card.text,unit:card.textUnit}:card.text;
 const face=readingFace(materialText,learning,card.word??card.selectionWord);
 const label=face.text;
 if(card.word?.exercise)return <ExerciseFace word={card.word}/>;
 if(material==='pictures'&&card.word?.variants?.[0])return <><CardArtwork image={card.word.variants[0]} label={card.text}/>{toggleCaption?<button type="button" className="v-sample-caption" aria-label="Подпись карточки" aria-pressed={captions} onClick={toggleCaption}>{captions?<CaptionText>{label}</CaptionText>:'+ подпись'}</button>:captions&&<small><CaptionText>{label}</CaptionText></small>}</>;
 return <FitCopy game nowrap={face.unit!=='phrase'&&face.unit!=='sentence'} material={displayDescriptor(face)}>{label}</FitCopy>;
}
