import {useId,type ReactNode} from 'react';
import {CardSurface} from '../primitives/Card.tsx';

/** Workshop geometry on the original 240-unit canvas. Keep content in the inner 176 units. */
export function SampleFrame({children,back=false}:{children:ReactNode;back?:boolean}){
 const id=useId(),paint=(name:string)=>'url(#'+id+name+')';
 const base='var(--setup-card)',edge='var(--setup-line)',cant='var(--setup-cant)',paper='var(--setup-sheet)';
 const mix=(a:string,b:string,p:number)=>'color-mix(in srgb,'+a+' '+(100-p)+'%,'+b+')';
 const deep=mix(base,edge,32),bright=mix(base,'#fff1c8',17),shadow=mix(cant,'#302319',39),light=mix(cant,'#fff9e5',25);
 return <CardSurface className={back?'v-sample-back':'v-sample-face'}>
 <svg className="v-sample-skin" aria-hidden="true" viewBox="0 0 240 242">
 <defs>
  <linearGradient id={id+'rim'} x2="78%" y2="100%"><stop stopColor={bright}/><stop offset=".17" stopColor={mix(base,'#fff1c8',7)}/><stop offset=".46" stopColor={base}/><stop offset=".76" stopColor={base}/><stop offset="1" stopColor={deep}/></linearGradient>
  <radialGradient id={id+'field'} cx="24%" cy="15%" r="94%"><stop stopColor={back?mix(base,'#fff4d4',13):mix(paper,'#fffdf3',19)}/><stop offset=".6" stopColor={back?base:paper}/><stop offset="1" stopColor={back?mix(base,edge,18):mix(paper,edge,4.5)}/></radialGradient>
  <linearGradient id={id+'bead'} x2="80%" y2="100%"><stop stopColor={light}/><stop offset=".32" stopColor={cant}/><stop offset=".72" stopColor={shadow}/><stop offset="1" stopColor={cant}/></linearGradient>
  <clipPath id={id+'clip'}><rect x="8" y="8" width="224" height="224" rx="28"/></clipPath>
  <path id={id+'leaf'} d="M25 57V42Q25 25 42 25H57Q52 32 46 32Q53 37 43 39Q47 47 39 43Q37 53 32 46Q32 52 25 57ZM31 31L46 46L34 30Z" fillRule="evenodd"/>
 </defs>
 <rect x="4" y="8" width="232" height="232" rx="31" fill={edge} stroke={edge}/>
 <rect x="4" y="4" width="232" height="232" rx="31" fill={edge} stroke={edge} strokeWidth="1.7"/>
 <rect x="8" y="8" width="224" height="224" rx="28" fill={paint('rim')}/>
 <rect x="11" y="11" width="218" height="218" rx="25" fill="none" stroke={bright} strokeWidth="1.2" opacity=".8"/>
 <rect x="18" y="18" width="204" height="204" rx="22" fill={paint('field')} stroke={deep} strokeWidth="1.5"/>
 <image href={import.meta.env.BASE_URL+'preview/gui-workshop/card-pencil.webp'} x="8" y="8" width="224" height="224" opacity=".34" clipPath={paint('clip')}/>
 <rect x="19" y="20" width="202" height="202" rx="22" fill="none" stroke={shadow} strokeWidth="5"/>
 <rect x="19" y="19" width="202" height="202" rx="22" fill="none" stroke={paint('bead')} strokeWidth="3.2"/>
 <path d="M19 97V42Q19 19 42 19H169Q194 19 208 27" fill="none" stroke={light} strokeWidth="1.1"/>
 <path d="M9 85V36Q9 9 36 9H165" fill="none" stroke="#fff9da" strokeWidth="1.8" opacity=".65"/>
 <path d="M231 147V201Q231 231 201 231H65" fill="none" stroke={deep} strokeWidth="1.6" opacity=".7"/>
 {[0,90,180,270].map(angle=><use key={angle} href={'#'+id+'leaf'} transform={'rotate('+angle+' 120 120)'} fill={back?cant:mix(cant,edge,57)}/>)}
 </svg>{children}</CardSurface>
}
