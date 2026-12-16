import {HoverPanel} from '../visual/compositions/HoverPanel.tsx';
import {SelectControl} from './SelectControl.tsx';
import {QuantitySlider} from '../QuantitySlider.tsx';
import {Choice} from '../visual/primitives/Choice.tsx';
import type {LifeMode} from '../life-policy.ts';
export function ChallengeSettings({timed,setTimed,seconds,setSeconds,lives,setLives,lifeMode='mistakes',setLifeMode,lifeCount=5,setLifeCount}:{timed:boolean;setTimed:(v:boolean)=>void;seconds:number;setSeconds:(v:number)=>void;lives:boolean;setLives:(v:boolean)=>void;lifeMode?:LifeMode;setLifeMode?:(v:LifeMode)=>void;lifeCount?:number;setLifeCount?:(v:number)=>void}){
 const setLifeLimit=(enabled:boolean)=>{
  if(enabled&&!lives)setLifeMode?.('mistakes');
  setLives(enabled);
 };
 const timerText=timed?(seconds%60===0?seconds/60+' мин.':Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')):'Без таймера';
 const lifeText=lives?lifeCount+' ♥':'Без жизней';
 return <section className="challenge v-challenge-settings">
  <div className="v-limit-controls">
   <HoverPanel name={'Таймер, '+timerText} triggerClass="v-limit-trigger" triggerContent={<span className="v-limit-clock" data-enabled={timed}>{timerText}</span>} panelClass="v-limit-panel" panelLabel="Таймер">
    {close=><>
     <div className="v-limit-heading"><strong>Таймер</strong><button type="button" aria-label="Закрыть таймер" onClick={close}>×</button></div>
     <Choice className="v-choice check" kind="switch" label="На время · на один раунд" checked={timed} onChange={setTimed}/>
     <QuantitySlider label="Лимит времени, мин." value={timed?Math.max(1,Math.round(seconds/60)):0} min={0} max={10}
      onChange={minutes=>{if(minutes)setSeconds(minutes*60);setTimed(minutes>0)}}/>
    </>}
   </HoverPanel>
   <HoverPanel name={'Жизни, '+lifeText} triggerClass="v-limit-trigger" triggerContent={<span className="v-limit-heart" data-enabled={lives}>{lifeText}</span>} panelClass="v-limit-panel" panelLabel="Жизни">
    {close=><>
     <div className="v-limit-heading"><strong>Жизни</strong><button type="button" aria-label="Закрыть настройки жизней" onClick={close}>×</button></div>
     <Choice className="v-choice check" kind="switch" label="Жизни" checked={lives} onChange={setLifeLimit}/>
     {setLifeCount&&<QuantitySlider label="Количество жизней" value={lives?lifeCount:0} min={0} max={10} values={[0,3,4,5,6,7,8,9,10]}
      onChange={count=>{if(count)setLifeCount(count);setLifeLimit(count>0)}}/>}
     {setLifeMode&&<label>Списание жизней<SelectControl disabled={!lives} icon="choices" aria-label="Списание жизней" value={lifeMode==='both'?'mistakes':lifeMode} onChange={e=>setLifeMode(e.target.value as LifeMode)}>
      <option value="manual">Вручную: кнопка, сердце или F8</option>
      <option value="mistakes">За ошибочный ответ</option>
     </SelectControl></label>}
    </>}
   </HoverPanel>
  </div>
 </section>;
}
