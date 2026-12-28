import type {TextDisplay,TextMaterial,Word} from './material-types.ts';
export type TenTransition='any'|'only'|'without';
export type MathSettings={includeZero?:boolean;answerOnly?:boolean;tenTransition?:TenTransition;kind:'composition'|'examples';target:number;from?:number;add:boolean;subtract:boolean;multiply?:boolean;divide?:boolean};
export const defaultMath:MathSettings={includeZero:true,tenTransition:'any',kind:'examples',target:10,add:true,subtract:true,multiply:false,divide:false};
/** Ordered curriculum stops for the numeric slider, not a linear 1–1000 scale. */
export const MATH_STOPS=[...Array.from({length:20},(_,i)=>i+1),30,40,50,60,70,80,90,100,200,300,400,500,1000];
export const maxMathTarget=1000;
export const additionCrossesTen=(a:number,b:number)=>a%10+b%10>=10;
export const subtractionCrossesTen=(a:number,b:number)=>a%10<b%10;
function transitionAllowed(setting:TenTransition|undefined,crosses:boolean|null){
 const mode=setting??'any';
 return mode==='any'||(mode==='only'?crosses===true:crosses!==true);
}
const expressionMaterial=(text:string):TextMaterial=>({text,unit:'expression'});
/** Prepared arithmetic rows carry an expression and its numeric answer. */
export function arithmeticFace(word:Pick<Word,'label'|'answer'>,answer=false):TextDisplay{
 return answer&&word.answer!==undefined
  ?{kind:'text',text:word.answer,unit:'number'}
  :{kind:'text',...expressionMaterial(word.label)};
}
function legacyMathMaterial(options:Partial<MathSettings>={}):Word[]{
 const o={...defaultMath,...options},limit=Math.max(1,Math.min(maxMathTarget,Number.isFinite(o.target)?Math.trunc(o.target):defaultMath.target)),from=Math.max(1,Math.min(limit,Number.isFinite(o.from)?Math.trunc(o.from!):2));
 const includeZero=o.includeZero!==false,rows:Array<[string,number]>=[];
 if(o.kind==='composition'){
  for(let total=from;total<=limit;total++)for(let a=includeZero?0:1;a<=total-(includeZero?0:1);a++)rows.push([total+' = '+a+' + ?',total-a]);
 }else{
  if(!o.add&&!o.subtract&&!o.multiply&&!o.divide)return [];
  // Bounded generation: 1000 squared combinations must never block the UI.
  for(let result=includeZero?0:1;result<=limit;result++){
   const half=Math.floor(result/2);
   if(o.add){
    const a=includeZero?half:Math.max(1,half),b=result-a;
    if(includeZero||a>0&&b>0)rows.push([a+' + '+b,result]);
   }
   if(o.subtract){
    const b=includeZero?Math.min(result,Math.floor((limit-result)/2)):Math.min(Math.max(1,Math.floor((limit-result)/2)),limit-result);
    if((includeZero||b>0)&&result+b<=limit)rows.push([(result+b)+' − '+b,result]);
   }
   if(o.multiply){
    if(result===0){if(includeZero)rows.push(['0 × 2',0]);}
    else {
     let factor=1;
     for(let d=Math.min(12,Math.floor(Math.sqrt(result)));d>=2;d--)if(result%d===0){factor=d;break;}
     rows.push([factor+' × '+(result/factor),result]);
    }
   }
   if(o.divide){
    const divisor= result===0?2:Math.min(12,Math.floor(limit/result));
    if(divisor>=1&&(includeZero||result>0))rows.push([(result*divisor)+' ÷ '+divisor,result]);
   }
  }
 }
 if(o.answerOnly&&o.kind==='examples'){
  rows.length=0;
  const n=limit;
  for(let k=0;k<=Math.min(32,limit);k++)if(o.add&&(includeZero||k>0&&n-k>0))rows.push([k+' + '+(n-k),n]);
  for(let k=includeZero?0:1;k<=Math.min(32,maxMathTarget-n);k++)if(o.subtract)rows.push([(n+k)+' − '+k,n]);
  if(o.multiply)for(let d=1;d<=Math.min(32,n);d++)if(n%d===0)rows.push([d+' × '+(n/d),n]);
  if(o.divide)for(let d=1;d<=Math.min(32,Math.floor(maxMathTarget/n));d++)rows.push([(n*d)+' ÷ '+d,n]);
 }
  const lower=Math.max(0,Math.min(limit,Math.trunc(o.from??0)));
 const filtered=rows.filter(([label,answer])=>(o.kind!=='examples'||answer>=lower)&&(includeZero||answer!==0&&!/(^|\D)0(\D|$)/.test(label)));
 const byAnswer=new Map<number,Array<[string,number]>>();
 for(const row of filtered){const group=byAnswer.get(row[1])||[];group.push(row);byAnswer.set(row[1],group);}
 const distinct=o.answerOnly&&o.kind==='examples'?[...byAnswer.values()].flat().filter(row=>row[1]===limit):[...byAnswer.entries()].map(([answer,group])=>group[answer%group.length]);
 return distinct.map(([label,answer])=>({id:'math:'+label,label,textMaterial:expressionMaterial(label),answer:String(answer),topic:null,subcategory:null,position:'',type:null,opposition:[],weight:50,images:0}));
}

