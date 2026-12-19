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
