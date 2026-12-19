import type {Word} from '../material-types.ts';

export const games={
 domino:['Домино','Выкладывай костяшки с одинаковыми половинками к любому концу цепочки. Нет хода — бери с базара. Выигрывает тот, кто первым избавится от всех костяшек. При блокировке побеждает меньшая сумма очков.'],
 eye:['Зоркий глаз','Назови и нажми то, что есть в обеих группах.'],
 odd:['Четвёртый лишний','Выбери слово, которое не относится к указанной теме.']
};
export type Kind=keyof typeof games;
export type Step={rows:Word[][];answer:string;topic?:string};
function mix<T>(items:T[]){return mixPoints([...items],Math.random);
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
   const previous=steps.at(-1);
   const left=previous?.rows[1]??source.slice(0,4);
   const common=mix(left.filter(w=>w.id!==previous?.answer))[0];
   const rest=source.filter(w=>!left.includes(w)).slice(0,3);
   steps.push({rows:[left,mix([common,...rest])],answer:common.id});
  }
 }
 return steps;
}

// Conservative axis-aligned bounds include the corners after rotation.
export function scatter(width:number,height:number,preferred:number,random=Math.random){
 const base=Math.max(1,Math.min(preferred,Math.min(width,height)*.37));
 const points:{x:number;y:number;size:number;angle:number}[]=[];
 for(let attempt=0;attempt<24;attempt++){
  points.length=0;
  for(let n=0;n<100&&points.length<4;n++){
   const size=base*[1,.88,.77,.68][points.length];
   const extent=size*1.17;
   const x=(random()-.5)*(width-extent),y=(random()-.5)*(height-extent);
   if(points.every(p=>Math.max(Math.abs(p.x-x),Math.abs(p.y-y))>=(size+p.size)*.585))
    points.push({x,y,size,angle:random()*16-8});
  }
  if(points.length===4)return mixPoints(points,random);
 }
 return [-1,1].flatMap(a=>[-1,1].map(b=>({x:a*width*.25,y:b*height*.25,size:base*(.85+a*.08+b*.05),angle:random()*16-8})));
}
function mixPoints<T>(values:T[],random:()=>number){
 for(let i=values.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1));
  [values[i],values[j]]=[values[j],values[i]];
 }
 return values;
}
