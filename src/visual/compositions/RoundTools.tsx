import {Icon} from '../primitives/Icon.tsx';
import {useId,useRef,useState} from 'react';
export type Adjustment={value:number;change:(n:number)=>void;min?:number;max?:number;label?:string};
export type RoundHelp={
 time?:Adjustment;
 hearts?:Adjustment;
 quantity?:Adjustment;
 addTime?:()=>void;
 lives?:{enabled:boolean;toggle:()=>void};
 speed?:{slow:boolean;toggle:()=>void};
 captions?:{enabled:boolean;toggle:()=>void};
 peek?:{label:string;show:()=>void};
};
type SymbolName='time'|'lives'|'speed'|'captions'|'peek'|'tools';
function Glyph({name}:{name:SymbolName}){
 return <Icon name={'Round'+name[0].toUpperCase()+name.slice(1)}/>;
}
export function RoundTools({help,tip,task}:{task?:string;help:RoundHelp;tip?:string}){
 const id=useId(),panel=useRef<HTMLDivElement>(null),[notice,setNotice]=useState('');
 const {peek,captions,lives,speed,addTime}=help;
 if(!help.time&&!help.quantity&&!tip&&!peek&&!captions&&!lives&&!speed&&!addTime)return null;
 const option=(icon:SymbolName,label:string,act:()=>void,pressed?:boolean)=>
  <button type="button" aria-pressed={pressed} onClick={()=>{setNotice('');act()}}>
   <Glyph name={icon}/><span>{label}</span>{pressed!==undefined&&<i aria-hidden="true"/>}
  </button>;
 function slider(control:Adjustment|undefined,title:string,max:number,step:number){
  if(!control)return null;
  const {value,change,label=title}=control;
  return <label className="round-adjust">{label} · {value||'без ограничения'}
   <input type="range" min={control.min??0} max={Math.max(control.max??max,value)} step={step} value={value} onChange={e=>change(e.currentTarget.valueAsNumber)}/>
  </label>;
 }
 const controls=<>{task&&<strong>{task}</strong>}{tip&&<p>{tip}</p>}
  {slider(help.quantity,'Количество',20,1)}
  {slider(help.time,'Осталось секунд',600,1)}
  {slider(help.hearts,'Жизни',10,.5)}
 </>;
 const onlyHint=!help.time&&!help.quantity&&!captions&&!lives&&!speed&&!addTime;
 return <div className="v-round-tools">
  {tip&&!peek&&<>
   <button type="button" className="v-quick-hint" aria-label="Подсказка" title="Подсказка" popoverTarget={id+'-tip'}><Glyph name="peek"/></button>
   <div id={id+'-tip'} popover="auto" className="v-quick-panel" role="group" aria-label="Подсказка">
    <div className="v-quick-heading">Подсказка<button type="button" aria-label="Закрыть подсказку" popoverTarget={id+'-tip'} popoverTargetAction="hide">×</button></div>
    {controls}
   </div>
  </>}
  {peek&&<button type="button" className={onlyHint?"v-quick-only":"v-quick-hint"} aria-label={peek.label} title={peek.label} onClick={peek.show}><Glyph name="peek"/></button>}
  {!onlyHint&&<>
  <button type="button" className="v-quick-open" popoverTarget={id} title="Помощь в раунде" aria-label="Помощь в раунде"><Glyph name="tools"/></button>
  <div ref={panel} id={id} popover="auto" className="v-quick-panel" role="group" aria-label="Помощь в раунде" onToggle={()=>setNotice('')}>
   <div className="v-quick-heading">Помощь в раунде<button type="button" aria-label="Закрыть помощь" popoverTarget={id} popoverTargetAction="hide">×</button></div>
   {controls}
   {peek&&option('peek',peek.label,()=>{panel.current?.hidePopover();peek.show()})}
   {captions&&option('captions','Подписи к картинкам',captions.toggle,captions.enabled)}
   {speed&&option('speed','Вдвое медленнее',speed.toggle,speed.slow)}
   {lives&&option('lives','Играть без жизней',lives.toggle,!lives.enabled)}
   {addTime&&option('time','Добавить 30 секунд',()=>{addTime();setNotice('Добавлено 30 секунд')})}
   <small role="status">{notice||'Игра продолжается'}</small>
  </div>
  </>}
 </div>;
}
