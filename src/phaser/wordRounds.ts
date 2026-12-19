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
 const rows:Record<number,number[]>={3:[1,2],4:[2,2],5:[2,3],6:[2,2,2],7:[2,3,2],8:[3,2,3]};
 const counts=[...(rows[count]??[count])];
 if(random()<.5)counts.reverse();
 const transpose=random()<.5;
 const points:{x:number;y:number;size:number;angle:number}[]=[];
 const radius=Math.min(width,height)/2;
 let y=0;
 for(const n of counts){
  const sizes=mixPoints(Array.from({length:n},(_,i)=>(1-.24*i/Math.max(1,n-1))*(.91+.09*random())),random);
  const height=Math.max(...sizes)*1.15;
  let x=-sizes.reduce((a,b)=>a+b,0)*.575+(random()-.5)*.11;
  for(const size of sizes){
   const dx=x+size*.575,dy=y+height/2+(random()-.5)*(height-size*1.15);
   points.push({x:transpose?dy:dx,y:transpose?dx:dy,size,angle:random()*16-8});
   x+=size*1.15;
  }
  y+=height;
 }
 for(const p of points){if(transpose)p.x-=y/2;else p.y-=y/2}
 const extent=Math.max(...points.map(p=>Math.hypot(Math.abs(p.x)+p.size*.573,Math.abs(p.y)+p.size*.573)));
 const scale=Math.min(radius*.98/extent,preferred);
 return mixPoints(points.map(p=>({...p,x:p.x*scale,y:p.y*scale,size:p.size*scale})),random);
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
