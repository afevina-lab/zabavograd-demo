import {FitCopy} from './visual/primitives/FitCopy.tsx';
import {CardArtwork} from './CardArtwork.tsx';
import {quantityLayout} from './quantity-layout.ts';
import {displayText} from './exercise-generator.ts';
import {resolveExerciseFace} from './settings/format-registry.ts';
import type {Display} from './exercise-types.ts';
import type {Word} from './material-types.ts';
export function TaskDisplay({display:d}:{display:Display}){
 if(d.kind==='text')return <FitCopy game>{d.text}</FitCopy>;
 if(d.kind==='image')return d.scale&&d.scale!==1?<div className="exercise-scaled-image" style={{width:d.scale*100+'%',height:d.scale*100+'%'}}><CardArtwork image={{id:d.src,src:d.src}} label={d.label}/></div>:<CardArtwork image={{id:d.src,src:d.src}} label={d.label}/>;
 if(d.kind==='comparison'&&!d.srcs?.length)return <FitCopy game nowrap>{`${d.left} ${d.operator||'?'} ${d.right}`}</FitCopy>;
 if(d.kind==='comparison')return <div className="exercise-comparison"><div><TaskDisplay display={d.srcs?.length?{kind:'quantity',count:d.left,srcs:d.srcs,seed:d.seed}:{kind:'text',text:String(d.left)}}/></div><div className="exercise-operator"><FitCopy game nowrap>{d.operator||'?'}</FitCopy></div><div><TaskDisplay display={d.srcs?.length?{kind:'quantity',count:d.right,srcs:d.srcs,seed:d.seed}:{kind:'text',text:String(d.right)}}/></div></div>;
 if(d.kind==='quantity')return <div className="exercise-quantity" role="img" aria-label={d.count+' предметов'}>{quantityLayout(d.count,d.seed).map((box,i)=><div key={i} style={{left:box.x*100+'%',top:box.y*100+'%',width:box.width*100+'%',height:box.height*100+'%'}}><CardArtwork image={{id:d.srcs[i%d.srcs.length],src:d.srcs[i%d.srcs.length]}} label=""/></div>)}</div>;
 if(d.kind==='composition')return <svg className="exercise-schema" viewBox="0 0 200 160" role="img" aria-label={displayText(d)}><path d="M88 55L48 104M112 55L152 104" stroke="currentColor" strokeWidth="3" fill="none"/>{[d.whole,...d.parts].map((n,i)=><g key={i}><circle cx={i===0?100:i===1?40:160} cy={i===0?30:130} r="26" fill="var(--ui-paper)" stroke="currentColor" strokeWidth="2"/><text x={i===0?100:i===1?40:160} y={i===0?39:139} textAnchor="middle" fontSize="30" fill={n===null?'#bf2538':'currentColor'}>{n??'?'}</text></g>)}</svg>;
 if(d.kind==='shape'){
  const polygons:Record<string,string>={triangle:'100,10 190,180 10,180',rhombus:'100,10 180,100 100,190 20,100',trapezoid:'55,30 145,30 190,170 10,170',pentagon:'100,10 190,75 155,180 45,180 10,75',hexagon:'55,15 145,15 190,100 145,185 55,185 10,100'};
  return <svg className="exercise-schema" viewBox="0 0 200 200" role="img" aria-label={d.shape}><g transform={`translate(${100*(1-(d.scale||1))} ${100*(1-(d.scale||1))}) scale(${d.scale||1})`} fill={d.color||'var(--ui-accent)'} stroke="currentColor" strokeWidth="3">{d.shape==='circle'?<circle cx="100" cy="100" r="85"/>:d.shape==='oval'?<ellipse cx="100" cy="100" rx="90" ry="60"/>:polygons[d.shape]?<polygon points={polygons[d.shape]}/>:<rect x="15" y={d.shape==='rectangle'?45:15} width="170" height={d.shape==='rectangle'?110:170}/>}</g></svg>;
 }
 if(d.kind==='syllables')return <svg className="exercise-schema" viewBox={`0 0 ${d.count*54} 60`} role="img" aria-label={displayText(d)}>{Array.from({length:d.count},(_,i)=><g key={i}><rect x={i*54+3} y="20" width="46" height="28" rx="5" fill="none" stroke="currentColor" strokeWidth={i+1===d.stress?4:2}/>{i+1===d.stress&&<path d={`M${i*54+23} 14l8 -9`} stroke="currentColor" strokeWidth="3"/>}</g>)}</svg>;
 const vowel=(s:string)=>Boolean(s)&&'аэоуыи'.includes(s.replace(/[’']/g,'')),color=(s:string)=>vowel(s)?'#d83446':s.endsWith("'")||s.endsWith('’')||['ч','щ','й'].includes(s)?'#2a934a':'#2469c4';
 if(d.level==='positions')return <svg className="exercise-schema" viewBox="0 0 170 55" role="img" aria-label={displayText(d)}>{[0,1,2].map(i=><rect key={i} x={i*55+3} y="4" width="46" height="46" fill={d.positions?.includes(i)?color(d.targetSound||'с'):'none'} stroke="currentColor" strokeWidth="2"/>)}</svg>;
 const chunks:Array<{tokens:string[];width:number}>=[];
 for(let i=0;i<d.tokens.length;i++){const pair=d.level==='school'&&!vowel(d.tokens[i])&&vowel(d.tokens[i+1]||'');chunks.push({tokens:pair?[d.tokens[i],d.tokens[++i]]:[d.tokens[i]],width:48});}
 return <svg className="exercise-schema" viewBox={`0 0 ${chunks.length*54} 58`} role="img" aria-label={displayText(d)}>{chunks.map((c,i)=><g key={i} transform={`translate(${i*54+3} 5)`}>{c.tokens.length===2?<><path d="M0 0L0 46L46 46Z" fill={color(c.tokens[0])}/><path d="M0 0L46 0L46 46Z" fill={color(c.tokens[1])}/><path d="M0 0L46 46" stroke="currentColor" strokeWidth="1.5"/></>:<rect width="46" height="46" fill={color(c.tokens[0])}/>}</g>)}</svg>;
}
export function ExerciseFace({word,answer=false}:{word:Word;answer?:boolean}){
 const face=resolveExerciseFace(word,answer);
 if(!face)return <span>{answer?word.answer||word.label:word.label}</span>;
 const {unit,format,variant}=face.descriptor;
 return <div className="exercise-face" data-task={face.task} data-material-unit={unit} data-material-format={format} data-material-variant={variant}><TaskDisplay display={face.display}/></div>;
}
