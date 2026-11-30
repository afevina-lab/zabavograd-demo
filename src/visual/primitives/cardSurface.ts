import type {Word} from '../../material-types.ts';
export type CardSurfaceKind='picture'|'programmatic';
/** Representation requests a skin; geometry permits the programmatic variant only on narrow cards. */
export function surfaceForWord(word:Word,picture=false,answer=false):CardSurfaceKind{
 const e=word.exercise;
 if(!e)return picture?'picture':'programmatic';
 const d=answer||e.side==='response'?e.response:e.prompt;
 return d.kind==='image'||d.kind==='quantity'||(d.kind==='comparison'&&Boolean(d.srcs?.length))?'picture':'programmatic';
}

/** Programmatic surfaces are reserved for actual narrow text cards. */
export function surfaceForGeometry(requested:CardSurfaceKind,width:number,height:number):CardSurfaceKind{return requested==='programmatic'&&height>0&&width/height>1.6?'programmatic':'picture';}
