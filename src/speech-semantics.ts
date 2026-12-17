import type {Word} from './material-types.ts';

export type SpeechEdge={id:string;type:string;subject_id:string;object_id:string;action_ids?:string[];characteristicness?:string;inherit_to_subtypes?:boolean;inherit_exclude_ids?:string[]};
export type SpeechGraph={schema:'semantic_game_graph_v1';relations:SpeechEdge[]};
export type RoleSelector={relations:string[];inherit?:boolean;category_ids?:string[];exclude_ids?:string[]};
export type RoleConstraint={from_role:string;to_role:string;relation:string;action_scoped?:boolean;inherit_target?:boolean};
type IndexedRole={role:string;allowed_entry_ids?:string[];selector?:RoleSelector};
export const roleRelationTypes:Readonly<Record<string,readonly string[]>>={"agent":["typically_does","typical_voice"],"instrument":["used_for"],"patient":["typical_patient_of"],"manner":["typical_manner_of"],"time":["typical_time_of"],"location":["typical_location_of"],"recipient":["typical_recipient_of"],"companion":["typical_companion_of"],"destination":["typical_destination_of"],"source":["typical_source_of"],"material":["typical_material_of"],"food":["typical_food_of"],"result":["typical_result_of"],"experiencer":["typical_experiencer_of"]};
const ordinary=(e:SpeechEdge)=>e.characteristicness===undefined||e.characteristicness==='characteristic';
/** No taxonomy-wide inference by default. Inheritance requires explicit
 * permission on the semantic edge and the selector. Theme membership is
 * never a substitute for genus membership. */
