import {initialLearning,learningPool,balancedPick,groups,type Learning} from './learning.ts';
import {defaultFilters} from './model.ts';
import {publicTopicPath,topicDisplayTitle,mostSpecificCategories,isDefaultOffTopic} from './settings/topic-navigation.ts';
import type {Word} from './material-types.ts';
import type {TaskPreset} from './task-presets.ts';
import type {QueryConstraint as Q} from './query-constraints.ts';
const norm=(s:string)=>s.toLowerCase().replaceAll('ё','е').replaceAll('’',"'").trim();
const soundSet=new Set(Object.values(groups).flat());
export function compoundTasks(query:string,words:Word[],presets:TaskPreset[],accept:(p:TaskPreset)=>boolean):TaskPreset[]|null{
 const input=norm(query);
 const index=new Map<string,Set<string>>();
 for(const w of words)for(const leaf of mostSpecificCategories(w.categories||[])){
  const path=publicTopicPath(leaf);if(!path)continue;
  const parts=path.split('/');
  for(let i=1;i<=parts.length;i++){
   const parent=parts.slice(0,i).join('/');
   if(isDefaultOffTopic(leaf)&&!isDefaultOffTopic(parent))continue;
   const title=norm(topicDisplayTitle(parent));const set=index.get(title)||new Set<string>();set.add(leaf);index.set(title,set);
  }
 }
 const tokens=input.match(/[а-яa-z0-9]+(?:'[а-я]*)?|[(),]/gu)||[];
 if(!tokens.length)return null;
 let i=0,explicitMode:Learning['mode']|undefined,conditions=0;
 const topics=[...index].sort((a,b)=>b[0].length-a[0].length);
 const peek=()=>tokens[i];
 const or=()=>['или','либо','or'].includes(peek());
 const and=()=>['и','также','and',','].includes(peek());
 const not=()=>['без','не','кроме','not'].includes(peek());
 const sound=(s:string)=>s?.length===2&&s.endsWith('ь')?s[0]+"'":s;
 function atom():Q{
  if(not()){i++;return {kind:'not',child:atom()};}
  if(peek()==='('){i++;const q=expr();if(peek()!==')')throw Error();i++;return q;}
  while(['со','с','по','слова','словами'].includes(peek()))i++;
  const t=peek();
  if(!t)throw Error();
  if(/^автоматизац|^дифференциац|^чтени/.test(t)){
   explicitMode=t.startsWith('автомат')?'automation':t.startsWith('дифф')?'differentiation':'reading';i++;return atom();
  }
  if(t==='окружающий'&&tokens[i+1]==='мир'){explicitMode='lexical';i+=2;return atom();}
  for(const [title,paths] of topics){const parts=title.match(/[а-яa-z0-9]+/gu)||[];if(parts.length&&parts.every((p,j)=>tokens[i+j]===p)){i+=parts.length;conditions++;return {kind:'topic',paths:[...paths]};}}
  if(/^\d+$/.test(t)&&/^слог(?:а|ов)?$/.test(tokens[i+1]||'')){i+=2;conditions++;return {kind:'syllableCount',value:Number(t)};}
  if(/^букв(?:а|ой|у|ы)$/.test(t)){i++;const v=peek();if(!/^[а-я]$/.test(v||''))throw Error();i++;conditions++;return {kind:'letter',value:v};}
  if(/^звук(?:ом|а|и)?$/.test(t)||t==='на')i++;
  const v=sound(peek());if(!soundSet.has(v))throw Error();i++;conditions++;return {kind:'sound',value:v};
 }
 function conjunction():Q{
  const children=[atom()];
  while(i<tokens.length&&peek()!==')'&&!or()){if(and())i++;children.push(atom());}
  const topics=children.filter(c=>c.kind==='topic');
  const rest=children.filter(c=>c.kind!=='topic');
  if(topics.length>1)rest.push({kind:'coverage',children:topics});else rest.push(...topics);
  return rest.length===1?rest[0]:{kind:'and',children:rest};
 }
 function expr():Q{const children=[conjunction()];while(or()){i++;children.push(conjunction());}return children.length===1?children[0]:{kind:'or',children};}
 let q:Q;try{q=expr();if(i!==tokens.length)throw Error();}catch{return null;}
 if(conditions<2&&!explicitMode)return null;
 const has=(q:Q,k:Q['kind']):boolean=>q.kind===k||('children'in q&&q.children.some(c=>has(c,k)));
 const modes:Learning['mode'][]=explicitMode?[explicitMode]:[...(has(q,'sound')?['automation' as const]:[]),'reading',...(has(q,'topic')?['lexical' as const]:[])];
 const titles:Partial<Record<Learning['mode'],string>>={automation:'Автоматизация',differentiation:'Дифференциация',reading:'Чтение',lexical:'Окружающий мир'};
 const result:TaskPreset[]=[];
 for(const mode of modes){
  if(mode==='differentiation'||mode==='automation'&&!has(q,'sound')||mode!=='reading'&&has(q,'letter'))continue;
  const base=presets.find(p=>p.learning.mode===mode&&accept(p)&&!p.sorting?.length)||presets.find(p=>p.learning.mode===mode&&accept(p));
  if(!base||base.game==='sorting')continue;
  // Query constraint is authoritative; avoid inherited unrelated topic and sound defaults.
  const l:Learning={...initialLearning,mode:mode==='automation'?'any':mode,contentKinds:['words'],queryConstraint:q,exclusionsEdited:true};
  const presentation=mode==='reading'?'words':'pictures';
  const pool=learningPool(words,defaultFilters,l).filter(w=>presentation==='words'||!!w.variants?.length);
  let count=Math.min(6,pool.length);
  for(;count>=3;count--){try{balancedPick(pool,count,l,()=>0.5);break;}catch{}}
  if(count<3)continue;
  const p:TaskPreset={id:'compound:'+mode+':'+input,title:titles[mode]+' · '+query,description:pool.length+' подходящих слов · '+count+' карточек',learning:l,filters:{...defaultFilters},presentation,count,game:base.game};
  if(accept(p))result.push(p);
 }
 return result;
}