import type {MaterialDifficulty,MaterialBand} from './material-difficulty-profile.ts';
export const MAX_PRODUCT=999*999;
export const MATH_ANSWER_STOPS=[...MATH_STOPS,2000,3000,5000,10000,20000,50000,100000,200000,500000,MAX_PRODUCT];
const caps=[5,10,20,100,1000] as const;
const compCaps=[3,5,7,9,10] as const;
export function effectiveMathSettings(options:Partial<MathSettings>={},level:MaterialDifficulty=6):MathSettings{
 const i=Math.min(5,level)-1;
 const o={...defaultMath,...options};
 const limit=o.kind==='composition'?compCaps[i]:o.multiply&&level>=5?MAX_PRODUCT:o.multiply&&level===4?8991:o.divide&&level>=4?999:caps[i];
 return {...o,target:options.target??limit,from:options.from??(o.kind==='composition'?2:0)};
}
const magnitude=(n:number):MaterialBand=>n<=5?1:n<=10?2:n<=20?3:n<=100?4:5;
const tableBand=(a:number,b:number):MaterialBand=>a<=3||b<=3?1:[4,5,10].includes(a)||[4,5,10].includes(b)?2:3;
const compositionBand=(n:number):MaterialBand=>n<=3?1:n<=5?2:n<=7?3:n<=9?4:5;
function arithmeticBand(a:number,b:number,answer:number,subtract=false):MaterialBand{
 const max=Math.max(a,b,answer);
 const cross=max>10&&(subtract?Math.floor(a/10)!==Math.floor(answer/10)&&b%10>a%10:a%10+b%10>=10);
 return Math.max(magnitude(max),cross?3:1) as MaterialBand;
}
/** Explicit answer range is a hard condition. Automatic profiles are soft and
 * the shared sampler uses lower bands before higher reserves. Products may
 * have up to six digits; division is always exact and has a positive divisor. */
