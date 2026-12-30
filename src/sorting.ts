import {withinMaterialLevel} from './material-eligibility.ts';
import {pickWords,materialSelectionExcess} from './material-selection.ts';
import {basicReadingKind,type Word,type Filters} from './material-types.ts';
import {defaultFilters} from './model.ts';
import {initialLearning,learningPool,singleTarget,type Learning} from './learning.ts';
import {hasMaterial} from './material-policy.ts';
export type SortGroup={name:string;count:number;learning:Learning;filters:Filters;edited:string[]};
export const newGroup=(index:number):SortGroup=>({name:'Группа '+(index+1),count:4,learning:structuredClone(initialLearning),filters:structuredClone(defaultFilters),edited:[]});
export function updateGroup(groups:SortGroup[],index:number,section:'learning'|'filters',part:Record<string,unknown>):SortGroup[]{
 return groups.map((g,i)=>{
  const data={...g[section]} as Record<string,unknown>,edited=[...g.edited];
  for(const [key,value] of Object.entries(part)){
   const path=section+'.'+key;
   if(i===index||!edited.includes(path)){data[key]=structuredClone(value);if(i===index&&!edited.includes(path))edited.push(path);}
  }
  return {...g,[section]:data,edited};
 });
}
export type SortItem={word:Word;accepted:number[]};
export function sortingPools(words:Word[],groups:SortGroup[],exclusions:{learning:Learning;filters:Filters}[],pictures:boolean,automatic=true){
 const banned=new Set(exclusions.flatMap(e=>learningPool(words,e.filters,e.learning,false).map(w=>w.id)));
 const pools=groups.map(g=>learningPool(words,g.filters,{...g.learning,exclusions:[...(g.learning.exclusions||[]),...exclusions]},automatic).filter(w=>!banned.has(w.id)&&!banned.has(w.exercise?.sourceId||'')&&hasMaterial(w,pictures&&g.learning.mode!=='exercise')));
 const soundGroup=(i:number)=>['automation','differentiation'].includes(groups[i].learning.mode)&&groups[i].learning.sounds.length>0;
 const targets=[...new Set(groups.flatMap((g,i)=>soundGroup(i)?g.learning.sounds:[]))];
 if(targets.length>1)return pools.map((pool,i)=>!soundGroup(i)?pool:pool.filter(word=>{
  const only=singleTarget(word,targets);
  return !!only&&groups[i].learning.sounds.includes(only);
 }));
 return pools;
}
export function makeSorting(pools:Word[][],counts:number[],rng=Math.random):SortItem[]{
 pools=pools.map(p=>p.filter(withinMaterialLevel));
 if(pools.some((p,i)=>p.length<counts[i]))throw Error('Недостаточно материала в одной из групп. Измените правила или количество элементов.');
 for(let i=0;i<pools.length;i++)for(let j=0;j<i;j++)if(pools[i].length===pools[j].length&&pools[i].every(w=>pools[j].some(v=>v.id===w.id)))throw Error('Группы '+(j+1)+' и '+(i+1)+' имеют одинаковый состав. Уточните их характеристики.');
 const shuffled=pools.map((p,i)=>{const randomized=p.map(w=>({w,key:rng()})).sort((a,b)=>a.key-b.key).map(x=>x.w);if(!p.some(w=>w.selectionProfile))return randomized;const preferred=pickWords(p,Math.min(p.length,Math.max(1,counts[i])),rng),used=new Set(preferred.map(w=>w.id));const level=p.find(w=>w.selectionProfile)?.selectionProfile?.level??5;const rank=(w:Word)=>{const b=w.selectionProfile?.band??5;return b<=level?level-b:5+b-level;};return [...preferred,...randomized.filter(w=>!used.has(w.id)).sort((a,b)=>rank(a)-rank(b))];});
 // Each group gets approximately half words and half syllables when both
 // are enabled and available. Strict matching keeps all meaning IDs unique.
 const slots=counts.flatMap((n,g)=>{
  const kinds=['letters','syllables','words'];const available=kinds.map(kind=>pools[g].filter(w=>(basicReadingKind(w)||'words')===kind).length);const selected:string[]=[];
  while(selected.length<n){let added=false;for(let i=0;i<kinds.length&&selected.length<n;i++)if(available[i]>0){selected.push(kinds[i]);available[i]--;added=true;}if(!added)break;}
  return selected.map(kind=>({group:g,kind}));
 });
 function assign(strict:boolean,maxExcess:number):Map<number,Word>|null{
  const owners=new Map<string,number>(),assigned=new Map<number,Word>();
  function place(slot:number,seen:Set<string>):boolean{
   const {group,kind}=slots[slot];
   for(const w of shuffled[group]){
    if(materialSelectionExcess(w)>maxExcess)continue;
    if(strict&&kind&&(basicReadingKind(w)||'words')!==kind)continue;
    if(seen.has(w.id))continue;seen.add(w.id);
    const prior=owners.get(w.id);
    if(prior===undefined||place(prior,seen)){owners.set(w.id,slot);assigned.set(slot,w);return true;}
   }
   return false;
  }
  for(let i=0;i<slots.length;i++)if(!place(i,new Set()))return null;
  return assigned;
 }
 let assigned:Map<number,Word>|null=null;
 for(let excess=0;excess<=1&&!assigned;excess++)assigned=assign(true,excess)||assign(false,excess);
 if(!assigned)throw Error('Не хватает разных элементов на все группы: подборки пересекаются. Уменьшите количество или уточните правила.');
 return [...assigned.values()].map(word=>({word,accepted:pools.flatMap((p,i)=>p.some(w=>w.id===word.id)?[i]:[])})).map(item=>({item,key:rng()})).sort((a,b)=>a.key-b.key).map(x=>x.item);
}

