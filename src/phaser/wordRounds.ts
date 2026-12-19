import {publicTopicPath,isDefaultOffTopic,vocabularyTopic} from '../settings/topic-navigation.ts';
import type {Word} from '../material-types.ts';

export const games={
 domino:['Домино','Выкладывай костяшки с одинаковыми половинками к любому концу цепочки. Нет хода — бери с базара. Выигрывает тот, кто первым избавится от всех костяшек. При блокировке побеждает меньшая сумма очков.'],
 eye:['Зоркий глаз','Назови и нажми то, что есть на обеих картах.'],
 odd:['Четвёртый лишний','Выбери слово, которое не относится к указанной теме.']
};
export type Kind=keyof typeof games;
export type Step={rows:Word[][];answer:string;topic?:string};
function mix<T>(items:T[]){return mixPoints([...items],Math.random);
}
export function generate(kind:Exclude<Kind,'domino'>,pool:Word[],outside:Word[],size:number):Step[]{
 if(kind==='eye'&&(size<3||size>8||pool.length<size*2-1))return [];
 if(kind==='odd'&&(!outside.length||pool.length<size-1))return [];
 const steps:Step[]=[];

 const others=mix(outside);
 for(let i=0;i<20;i++){
  const source=mix(pool);
  if(kind==='odd'){
   const odd=others[i%others.length];
   steps.push({rows:[mix([...source.slice(0,size-1),odd])],answer:odd.id,topic:source[0].topic!});
  }else{
   const previous=steps.at(-1);
   const left=previous?.rows[1]??source.slice(0,size);
   const common=mix(left.filter(w=>w.id!==previous?.answer))[0];
   const rest=source.filter(w=>!left.includes(w)).slice(0,size-1);
   steps.push({rows:[left,mix([common,...rest])],answer:common.id});
  }
 }
 return steps;
}

// Conservative axis-aligned bounds include the corners after rotation.
export function scatter(width:number,height:number,preferred:number,random=Math.random,count=4){
 const base=Math.max(1,Math.min(preferred,Math.min(width,height)*.76/Math.sqrt(count)));
 const points:{x:number;y:number;size:number;angle:number}[]=[];
 for(let attempt=0;attempt<12;attempt++){
  points.length=0;
  for(let n=0;n<100&&points.length<count;n++){
   const size=base*(1-.28*points.length/(count-1))*(1-attempt*.016);
   const extent=size*1.17;
   const x=(random()-.5)*(width-extent),y=(random()-.5)*(height-extent);
   if(points.every(p=>Math.max(Math.abs(p.x-x),Math.abs(p.y-y))>=(size+p.size)*.585))
    points.push({x,y,size,angle:random()*16-8});
  }
  if(points.length===count)return mixPoints(points,random);
 }
 const cols=Math.ceil(Math.sqrt(count*width/height)),rows=Math.ceil(count/cols);
 const unit=Math.min(width/cols,height/rows,preferred);
 return mixPoints(Array.from({length:count},(_,i)=>({
  x:(i%cols+.5)*width/cols-width/2,y:(Math.floor(i/cols)+.5)*height/rows-height/2,
  size:unit*(.82-.16*i/count),angle:random()*16-8
 })),random);
}
function mixPoints<T>(values:T[],random:()=>number){
 for(let i=values.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1));
  [values[i],values[j]]=[values[j],values[i]];
 }
 return values;
}

// Compare taxonomy paths, not spelling. Descendants, ancestors and aliases
// of the teaching category cannot serve as unambiguous counterexamples.
export function oddCandidates(words:Word[],paths:string[],level:number){
 const topics=[...new Set(paths.map(publicTopicPath).filter((p):p is string=>!!p))];
 if(!topics.length)return [];
 const kinds=new Set(topics.map(vocabularyTopic));
 const targets=topics.map(p=>p.split('/'));
 const ranked=new Map<number,Word[]>();
 for(const word of words){
  const memberships=word.categories?.length?word.categories:word.topic?[word.topic]:[];
  const leaves=memberships.filter(p=>!memberships.some(other=>other.startsWith(p+'/'))&&!isDefaultOffTopic(p))
   .map(publicTopicPath).filter((p):p is string=>!!p&&kinds.has(vocabularyTopic(p)));
  if(!leaves.length)continue;
  let rank=0,ambiguous=false;
  for(const path of leaves){
   const parts=path.split('/');
   for(const target of targets){
    let shared=0;
    while(shared<Math.min(parts.length,target.length)&&parts[shared]===target[shared])shared++;
    if(shared===Math.min(parts.length,target.length)){ambiguous=true;break}
    if(shared)rank=Math.max(rank,1+shared/Math.max(parts.length,target.length));
   }
  }
  if(ambiguous)continue;
  const group=ranked.get(rank)??[];
  group.push(word);ranked.set(rank,group);
 }
 const bands=[...ranked.keys()].sort((a,b)=>a-b);
 if(!bands.length)return [];
 const goal=(level-1)/4*(bands.length-1);
 const first=ranked.get(bands[Math.floor(goal)])!;
 const second=ranked.get(bands[Math.ceil(goal)])!;
 if(first===second)return first;
 const f=goal-Math.floor(goal);
 const n=Math.max(1,Math.floor(Math.min(first.length/(1-f),second.length/f)));
 return [...mix(first).slice(0,Math.round(n*(1-f))),...mix(second).slice(0,Math.round(n*f))];
}