export function mathMaterial(options:Partial<MathSettings>={},level?:MaterialDifficulty):Word[]{
 // Preserve direct legacy callers that explicitly ask for the historical range.
 // New shared conditions use the profiled generator so they cannot be silently
 // ignored by older direct callers.
 if(level===undefined&&!(options.target&&options.target>1000)&&(options.tenTransition??'any')==='any')return legacyMathMaterial(options);
 const selected=level??6,o={...defaultMath,...options};
 const limit=Math.max(1,Math.min(MAX_PRODUCT,options.target??(o.answerOnly?effectiveMathSettings(options,selected).target:o.kind==='composition'?10:o.multiply?MAX_PRODUCT:1000)));
 const from=Math.max(0,Math.min(limit,options.from??(o.kind==='composition'?2:0)));
 const includeZero=o.includeZero!==false;
 const rows=new Map<string,{label:string;answer:number;band:MaterialBand}>();
 function add(label:string,answer:number,band:MaterialBand,crosses:boolean|null=null){
  if(answer<from||answer>limit||o.answerOnly&&answer!==limit||!includeZero&&(answer===0||/(^|\D)0(\D|$)/.test(label))||!transitionAllowed(o.tenTransition,crosses))return;
  rows.set(label,{label,answer,band});
 }
 if(o.kind==='composition'){
  for(let n=Math.max(2,from);n<=Math.min(20,limit);n++)for(let a=includeZero?0:1;a<=n-(includeZero?0:1);a++){
   // The answer is a part, but the manually selected range refers to the whole.
   const label=n+' = '+a+' + ?';rows.set(label,{label,answer:n-a,band:compositionBand(n)});
  }
 }else{
  const cap=o.answerOnly&&o.subtract?Math.min(1000,Math.max(limit+20,limit*2)):Math.min(1000,limit);
  for(let total=0;total<=cap;total++){
   const choices=[0,1,2,Math.floor(total/3),Math.floor(total/2),Math.floor(total*.73),total-1,total];
   for(const a of new Set(choices.filter(x=>x>=0&&x<=total))){
    const b=total-a;
    if(o.add)add(a+' + '+b,total,arithmeticBand(a,b,total),additionCrossesTen(a,b));
    if(o.subtract)add(total+' − '+a,b,arithmeticBand(total,a,b,true),subtractionCrossesTen(total,a));
   }
  }
  // Full times tables, then bounded multi-digit samples with deterministic,
  // varied second factors. No quadratic million-row candidate pool.
  if(o.multiply||o.divide){
   for(let a=1;a<=10;a++)for(let b=1;b<=10;b++){
    const band=tableBand(a,b);
    if(o.multiply)add(a+' × '+b,a*b,band);
    if(o.divide)add(a*b+' ÷ '+a,b,a<=3?1:[4,5,10].includes(a)?2:3);
   }
   for(let a=10;a<=999;a++){
    for(let b=1;b<=9;b++){
     if(o.multiply&&a>10)add(a+' × '+b,a*b,4);
     if(o.divide&&a%b===0&&(a/b>10||a>100))add(a+' ÷ '+b,a/b,4);
    }
    const factors=[10,11,12,25,50,100,125,250,500,999,10+(a*37)%990,10+(a*73)%990,10+(a*113)%990];
    if(o.multiply)for(const b of new Set(factors))add(a+' × '+b,a*b,5);
    if(o.divide)for(let b=10;b<=Math.min(a,999);b++)if(a%b===0)add(a+' ÷ '+b,a/b,5);
   }
   if(o.multiply&&includeZero)for(const a of [1,2,3,4,5,10,25,125])add(a+' × 0',0,a<4?1:a<=10?2:4);
   if(o.divide&&includeZero)for(const b of [1,2,3,4,5,10,25,125])add('0 ÷ '+b,0,b<4?1:b<=10?2:4);
   if(o.answerOnly&&o.multiply)for(let a=1;a<=999;a++)if(limit%a===0&&limit/a<=999){const b=limit/a;add(a+' × '+b,limit,a<=10&&b<=10?tableBand(a,b):Math.min(a,b)<10?4:5);}
  }
 }
 // Keep one visible answer per band, so the profile can genuinely choose
 // among levels; matching/memory consumers can still deduplicate answers.
 const groups=new Map<string,typeof rows extends Map<string,infer T>?T:never>();
 for(const row of rows.values()){
  const key=o.answerOnly?row.label:row.band+':'+row.answer;
  if(!groups.has(key)||row.label.length>groups.get(key)!.label.length)groups.set(key,row);
 }
 const uniqueAnswers=new Map<number,Array<{label:string;answer:number;band:MaterialBand}>>();
 for(const row of groups.values()){const a=uniqueAnswers.get(row.answer)||[];a.push(row);uniqueAnswers.set(row.answer,a);}
 const profiles=[[100,0,0,0,0],[25,75,0,0,0],[10,25,65,0,0],[0,10,30,60,0],[0,0,10,35,55]];
 const distinct=o.answerOnly?[...groups.values()]:[...uniqueAnswers.entries()].map(([answer,values])=>{
  if(selected===6)return values[answer%values.length];
  const shares=profiles[selected-1],preferred=values.filter(v=>shares[v.band-1]>0);
  if(!preferred.length){const lower=values.filter(v=>v.band<=selected);return (lower.length?lower.sort((a,b)=>b.band-a.band):values.sort((a,b)=>a.band-b.band))[0];}
  let draw=((answer*37+17)%100)/100*preferred.reduce((n,v)=>n+shares[v.band-1],0);
  for(const v of preferred){draw-=shares[v.band-1];if(draw<0)return v;}return preferred.at(-1)!;
 });
 return distinct.map(({label,answer,band})=>({id:'math:'+label,label,textMaterial:expressionMaterial(label),answer:String(answer),topic:null,subcategory:null,position:'',type:null,opposition:[],weight:50,images:0,mathBand:band}));
}

export function effectiveExerciseLimit(o:{task:string;game?:string;limit?:number;limitManual?:boolean;quantityPictures?:boolean},level:MaterialDifficulty=6):number|undefined{
 if(o.task==='number-quantity'&&o.game==='matching')return Math.max(1,Math.min(10,o.limit!==undefined&&o.limitManual!==false?o.limit:[3,5,7,10,10][Math.min(5,level)-1]));
 if(o.limit!==undefined&&o.limitManual!==false)return o.limit;
 const i=Math.min(5,level)-1;
 if(o.task==='composition')return compCaps[i];
 if(o.task==='number-quantity'||o.task==='comparison'&&o.quantityPictures)return [3,5,7,10,20][i];
 if(['neighbors','comparison','parity'].includes(o.task))return caps[i];
 return o.limit;
}
export function exerciseGenerationLimit(o:{task:string;game?:string;limit?:number;limitManual?:boolean;quantityPictures?:boolean},level:MaterialDifficulty=6):number|undefined{
 if(o.limit!==undefined&&o.limitManual!==false||o.task==='composition')return effectiveExerciseLimit(o,level);
 return effectiveExerciseLimit(o,6);
}
