/** Formats produced from the source image, not separate dictionary assets. */
import {derivedFormats,type DerivedFormat} from './material-types.ts';
export {derivedFormats,type DerivedFormat} from './material-types.ts';
export type Perception='same'|DerivedFormat;
export function isDerivedFormat(value:string):value is DerivedFormat{return (derivedFormats as readonly string[]).includes(value)}
export function memoryDerivedFormat(mode:string):DerivedFormat|null{
 const value=mode.startsWith('image-')?mode.slice(6):'';
 return isDerivedFormat(value)?value:null;
}
export const matchingModes={outline:'outline',silhouette:'shadow',noise:'noise'} as const satisfies Record<DerivedFormat,string>;
export function matchingDerivedFormat(mode:string):DerivedFormat|null{return derivedFormats.find(kind=>matchingModes[kind]===mode)||null}
export function supportsPerception(game:string,kind:Perception){
 return game==='memory'||game==='matching'||kind!=='noise'&&(game==='eye'||game==='domino');
}
export function derivedGroupFormats(kind:DerivedFormat,size:number):DerivedFormat[]{
 return size===3&&kind!=='noise'?[kind,kind==='outline'?'silhouette':'outline']:[kind];
}
