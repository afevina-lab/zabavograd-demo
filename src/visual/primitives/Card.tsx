import {CardSkin} from './CardSkin.tsx';
import {useCardGeometry} from './useCardGeometry.ts';
import type {CardSurfaceKind} from './cardSurface.ts';
import type {ButtonHTMLAttributes,CSSProperties,HTMLAttributes,ReactNode,Ref} from 'react';
export function Artwork({src,alt='',fit='contain'}:{src:string;alt?:string;fit?:'contain'|'cover'}){return <img className="v-artwork" src={src} alt={alt} style={{'--v-art-fit':fit} as CSSProperties}/>}
/** The complete watercolor artwork moves with its card, without texture joins. */
export type CardFeedback='idle'|'wrong'|'correct'|'matched';
type CardState={feedback?:CardFeedback;entering?:boolean;surface?:CardSurfaceKind};
export function CardButton({framed=true,children,feedback='idle',entering=false,surface='picture',ref,className='v-card',...props}:ButtonHTMLAttributes<HTMLButtonElement>&CardState&{framed?:boolean;ref?:Ref<HTMLButtonElement>}){
 const measuredRef=useCardGeometry(ref);
 return <button type="button" {...props} ref={measuredRef} data-requested-surface={surface} data-surface={surface} className={['v-card',className].filter(Boolean).filter((value,index,array)=>array.indexOf(value)===index).join(' ')} data-feedback={feedback} data-entering={entering||undefined}>{framed&&<CardSkin/>}{children}</button>;
}
export function CardSurface({back=false,backColor,children,feedback='idle',entering=false,surface='picture',ref,className='v-card-surface',...props}:HTMLAttributes<HTMLDivElement>&CardState&{back?:boolean;backColor?:string;ref?:Ref<HTMLDivElement>}){
 const measuredRef=useCardGeometry(ref);
 return <div {...props} ref={measuredRef} data-requested-surface={surface} data-surface={surface} className={['v-card-surface',className].filter(Boolean).filter((value,index,array)=>array.indexOf(value)===index).join(' ')} data-feedback={feedback} data-entering={entering||undefined}><CardSkin back={back} backColor={backColor}/>{children}</div>;
}
export function Card({children,label,selected=false,onClick}:{children:ReactNode;label:string;selected?:boolean;onClick?:()=>void}){
 return <CardButton aria-label={label} aria-pressed={selected} onClick={onClick}>{children}</CardButton>;
}