export {starsForScore} from './result-score.ts';
export function changeCount(groups:SortGroup[],index:number,count:number){return groups.map((g,i)=>i===index?{...g,count,edited:[...new Set([...g.edited,'count'])]}:g.edited.includes('count')?g:{...g,count});}
export function groupTitle(g:SortGroup){
 if(g.edited.includes('name'))return g.name;
 const l=g.learning;
 if(l.mode==='exercise')return l.exercise?.target||'Выберите группу ответов';
 if(l.mode==='math')return (l.math?.kind==='composition'?'Состав числа ':'Ответ: ')+(l.math?.target??10);
 if(l.mode==='lexical')return (l.categoryPaths||[]).map(p=>p.split('/').at(-1)).join(', ')||'Выберите тему';
 if(l.sounds.length){const position=l.rules[l.sounds[0]]?.positions||[];const names:Record<string,string>={'начало':'в начале слова','середина':'в середине слова','конец':'в конце слова'};return 'Звук '+l.sounds.map(s=>s.toUpperCase()).join(', ')+(position.length===1?' '+(names[position[0]]||position[0]):'');}
 return l.mode==='reading'?'Чтение':l.mode==='structure'?'Слоговая структура':g.name;
}


/** A generated group schema comes from the same response Display as its material.
 * Do not interpret text labels as a schema or override a teacher's title.
 * Position groups keep their established verbal labels (Начало/Середина/Конец).
 */
export function groupSchemaDisplay(group:SortGroup,material:readonly Word[]){
 const task=group.learning.exercise;
 if(group.learning.mode!=='exercise'||!task?.target)return undefined;
 // Legacy presets pinned their generated answer label as an edited name.
 // It is not a custom heading; retain genuine manual titles, including new
 // explicit edits whose text happens to equal the generated answer.
 if(group.edited.includes('name.manual')||group.edited.includes('name')&&group.name!==task.target)return undefined;
 for(const word of material){
  const exercise=word.exercise;
  if(exercise?.task!==task.task||exercise.group!==task.target)continue;
  const response=exercise.response;
  if(response.kind==='syllables'||response.kind==='sounds'&&response.level!=='positions')return response;
 }
 return undefined;
}
