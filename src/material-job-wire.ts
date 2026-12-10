import type {Word} from './material-types.ts';
import type {ConveyorCard} from './conveyor.ts';
import type {MaterialResult} from './material-jobs.ts';
type PackedWord={word:Word}|{id:string;patch:Record<string,unknown>;removed:string[]};
type PackedCard=Omit<ConveyorCard,'word'|'selectionWord'>&{word?:PackedWord;selectionWord?:PackedWord};
export type PackedMaterial=
 |{kind:'learning';automatic:PackedWord[];manual:PackedWord[];universe:PackedWord[]}
 |{kind:'sorting';automatic:PackedWord[][];manual:PackedWord[][]}
 |{kind:'maze';yes:PackedCard[];no:PackedCard[]};
/** Transfer only the changes to an existing lexical record. Generated words
 * and exercises with new IDs remain complete records. No linguistic fields are discarded. */
export function packMaterial(result:MaterialResult,words:Word[]):PackedMaterial{
 const byId=new Map(words.map(w=>[w.id,w]));
 const pack=(word:Word):PackedWord=>{
  const base=byId.get(word.id);if(!base)return {word};
  const current=word as unknown as Record<string,unknown>,original=base as unknown as Record<string,unknown>,patch:Record<string,unknown>={};
  for(const key of Object.keys(current))if(!Object.hasOwn(original,key)||current[key]!==original[key])patch[key]=current[key];
  return {id:word.id,patch,removed:Object.keys(original).filter(key=>!Object.hasOwn(current,key))};
 };
 const card=({word,selectionWord,...rest}:ConveyorCard):PackedCard=>({...rest,...(word?{word:pack(word)}:{}),...(selectionWord?{selectionWord:pack(selectionWord)}:{})});
 if(result.kind==='sorting')return {kind:'sorting',automatic:result.automatic.map(p=>p.map(pack)),manual:result.manual.map(p=>p.map(pack))};
 if(result.kind==='maze')return {kind:'maze',yes:result.yes.map(card),no:result.no.map(card)};
 return {kind:'learning',automatic:result.automatic.map(pack),manual:result.manual.map(pack),universe:result.universe.map(pack)};
}
export function unpackMaterial(result:PackedMaterial,words:Word[]):MaterialResult{
 const byId=new Map(words.map(w=>[w.id,w]));
 const unpack=(entry:PackedWord):Word=>{
  if('word' in entry)return entry.word;
  const base=byId.get(entry.id);if(!base)throw Error('Unknown worker result ID '+entry.id);
  const value={...base,...entry.patch} as Word,record=value as unknown as Record<string,unknown>;
  for(const key of entry.removed)delete record[key];
  return value;
 };
 const card=({word,selectionWord,...rest}:PackedCard):ConveyorCard=>({...rest,...(word?{word:unpack(word)}:{}),...(selectionWord?{selectionWord:unpack(selectionWord)}:{})});
 if(result.kind==='sorting')return {kind:'sorting',automatic:result.automatic.map(p=>p.map(unpack)),manual:result.manual.map(p=>p.map(unpack))};
 if(result.kind==='maze')return {kind:'maze',yes:result.yes.map(card),no:result.no.map(card)};
 return {kind:'learning',automatic:result.automatic.map(unpack),manual:result.manual.map(unpack),universe:result.universe.map(unpack)};
}
