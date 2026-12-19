import type {Word} from './material-types.ts';
const generalizedTargetTypes=new Set(['eats','feeds_on','part_of','belongs_to','dwells_in','made_of','made_from','used_for','needs_tool','typically_has_property','typically_does','purpose_of']);
export const blockingTypes=(types:readonly string[])=>new Set([...types,...(types.includes('typically_has_property')?['possibly_has_property']:[]),...(types.includes('typically_does')?['possibly_does','typical_voice']:[])]);
const categoryContains=(parent:string,path:string)=>path===parent||path.startsWith(parent+'/');
export type PairScope={word:Word;target:string;all:Set<string>;variantId?:string};
/** Only block a cross-match; never use inherited or blocking-only facts as positive answers. */
export function pairAccepts(scope:PairScope,targetId:string,types:readonly string[],byId:ReadonlyMap<string,Word>):boolean{
 if(scope.target===targetId||scope.all.has(targetId))return true;
 const target=byId.get(targetId),ancestors=new Set(target?.genusAncestors?.map(a=>a.id)||[]);
 const inherited=types.some(t=>generalizedTargetTypes.has(t));
 if(inherited&&[...scope.all].some(id=>ancestors.has(id)))return true;
 const accepted=blockingTypes(types);
 for(const rule of scope.word.pairExclusions||[]){
  if(!accepted.has(rule.type))continue;
  if(rule.targetIds.includes(targetId)||inherited&&rule.targetIds.some(id=>ancestors.has(id)))return true;
  if(target?.categories?.some(p=>rule.targetCategories.some(c=>categoryContains(c,p))))return true;
 }
 return false;
}
export function pairsConflict(a:PairScope,b:PairScope,types:readonly string[],byId:ReadonlyMap<string,Word>):boolean{
 return a.target===b.target||pairAccepts(a,b.target,types,byId)||pairAccepts(b,a.target,types,byId);
}
