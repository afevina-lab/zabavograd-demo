import type {Word} from '../material-types.ts';

export const games={
 domino:['Домино','Выкладывай костяшки с одинаковыми половинками к любому концу цепочки. Нет хода — бери с базара. Выигрывает тот, кто первым избавится от всех костяшек. При блокировке побеждает меньшая сумма очков.'],
 eye:['Зоркий глаз','Найди общее слово на двух полях и нажми на него.'],
 odd:['Четвёртый лишний','Выбери слово, которое не относится к указанной теме.']
};
export type Kind=keyof typeof games;
export type Step={rows:Word[][];answer:string;topic?:string};
function mix<T>(items:T[]){
 const a=[...items];
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [a[i],a[j]]=[a[j],a[i]];
 }
 return a;
}
export function generate(kind:Exclude<Kind,'domino'>,pool:Word[],outside:Word[],size:number):Step[]{
 const steps:Step[]=[];

 const others=mix(outside);
 for(let i=0;i<20;i++){
  const source=mix(pool);
  if(kind==='odd'){
   const odd=others[i%others.length];
   steps.push({rows:[mix([...source.slice(0,size-1),odd])],answer:odd.id,topic:source[0].topic!});
  }else{
   steps.push({rows:[mix(source.slice(0,4)),mix([source[0],...source.slice(4,7)])],answer:source[0].id});
  }
 }
 return steps;
}

// Conservative axis-aligned bounds include the corners after rotation.
export function scatter(width:number,height:number,preferred:number,random=Math.random){
 const size=Math.max(1,Math.min(preferred,Math.min(width,height)*.308));
 const extent=size*1.17;
 const points:{x:number;y:number;size:number;angle:number}[]=[];
 for(let attempt=0;attempt<24;attempt++){
  points.length=0;
  for(let n=0;n<80&&points.length<4;n++){
   const x=(random()-.5)*(width-extent),y=(random()-.5)*(height-extent);
   if(points.every(p=>Math.abs(p.x-x)>=extent||Math.abs(p.y-y)>=extent))
    points.push({x,y,size,angle:random()*16-8});
  }
  if(points.length===4)return points;
 }
 return [-1,1].flatMap(a=>[-1,1].map(b=>({x:a*width*.25,y:b*height*.25,size,angle:random()*16-8})));
}
