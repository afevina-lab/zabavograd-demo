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
/** Exact support for derived/same-picture perception modes. This is deliberately
 * separate from the nine-format face registry: it does not imply support for
 * exercise, numeric or lexical render paths. */
export const derivedPerceptionCapabilities={
 memory:['same',...derivedFormats],
 matching:['same',...derivedFormats],
 eye:['same','outline','silhouette'],
 domino:['same','outline','silhouette']
} as const satisfies Record<string,readonly Perception[]>;

export function supportsPerception(game:string,kind:Perception){
 if(!Object.hasOwn(derivedPerceptionCapabilities,game))return false;
 return (derivedPerceptionCapabilities[game as keyof typeof derivedPerceptionCapabilities] as readonly Perception[]).includes(kind);
}
export function derivedGroupFormats(kind:DerivedFormat,size:number):DerivedFormat[]{
 return size===3&&kind!=='noise'?[kind,kind==='outline'?'silhouette':'outline']:[kind];
}
