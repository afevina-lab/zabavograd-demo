import {registeredConditionLabels as conditionLabels} from './settings/condition-registry.ts';
import {buildTaskCatalog,catalogTopicIndex} from './settings/task-catalog.ts';
import {initialLearning,learningPool,balancedPick,groups,confirmSoundSelection,type Learning} from './learning.ts';
import {defaultFilters} from './model.ts';
import {publicTopicPath,topicDisplayTitle,mostSpecificCategories,isDefaultOffTopic} from './settings/topic-navigation.ts';
import type {Word} from './material-types.ts';
import type {TaskPreset} from './task-presets.ts';
import type {QueryConstraint as Q} from './query-constraints.ts';
import {sortingPools,makeSorting} from './sorting.ts';
import type {Mechanic} from './exercise-types.ts';
const norm=(s:string)=>s.toLowerCase().replaceAll('ё','е').replaceAll('’',"'").trim();
const soundSet=new Set(Object.values(groups).flat());
function mathTasks(input:string,words:Word[],presets:TaskPreset[],accept:(p:TaskPreset)=>boolean,game:Mechanic):TaskPreset[]|null{
 const operations={add:/сложени[ея]/u.test(input),subtract:/вычитани[ея]/u.test(input),multiply:/умножени[ея]/u.test(input),divide:/делени[ея]/u.test(input)};
 const arithmetic=Object.values(operations).some(Boolean);
 const numeric=presets.filter(p=>p.learning.mode==='exercise'&&['composition','neighbors','comparison','parity','number-quantity'].includes(p.learning.exercise?.task||'')&&accept(p));
 const base=numeric.filter(p=>input.startsWith(norm(p.title))).sort((a,b)=>b.title.length-a.title.length)[0];
 if(!arithmetic&&!base)return null;
 const range=input.match(/(?:от|с)\s*(\d+)\s*до\s*(\d+)/u);
 const upper=input.match(/(?:до|в пределах)\s*(\d+)/u);
 const answer=input.match(/(?:ответ|результат)\s*(?:равен\s*)?(\d+)/u);
 const zero=/без нул[яей]/u.test(input);
 const tenTransition=/без перехода через десяток/u.test(input)?'without':/(?:с\s+)?переход(?:ом)? через десяток/u.test(input)?'only':'any';
 const target=Number(answer?.[1]||range?.[2]||upper?.[1]||0);
 const from=range?Number(range[1]):undefined;
 if(!target||target>998001||from!==undefined&&from>target)return null;
 if(arithmetic){
  if(game==='sorting')return null;
  const remainder=input.replace(/сложени[ея]|вычитани[ея]|умножени[ея]|делени[ея]|(?:от|с)\s*\d+\s*до\s*\d+|(?:до|в пределах)\s*\d+|(?:ответ|результат)\s*(?:равен\s*)?\d+|без нул[яей]|(?:с\s+)?переход(?:ом)? через десяток|без перехода через десяток|\bи\b/gu,' ').replace(/(?:^|\s)и(?=\s|$)/gu,' ').trim();
  if(remainder)return [];
  const template=presets.find(p=>p.learning.mode==='math'&&accept(p));
  if(!template)return [];
  const learning:Learning={...template.learning,math:{kind:'examples',...operations,target,from,includeZero:!zero,answerOnly:!!answer,tenTransition}};
  const pool=learningPool(words,defaultFilters,learning);
  const count=Math.min(6,pool.length);
  if(count<3)return [];
  const p:TaskPreset={...template,editor:undefined,id:'compound:math:'+input,title:upperFirst(input),description:pool.length+' подходящих примеров',learning,count};
  return accept(p)?[p]:[];
 }
 if(!base||!base.learning.exercise||answer||zero||target>1000)return [];
 const rest=input.slice(norm(base.title).length).replace(/(?:от|с)\s*\d+\s*до\s*\d+|(?:до|в пределах)\s*\d+/u,'').trim();
 if(rest)return [];
 const learning:Learning={...base.learning,exercise:{...base.learning.exercise,from,limit:target,limitManual:true}};
 const pool=learningPool(words,base.filters||defaultFilters,learning);
 if(pool.length<3)return [];
 const p:TaskPreset={...base,id:'compound:numeric:'+input,title:upperFirst(input),learning,count:Math.min(base.count,pool.length)};
 return accept(p)?[p]:[];
}
const upperFirst=(s:string)=>s.charAt(0).toUpperCase()+s.slice(1);
export function compoundTasks(query:string,words:Word[],presets:TaskPreset[],accept:(p:TaskPreset)=>boolean,game:Mechanic='memory'):TaskPreset[]|null{
 const input=norm(query);
 const math=mathTasks(input,words,presets,accept,game);if(math!==null)return math;
 const index=catalogTopicIndex(buildTaskCatalog(presets,words,game));
 const tokens=input.match(/[а-яa-z0-9]+(?:'[а-я]*)?|[(),]/gu)||[];
 if(!tokens.length)return null;
 let exerciseBase:TaskPreset|undefined;
 let i=0,explicitMode:Learning['mode']|undefined,conditions=0,explicitSound=false,explicitLetter=false;
 const topics=[...index].sort((a,b)=>b[0].length-a[0].length);
 let lastSound:string|undefined;
 const peek=()=>tokens[i];
 const or=()=>['или','либо','or'].includes(peek());
 const and=()=>['и','также','and',','].includes(peek());
 const not=()=>['без','не','кроме','not'].includes(peek());
 const sound=(s:string)=>s?.length===2&&s.endsWith('ь')?s[0]+"'":s;
 function atom():Q{
  if(lastSound){
 const phrase=tokens.slice(i,i+2).join(' ');
 const positionLabels:Record<string,string>={'в начале':'начало','в середине':'середина','в конце':'конец'};
 if(positionLabels[phrase]){
  const label=positionLabels[phrase];
  const positions=[...new Set(words.flatMap(w=>(w.sounds?.[lastSound!]||[]).map(o=>o.position)))];
  const position=positions.find(p=>norm(p).startsWith(label.slice(0,4)));
  if(!position)throw Error();
  i+=2;conditions++;return {kind:'soundPosition',sound:lastSound,position};
 }
 if(['без стечения','со стечением','с стечением'].includes(phrase)){
  i+=2;conditions++;return {kind:'soundCluster',sound:lastSound,value:phrase!=='без стечения'};
 }
}
  if(not()){i++;return {kind:'not',child:atom()};}
  if(peek()==='('){i++;const q=expr();if(peek()!==')')throw Error();i++;return q;}
  while(['со','с','по','слова','словами'].includes(peek()))i++;
  const t=peek();
  if(/^звук(?:ом|а|и)?$/.test(t||'')){explicitSound=true;i++;const v=sound(peek());if(!soundSet.has(v))throw Error();i++;conditions++;lastSound=v;return {kind:'sound',value:v};}
for(const p of presets.filter(p=>p.learning.mode==='exercise'&&accept(p)).sort((a,b)=>b.title.length-a.title.length)){
 const parts=norm(p.title).match(/[а-яa-z0-9]+/gu)||[];
 if(parts.length&&parts.every((v,j)=>tokens[i+j]===v)&&i+parts.length<tokens.length){
  exerciseBase=p;i+=parts.length;return atom();
 }
}
if(/^\d+$/.test(t||'')&&tokens[i+1]==='тип'){i+=2;conditions++;return {kind:'structureType',value:Number(t)};}
if(t==='тип'&&/^\d+$/.test(tokens[i+1]||'')){i+=2;conditions++;return {kind:'structureType',value:Number(tokens[i-1])};}

  if(!t)throw Error();
  if(/^автоматизац|^дифференциац|^чтени/.test(t)){
   explicitMode=t.startsWith('автомат')?'automation':t.startsWith('дифф')?'differentiation':'reading';i++;return atom();
  }
  if(t==='окружающий'&&tokens[i+1]==='мир'){explicitMode='lexical';i+=2;return atom();}
  for(const [title,paths] of topics){const parts=title.match(/[а-яa-z0-9]+/gu)||[];if(parts.length&&parts.every((p,j)=>tokens[i+j]===p)){i+=parts.length;conditions++;return {kind:'topic',paths:[...paths]};}}
  if(/^\d+$/.test(t)&&/^слог(?:а|ов)?$/.test(tokens[i+1]||'')){i+=2;conditions++;return {kind:'syllableCount',value:Number(t)};}
  if(/^букв(?:а|ой|у|ы)$/.test(t)){explicitLetter=true;i++;const v=peek();if(!/^[а-я]$/.test(v||''))throw Error();i++;conditions++;return {kind:'letter',value:v};}
  if(/^звук(?:ом|а|и)?$/.test(t)){explicitSound=true;i++;}else if(t==='на')i++;
  const v=sound(peek());if(!soundSet.has(v))throw Error();i++;conditions++;lastSound=v;return {kind:'sound',value:v};
 }
 function conjunction():Q{
  const children=[atom()];
  while(i<tokens.length&&peek()!==')'&&!or()){if(and())i++;children.push(atom());}
  const topics=children.filter(c=>c.kind==='topic');
  const rest:Q[]=children.filter(c=>c.kind!=='topic');
  if(topics.length>1)rest.push({kind:'coverage',children:topics});else rest.push(...topics);
  return rest.length===1?rest[0]:{kind:'and',children:rest};
 }
 function expr():Q{const children=[conjunction()];while(or()){i++;children.push(conjunction());}return children.length===1?children[0]:{kind:'or',children};}
 let q:Q;try{q=expr();if(i!==tokens.length)throw Error();}catch{return null;}
 const top=q.kind==='and'?q.children:[q];
 const positiveSounds=top.filter((c):c is Extract<Q,{kind:'sound'|'letter'}>=>c.kind==='sound');
 const targets=[...new Set(positiveSounds.map(c=>c.value))];
 const coverage=top.find(c=>c.kind==='coverage');
 const topicGroups=coverage?.kind==='coverage'?coverage.children:top.filter(c=>c.kind==='topic');
 const common=top.filter(c=>c!==coverage&&c.kind!=='topic'&&c.kind!=='sound');
 const all=(children:Q[]):Q=>children.length===1?children[0]:{kind:'and',children};
 if(targets.length>1)q=all([...top.filter(c=>c.kind!=='sound'),{kind:'coverage',children:positiveSounds}]);
 const topicName=(c:Q)=>c.kind==='topic'?[...index].find(([,paths])=>paths.size===c.paths.length&&c.paths.every(p=>paths.has(p)))?.[0]||'Тема':'';
 const upper=(s:string)=>s.charAt(0).toUpperCase()+s.slice(1);
 const speechLearning=(sounds:string[],constraint:Q):Learning=>({...confirmSoundSelection({...initialLearning,mode:sounds.length>1?'differentiation':'automation',contentKinds:['words'],sounds}),queryConstraint:constraint,excludedSounds:[],exclusionsEdited:true});
 const lexicalLearning=(constraint:Q):Learning=>({...initialLearning,mode:'any',queryConstraint:constraint});
 if(game==='sorting'){
  const groups=targets.length>1?positiveSounds:topicGroups;
  if(groups.length<2)return null;
  const sorting=groups.map(c=>{
   const isSound=c.kind==='sound';
   const constraint=all([c,...common.filter(x=>!isSound||!('sound' in x)||x.sound===c.value),...(isSound?topicGroups.length?[{kind:'or',children:topicGroups} as Q]:[]:positiveSounds)]);
   return {name:isSound?c.value.toUpperCase():upper(topicName(c)),learning:isSound?speechLearning([c.value],constraint):targets.length?speechLearning(targets,constraint):lexicalLearning(constraint),count:3,filters:{...defaultFilters}};
  });
  const pools=sortingPools(words,sorting.map(g=>({...g,edited:[]})),[],true);
  try{makeSorting(pools,sorting.map(g=>g.count),()=>0.5);}catch{return [];}
  const p:TaskPreset={id:'compound:sorting:'+input,title:(targets.length>1?'Дифференциация':'Сортировка')+' · '+sorting.map(g=>g.name).join(' / '),description:'Группы: '+sorting.map(g=>g.name).join(' · ')+' · '+query,game,learning:targets.length?speechLearning(targets,q):lexicalLearning(q),sorting,presentation:'pictures',count:sorting.reduce((n,g)=>n+g.count,0),filters:{...defaultFilters}};
  return accept(p)?[p]:[];
 }
 if(exerciseBase){
 const base:TaskPreset=exerciseBase;
 const learning:Learning={...base.learning,queryConstraint:q};
 const pool=learningPool(words,base.filters||defaultFilters,learning);
 if(pool.length<3)return [];
 const p={...base,id:'compound:exercise:'+input,title:base.title+' · '+query,learning,count:Math.min(base.count,pool.length)};
 return accept(p)?[p]:[];
}
if(conditions<2&&!explicitMode&&!explicitSound&&!explicitLetter)return null;
 const modes:Learning['mode'][]=targets.length>1?['differentiation']:explicitMode?[explicitMode]:[...(targets.length?['automation' as const]:[]),'reading',...(topicGroups.length?['lexical' as const]:[])];
 const titles:Partial<Record<Learning['mode'],string>>={automation:'Автоматизация',differentiation:'Дифференциация',reading:'Чтение',lexical:'Окружающий мир'};
 const result:TaskPreset[]=[];
 for(const mode of modes){
  if(explicitSound&&mode==='reading'||explicitLetter&&(mode==='automation'||mode==='differentiation'))continue;
  if((mode==='automation'||mode==='differentiation')&&!targets.length)continue;
  const base=presets.find(p=>p.learning.mode===mode&&accept(p));
  if(!base)continue;
  const l:Learning=mode==='automation'||mode==='differentiation'?speechLearning(targets,q):{...initialLearning,mode:mode==='lexical'?'any':mode,contentKinds:['words'],queryConstraint:q,exclusionsEdited:true};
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
export function catalogSorting(query:string,words:Word[],presets:TaskPreset[],accept:(p:TaskPreset)=>boolean):TaskPreset[]{
 const input=norm(query);
 const range=input.match(/(?:до|в пределах)\s*(\d+)$/u);
 const limit=range?Number(range[1]):undefined;
 const body=range?input.slice(0,range.index).trim():input;
 const tokens=body.split(/\s+/u).filter(t=>t!=='и');
 const results:TaskPreset[]=[];
 for(const base of presets.filter(p=>p.sorting&&p.sorting.length>=2&&accept(p))){
  const groups=base.sorting!;
  const selected:typeof groups=[];
  let i=0;
  while(i<tokens.length){
   const g=groups.filter(g=>!selected.includes(g)).sort((a,b)=>b.name.length-a.name.length).find(g=>{
    const name=norm(g.name).split(/\s+/u);
    return name.every((t,j)=>tokens[i+j]===t);
   });
   if(!g)break;
   selected.push(g);i+=norm(g.name).split(/\s+/u).length;
  }
  if(i!==tokens.length||selected.length<2)continue;
  if(limit!==undefined&&(!Number.isInteger(limit)||limit<1||limit>1000||selected.some(g=>!g.learning.exercise||!['composition','neighbors','comparison','parity','number-quantity'].includes(g.learning.exercise.task))))continue;
  const sorting=selected.map(g=>({...g,count:3,learning:limit===undefined?g.learning:{...g.learning,exercise:{...g.learning.exercise!,limit,limitManual:true}}}));
  try{const pools=sortingPools(words,sorting.map(g=>({...g,filters:g.filters||defaultFilters,edited:[]})),[],base.presentation==='pictures');makeSorting(pools,sorting.map(g=>g.count),()=>0.5);}catch{continue;}
  const p:TaskPreset={...base,id:'catalog-sorting:'+base.id+':'+input,title:'Сортировка · '+sorting.map(g=>g.name).join(' / '),description:base.title+' · '+query,sorting,count:sorting.length*3};
  if(accept(p))results.push(p);
 }
 return results;
}
// Expand catalog labels at any token boundary, preserving every other condition.
export function catalogQueryCompletions(query:string,names:readonly string[],limit=48):string[]{
 const tokens=norm(query).split(/\s+/u).filter(Boolean);
 const labels=[...new Set(names.map(norm))].filter(name=>!name.includes('·')).map(name=>name.split(/\s+/u));
 const results=new Set<string>();
 const protectedToken=(t:string)=>t.length<2||/^[0-9]+$/.test(t)||['звук','звуки','звука','звуком','буква','буквы','буквой','букву','без','не','или','либо','и','на','до','тип','слога','слогов','слог','в','со','с','по'].includes(t);
 function walk(i:number,out:string[]){
  if(results.size>=limit)return;
  if(i===tokens.length){results.add(out.join(' '));return;}
  walk(i+1,[...out,tokens[i]]);
  
  for(const label of labels){
   let n=0;
   while(n<label.length&&i+n<tokens.length&&(protectedToken(tokens[i+n])?label[n]===tokens[i+n]:label[n].startsWith(tokens[i+n])))n++;
   if(!n||!tokens.slice(i,i+n).some(t=>!protectedToken(t))||label.join(' ')===tokens.slice(i,i+n).join(' '))continue;
   walk(i+n,[...out,...label]);
   if(results.size>=limit)return;
  }
 }
 walk(0,[]);results.delete(norm(query));return [...results];
}
export function suggestCompoundTasks(query:string,words:Word[],presets:TaskPreset[],accept:(p:TaskPreset)=>boolean,game:Mechanic):TaskPreset[]|null{
 const exact=compoundTasks(query,words,presets,accept,game);
 const input=norm(query);
 const typedSound=input.split(/\s+/u).some(t=>t.length>=2&&['звук','звуки','звука','звуком'].some(v=>v.startsWith(t)));
 const direct=presets.filter(p=>accept(p)&&norm(p.title)===input);
 const candidates:TaskPreset[]=[...direct,...(exact||[]),...(game==='sorting'?catalogSorting(query,words,presets,accept):[])];
 if(!exact?.length){
  const catalog=buildTaskCatalog(presets,words,game);
  const names=[...conditionLabels(),...catalogTopicIndex(catalog).keys(),...presets.flatMap(p=>[p.title,...(p.sorting||[]).map(g=>g.name)])];
  for(const completed of catalogQueryCompletions(query,names)){
   const rows=compoundTasks(completed,words,presets,accept,game);
   if(rows)candidates.push(...rows);
   if(game==='sorting')candidates.push(...catalogSorting(completed,words,presets,accept));
   if(candidates.length>=12)break;
  }
 }
 if(exact===null&&candidates.length===0){
  const wordsInQuery=input.split(/\s+/).filter(Boolean);
  const ranked=presets.filter(accept).map(p=>{
   const fields=[p.title,p.description,...(p.sorting||[]).map(g=>g.name)].map(norm);
   const score=fields.some(f=>f.startsWith(input))?100:wordsInQuery.every(t=>fields.some(f=>f.split(/[^а-яa-z0-9']+/u).some(w=>w.startsWith(t))))?50:0;
   return {p,score};
  }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
  candidates.push(...ranked.slice(0,12).map(x=>x.p));
 }
 if(game==='sorting'&&exact===null&&candidates.length===0){
  const nearby=presets.filter(p=>p.sorting?.length&&accept(p)&&p.sorting.some(g=>norm(g.name).startsWith(input)));
  candidates.push(...nearby.slice(0,6));
 }
 const valid=candidates.filter(p=>!typedSound||p.learning.mode!=='reading');return valid.length?[...new Map(valid.map(p=>[p.id,p])).values()].slice(0,12):typedSound?[]:exact;
}
