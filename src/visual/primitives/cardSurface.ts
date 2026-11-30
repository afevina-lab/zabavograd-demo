import type {Word} from '../../material-types.ts';
export type CardSurfaceKind='picture'|'programmatic';
/** The representation, not the selected game or exercise name, chooses the skin. */
export function surfaceForWord(word:Word,picture=false,answer=false):CardSurfaceKind{
 const e=word.exercise;
 if(!e)return picture?'picture':'programmatic';
 const d=answer||e.side==='response'?e.response:e.prompt;
 return d.kind==='image'||d.kind==='quantity'||(d.kind==='comparison'&&Boolean(d.srcs?.length))?'picture':'programmatic';
}
