import type {Word} from './material-types.ts';
import {matchesSound,containsExcludedSound} from './sound-selection.ts';
import type {Learning} from './learning.ts';
import {matchesTopicSelection} from './settings/topic-navigation.ts';
export type QueryConstraint={kind:'and'|'or';children:QueryConstraint[]}|{kind:'not';child:QueryConstraint}|{kind:'topic';paths:string[]}|{kind:'sound'|'letter';value:string}|{kind:'soundPosition';sound:string;position:string}|{kind:'soundCluster';sound:string;value:boolean}|{kind:'structureType';value:number}|{kind:'syllableCount';value:number}|{kind:'coverage';children:QueryConstraint[]};
export function queryMatches(w:Word,q:QueryConstraint,l:Learning):boolean{
  switch(q.kind){
    case 'and':return q.children.every(c=>queryMatches(w,c,l));
    case 'or':case 'coverage':return q.children.some(c=>queryMatches(w,c,l));
    case 'not':return q.child.kind==='sound'?!!w.phonemes&&!containsExcludedSound(w,q.child.value):!queryMatches(w,q.child,l);
    case 'topic':return matchesTopicSelection(w.categories,q.paths,true);
    case 'sound':return matchesSound(w,q.value,l);
    case 'letter':return w.label.toLowerCase().includes(q.value);
    case 'soundPosition':return (w.sounds?.[q.sound]||[]).some(o=>o.position===q.position);
    case 'soundCluster':return (w.sounds?.[q.sound]||[]).some(o=>Boolean(o.cluster||o.before||o.after)===q.value);
    case 'structureType':return w.type===q.value;
    case 'syllableCount':return w.syllableCount===q.value;
  }
}
export function queryBalancedPick(pool:Word[],count:number,q:QueryConstraint,l:Learning,rng:()=>number):Word[]{
  const eligible=pool.filter(w=>queryMatches(w,q,l));
  const coverage=q.kind==='coverage'?[q]:q.kind==='and'?q.children.filter(c=>c.kind==='coverage'):[];
  const groups=coverage.reduce<QueryConstraint[][]>((a,c)=>a.flatMap(g=>c.children.map(x=>[...g,x])),[[]]);
  const slots=Array.from({length:count},(_,i)=>groups[i%groups.length]);
  if(count<groups.length)throw Error('Недостаточно карточек для всех групп');
  const owners=new Map<string,number>(),assigned=new Map<number,Word>();
  const shuffled=eligible.map(w=>({w,r:rng()})).sort((a,b)=>a.r-b.r).map(x=>x.w);
  function allocate(i:number,seen:Set<string>):boolean{
    for(const w of shuffled){
      const id=w.formOf??w.id;
      if(seen.has(id)||!slots[i].every(c=>queryMatches(w,c,l)))continue;
      seen.add(id);const old=owners.get(id);
      if(old===undefined||allocate(old,seen)){owners.set(id,i);assigned.set(i,w);return true;}
    }
    return false;
  }
  for(let i=0;i<count;i++)if(!allocate(i,new Set()))throw Error('Недостаточно материала для всех условий');
  return Array.from({length:count},(_,i)=>assigned.get(i)!);
}
