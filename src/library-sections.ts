import type {Word} from './material-types.ts';
export const PHONETICS=1,MORPHOLOGY=2,SEMANTICS=4,TRANSLATIONS=8,CORE=0,FULL=15;
export const sections=[['phonetics',PHONETICS],['morphology',MORPHOLOGY],['semantics',SEMANTICS],['translations',TRANSLATIONS]] as const;
export type LibraryIndex={schema:1;revision:string;words:Word[]};
export type LibraryPart={schema:1;revision:string;section:typeof sections[number][0];rows:(Partial<Word>&{id:string})[]};
export function mergeLibraryParts(index:LibraryIndex,parts:LibraryPart[]):Word[]{
 if(index.schema!==1||!Array.isArray(index.words))throw Error('Invalid runtime index');
 if(!parts.length)return index.words;
 const result=index.words.map(w=>({...w})),byId=new Map(result.map(w=>[w.id,w]));
 for(const p of parts){if(p.schema!==1||p.revision!==index.revision||!Array.isArray(p.rows))throw Error('Runtime sections have different revisions');const seen=new Set<string>();
  for(const row of p.rows){const target=byId.get(row.id);if(!target||seen.has(row.id))throw Error('Unknown or repeated runtime section ID');seen.add(row.id);Object.assign(target,row);}
 }
 return result;
}