export function createSpeechSemantics(words:readonly Word[],graph?:SpeechGraph){
 if(graph&&(graph.schema!=='semantic_game_graph_v1'||!Array.isArray(graph.relations)))throw Error('Некорректный семантический граф');
 const usable=new Set(words.filter(w=>['noun','adverb'].includes(w.partOfSpeech||'')&&(w.weight>0||w.speechName?.usage==='child_speech_participant')&&!w.aliasOf&&!w.dataDisputed).map(w=>w.id));
 const wordPos=new Map(words.map(w=>[w.id,w.partOfSpeech]));
 const wordIndex=new Map(words.map(w=>[w.id,w]));
 const nameSources=new Map<string,Set<string>>();
 const genericChildren=words.filter(w=>usable.has(w.id)&&!w.speechName&&w.partOfSpeech==='noun'&&['ребёнок','ребенок','мальчик','девочка','малыш'].includes(w.label.toLocaleLowerCase('ru')));
 for(const w of words.filter(w=>usable.has(w.id)&&w.speechName?.usage==='child_speech_participant')){const ids=genericChildren.filter(g=>['ребёнок','ребенок'].includes(g.label.toLocaleLowerCase('ru'))||(['мальчик','малыш'].includes(g.label)&&w.speechName!.gender==='masc')||g.label==='девочка'&&w.speechName!.gender==='femn').map(g=>g.id);nameSources.set(w.id,new Set(ids));}
 const namesAllowed=(role:string)=>['agent','patient','recipient','companion','experiencer'].includes(role);
 function withNames(ids:string[],role:IndexedRole){if(!namesAllowed(role.role))return ids;const source=new Set(ids),out=new Set(ids),blocked=new Set(role.selector?.exclude_ids||[]);for(const [name,parents] of nameSources)if(!blocked.has(name)&&[...parents].some(id=>source.has(id)))out.add(name);return [...out];}
 const eligible=(id:string,role:string)=>usable.has(id)&&wordPos.get(id)===(['manner','time'].includes(role)?'adverb':'noun');
 const children=new Map<string,Set<string>>(),parents=new Map<string,Set<string>>();
 const incoming=new Map<string,SpeechEdge[]>(),outgoing=new Map<string,SpeechEdge[]>();
 for(const e of graph?.relations||[]){
  const ik=e.type+'|'+e.object_id,ok=e.type+'|'+e.subject_id;
  incoming.set(ik,[...(incoming.get(ik)||[]),e]);outgoing.set(ok,[...(outgoing.get(ok)||[]),e]);
  if(e.type==='is_a'){
   const a=children.get(e.object_id)||new Set<string>();a.add(e.subject_id);children.set(e.object_id,a);
   const p=parents.get(e.subject_id)||new Set<string>();p.add(e.object_id);parents.set(e.subject_id,p);
  }
 }
 const descendants=new Map<string,Set<string>>(),ancestors=new Map<string,Set<string>>();
 function closure(id:string,adj:Map<string,Set<string>>,cache:Map<string,Set<string>>){
  const cached=cache.get(id);if(cached)return cached;
  const seen=new Set<string>([id]),queue=[id];
  for(let i=0;i<queue.length;i++)for(const child of adj.get(queue[i])||[])if(!seen.has(child)){seen.add(child);queue.push(child);}
  cache.set(id,seen);return seen;
 }
 const down=(id:string)=>closure(id,children,descendants);
 const up=(id:string)=>closure(id,parents,ancestors);
 const inheritedAllowed=(e:SpeechEdge,id:string)=>!(e.inherit_exclude_ids||[]).some(block=>up(id).has(block));
 function resolve(verbId:string,role:IndexedRole):string[]{
  const selector=role.selector;
  if(!selector)return withNames((role.allowed_entry_ids||[]).filter(id=>eligible(id,role.role)),role);
  if(!graph)return [];
  const allowed=roleRelationTypes[role.role]||[];
  const result=new Set<string>(),excluded=new Set(selector.exclude_ids||[]);
  for(const type of selector.relations){
   if(!allowed.includes(type))continue;
   for(const e of incoming.get(type+'|'+verbId)||[]){
    if(!ordinary(e))continue;
    const ids=selector.inherit&&e.inherit_to_subtypes?down(e.subject_id):[e.subject_id];
    for(const id of ids)if(eligible(id,role.role)&&!excluded.has(id)&&inheritedAllowed(e,id)&&(!selector.category_ids?.length||selector.category_ids.some(cat=>up(id).has(cat))))result.add(id);
   }
  }
  return withNames([...result],role);
 }
 function constraintEdges(verbId:string,c:RoleConstraint,from:string,to:string){
  return (outgoing.get(c.relation+'|'+from)||[]).filter(e=>ordinary(e)&&(!c.action_scoped||e.action_ids?.includes(verbId))&&(e.object_id===to||c.inherit_target&&e.inherit_to_subtypes&&up(to).has(e.object_id)&&inheritedAllowed(e,to)));
 }
 function compatible(verbId:string,constraints:readonly RoleConstraint[],selected:ReadonlyMap<string,string>){
  for(const c of constraints){
   const from=selected.get(c.from_role),to=selected.get(c.to_role);
   if(!from||!to)continue;
   if(!graph||!constraintEdges(verbId,c,from,to).length)return false;
  }
  return true;
 }
 function explain(verbId:string,roles:readonly IndexedRole[],constraints:readonly RoleConstraint[],selected:ReadonlyMap<string,string>){
  const result=new Set<string>();
  for(const role of roles){const id=selected.get(role.role);if(!id||!role.selector)continue;
   for(const type of role.selector.relations)for(const e of incoming.get(type+'|'+verbId)||[]){
    if(ordinary(e)&&[id,...(namesAllowed(role.role)?nameSources.get(id)||[]:[])].some(source=>inheritedAllowed(e,source)&&(e.subject_id===source||role.selector!.inherit&&e.inherit_to_subtypes&&up(source).has(e.subject_id))))result.add(e.id);
   }
  }
  for(const c of constraints){const from=selected.get(c.from_role),to=selected.get(c.to_role);if(from&&to)for(const e of constraintEdges(verbId,c,from,to))result.add(e.id);}
  return [...result];
 }
 return {resolve,compatible,explain};
}
