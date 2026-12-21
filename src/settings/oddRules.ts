import type {Word} from '../material-types.ts';

// No answer is inferred from missing data. Each eligible word has exactly one value per rule.
type Item=Pick<Word,'label'|'phonemes'|'syllableCount'>;
const vowel=(s:string)=>'аэоуыи'.includes(s.replace(/[’']/g,''));
export const oddRules:Record<string,{title:string;value:(w:Item)=>string|undefined}>={
 'first-sound':{title:'Первый звук',value:w=>w.phonemes?.[0]},
 'last-sound':{title:'Последний звук',value:w=>w.phonemes?.at(-1)},
 'vowel-consonant':{title:'Тип первого звука',value:w=>!w.phonemes?.length||/^[еёюя]/i.test(w.label)?undefined:vowel(w.phonemes[0])?'гласный':'согласный'},
 'sound-count':{title:'Количество звуков',value:w=>String(w.phonemes?.length||'')},
 'syllable-count':{title:'Количество слогов',value:w=>String((w.syllableCount??w.phonemes?.filter(vowel).length)||'')}
};
export function oddOptions(words:Item[],minimum:number){
 return Object.entries(oddRules).flatMap(([task,{title,value}])=>{
  const counts=new Map<string,number>();
  for(const w of words){
   const key=value(w);
   if(key)counts.set(key,(counts.get(key)||0)+1);
  }
  if(counts.size<2)return [];
  return [...counts].filter(([,n])=>n>=minimum).map(([v])=>({
   id:'@'+task+':'+v,label:title+' — '+(task.endsWith('-sound')?'['+v.toUpperCase()+']':v),
   side:(w:Item)=>{const actual=value(w);return !actual?0:actual===v?1:-1}
  }));
 });
}
