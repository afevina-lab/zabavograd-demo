import {publicTopicPath,isDefaultOffTopic,vocabularyTopic} from '../settings/topic-navigation.ts';
import type {TextDisplay,Word} from '../material-types.ts';
import type {Learning} from '../learning.ts';
import {readingFace} from '../reading.ts';

export const games={
 domino:['Домино','Выкладывай костяшки с одинаковыми половинками к любому концу цепочки. Нет хода — бери с базара. Выигрывает тот, кто первым избавится от всех костяшек. При блокировке побеждает меньшая сумма очков.'],
 eye:['Зоркий глаз','Назови и нажми то, что есть на обеих картах.'],
 odd:['Четвёртый лишний','Выбери слово, которое не относится к указанной теме.']
};
export type Kind=keyof typeof games;
export type SceneWord=Word&{sceneText?:TextDisplay};
export type Step={rows:SceneWord[][];answer:string;topic?:string};
export function prepareSceneWord(word:Word,learning:Learning):SceneWord{
 const sceneText=readingFace(word.label,learning,word);
 return {...word,label:sceneText.text,variants:undefined,sceneText};
}
export function sceneTextFace(word:SceneWord):TextDisplay{
 return word.sceneText??{kind:'text',text:word.label};
}
function mix<T>(items:T[]){return mixPoints([...items],Math.random);
}
export function generate(kind:Exclude<Kind,'domino'>,pool:SceneWord[],outside:SceneWord[],size:number):Step[]{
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

type Box={x:number;y:number;width:number;height:number;angle:number;rx:number;ry:number;index:number};
// Grow a random cluster around one item. Try contacts on every side of
// each placed item, then scale the best cluster to the inscribed circle.
export function eyeLayout(diameter:number,ratios:number[],random=Math.random,pictures=true){
 const shapes=ratios.map((ratio,index)=>{
  const size=.82+random()*.32+.025*(index%3);
  const height=size/Math.sqrt(ratio),width=height*ratio;
  const angle=(random()-.5)*(pictures?12:14);
  const a=Math.abs(angle)*Math.PI/180,cos=Math.cos(a),sin=Math.sin(a);
  const gap=pictures ? .022 : .065;
  return {index,width,height,angle,x:0,y:0,
   rx:(width*cos+height*sin)/2+gap,ry:(height*cos+width*sin)/2+gap};
 });
 let best:Box[]=[],radius=Infinity;
 for(let attempt=0;attempt<24;attempt++){
  const placed:Box[]=[];
  for(const item of mixPoints([...shapes],random)){
   if(!placed.length){placed.push({...item});continue}
   let choice:Box|undefined,score=Infinity;
   for(const anchor of placed)for(const side of [-1,1])for(const axis of [0,1]){
    const dx=anchor.rx+item.rx,dy=anchor.ry+item.ry;
    for(const offset of [0,(random()-.5)*1.5]){
     const x=anchor.x+dx*(axis?offset:side),y=anchor.y+dy*(axis?side:offset);
     if(placed.some(p=>Math.abs(p.x-x)+1e-8<p.rx+item.rx&&Math.abs(p.y-y)+1e-8<p.ry+item.ry))continue;
     const cost=Math.hypot(Math.abs(x)+item.rx,Math.abs(y)+item.ry)*(.84+.32*random());
     if(cost<score){score=cost;choice={...item,x,y}}
    }
   }
   if(!choice)break;
   placed.push(choice);
  }
  if(placed.length!==shapes.length)continue;
  const cx=(Math.min(...placed.map(p=>p.x-p.rx))+Math.max(...placed.map(p=>p.x+p.rx)))/2;
  const cy=(Math.min(...placed.map(p=>p.y-p.ry))+Math.max(...placed.map(p=>p.y+p.ry)))/2;
  for(const p of placed){p.x-=cx;p.y-=cy}
  const r=Math.max(...placed.map(p=>Math.hypot(Math.abs(p.x)+p.rx,Math.abs(p.y)+p.ry)));
  if(r<radius){radius=r;best=placed}
 }
 // Use spare space near the rim. Shift and grow each rotated box only
 // when every corner and the clearance to all neighbours remain valid.
 for(let pass=0;pass<4;pass++)for(const p of best){
  const step=radius*(.12-.025*pass);
  let move={x:p.x,y:p.y,factor:1};
  for(let i=0;i<16;i++){
   const angle=i*Math.PI/8,x=p.x+step*Math.cos(angle),y=p.y+step*Math.sin(angle);
   const max=Math.min(1.11,1.48/Math.sqrt(p.width*p.height));
   for(let factor=max;factor>move.factor;factor-=.018){
    const rx=p.rx*factor,ry=p.ry*factor;
    if(Math.hypot(Math.abs(x)+rx,Math.abs(y)+ry)>radius)continue;
    if(best.some(q=>q!==p&&Math.abs(q.x-x)<q.rx+rx&&Math.abs(q.y-y)<q.ry+ry))continue;
    move={x,y,factor};break;
   }
  }
  p.x=move.x;p.y=move.y;
  p.rx*=move.factor;p.ry*=move.factor;p.width*=move.factor;p.height*=move.factor;
 }
 // Vary the offsets in free space so long labels do not form a column.
 for(const p of best){
  for(let trial=0;trial<12;trial++){
   const x=p.x+(random()-.5)*radius*.55,y=p.y+(random()-.5)*radius*.25;
   if(Math.hypot(Math.abs(x)+p.rx,Math.abs(y)+p.ry)>radius)continue;
   if(best.some(q=>q!==p&&Math.abs(q.x-x)<q.rx+p.rx&&Math.abs(q.y-y)<q.ry+p.ry))continue;
   p.x=x;p.y=y;break;
  }
 }
 const scale=diameter/(2*radius);
 // Rotate the packed group as one rigid body. Distances and clearance to
 // the circular rim are preserved. Keep words close to the reading baseline.
 const tilt=pictures?(random()<.5?-1:1)*(12+random()*17):0;
 const radians=tilt*Math.PI/180,c=Math.cos(radians),s=Math.sin(radians);
 return best.sort((a,b)=>a.index-b.index).map(p=>({
  x:(p.x*c-p.y*s)*scale,y:(p.x*s+p.y*c)*scale,
  width:p.width*scale,height:p.height*scale,angle:p.angle+tilt
 }));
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
