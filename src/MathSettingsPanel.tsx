import {ToggleGroup} from './visual/primitives/ToggleGroup.tsx';
import {Choice} from './visual/primitives/Choice.tsx';
import {RangeSlider} from './design-system/RangeSlider.tsx';
import type {Learning} from './learning.ts';
import {effectiveMathSettings,MATH_STOPS,MATH_ANSWER_STOPS,MAX_PRODUCT} from './math-material.ts';
import {QuantitySlider} from './QuantitySlider.tsx';
export function MathSettingsPanel({l,setL,allowComposition=true}:{allowComposition?:boolean;l:Learning;setL:(l:Learning)=>void}){
 const m=effectiveMathSettings(l.math,l.materialDifficulty??6),max=m.multiply?MAX_PRODUCT:1000,stops=m.multiply?MATH_ANSWER_STOPS:MATH_STOPS;
 const single=[m.add,m.subtract,m.multiply,m.divide].filter(Boolean).length===1;
 const update=(patch:Partial<typeof m>)=>setL({...l,math:{...l.math,...patch}});
 return <section className="v-math-settings math-settings">
  <ToggleGroup<'examples'|'composition'> label="Вид математического задания" value={m.kind} options={[{value:"examples",label:"Примеры"},...(allowComposition?[{value:"composition" as const,label:"Состав числа"}]:[])]} onChange={kind=>update({kind})}/>
  {m.kind==='composition'?<RangeSlider values={MATH_STOPS.filter(value=>value>=2&&value<=20)} label="Состав числа от–до" min={2} max={20} from={m.from??2} to={m.target} onChange={(from,target)=>update({from,target})}/>:m.kind==='examples'&&!m.answerOnly?<RangeSlider values={[0,...stops]} label="Ответы в диапазоне" min={m.includeZero!==false?0:1} max={max} from={m.from??0} to={m.target} onChange={(from,target)=>update({from,target})}/>:<QuantitySlider sliderOnly label={m.answerOnly?'Ответ в этой группе':'Числа в пределах'} value={m.target} min={1} max={max} values={stops} onChange={target=>update({target})}/>}
  {m.kind==='examples'&&<div className="v-reading-kinds reading-kinds" data-field-state={m.add||m.subtract||m.multiply||m.divide?"ready":"required"} aria-invalid={!m.add&&!m.subtract&&!m.multiply&&!m.divide||undefined}>
   <Choice className="v-choice check" label="Сложение" disabled={single&&!!m.add} checked={m.add} onChange={add=>update({add})}/>
   <Choice className="v-choice check" label="Вычитание" disabled={single&&!!m.subtract} checked={m.subtract} onChange={subtract=>update({subtract})}/>
   <Choice className="v-choice check" label="Умножение" disabled={single&&!!m.multiply} checked={m.multiply===true} onChange={multiply=>update({multiply})}/>
   <Choice className="v-choice check" label="Деление" disabled={single&&!!m.divide} checked={m.divide===true} onChange={divide=>update({divide})}/>
  </div>}
  {m.kind==='examples'&&(m.add||m.subtract)&&<ToggleGroup<'any'|'only'|'without'> label="Переход через десяток" value={m.tenTransition??'any'} options={[{value:'any',label:'Любые'},{value:'only',label:'С переходом'},{value:'without',label:'Без перехода'}]} onChange={tenTransition=>update({tenTransition})}/>}
  {l.math?.target!==undefined&&<button type="button" className="v-control-button v-button v-button--secondary" onClick={()=>setL({...l,math:{...l.math,target:undefined,from:undefined}})}>Автоматический диапазон</button>}
  <Choice className="v-choice check" kind="switch" label="Включить 0" checked={m.includeZero!==false} onChange={includeZero=>update({includeZero})}/>
 </section>;
}


