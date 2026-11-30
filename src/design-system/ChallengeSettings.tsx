import {SelectControl} from './SelectControl.tsx';
import {SettingsDisclosure} from './SettingsDisclosure.tsx';
import {QuantitySlider} from '../QuantitySlider.tsx';
import {Choice} from '../visual/primitives/Choice.tsx';
import type {LifeMode} from '../life-policy.ts';
export function ChallengeSettings({timed,setTimed,seconds,setSeconds,lives,setLives,lifeMode='mistakes',setLifeMode,lifeCount=5,setLifeCount}:{timed:boolean;setTimed:(v:boolean)=>void;seconds:number;setSeconds:(v:number)=>void;lives:boolean;setLives:(v:boolean)=>void;lifeMode?:LifeMode;setLifeMode?:(v:LifeMode)=>void;lifeCount?:number;setLifeCount?:(v:number)=>void}){return <section className="challenge v-challenge-settings"><h3>Время и жизни</h3><Choice className="v-choice check" kind="switch" label="На время · на один раунд" checked={timed} onChange={setTimed}/>{timed&&<QuantitySlider label="Лимит времени, мин." value={Math.round(seconds/60)} min={1} max={10} onChange={minutes=>setSeconds(minutes*60)}/>} <Choice className="v-choice check" kind="switch" label="Жизни" checked={lives} onChange={value=>{if(value&&!lives)setLifeMode?.('mistakes');setLives(value)}}/>{lives&&setLifeCount&&<QuantitySlider label="Количество жизней" value={lifeCount} min={3} max={10} onChange={setLifeCount}/>}{lives&&setLifeMode&&<label>Списание жизней<SelectControl icon="choices" aria-label="Списание жизней" value={lifeMode==='both'?'mistakes':lifeMode} onChange={e=>setLifeMode(e.target.value as LifeMode)}><option value="manual">Вручную: кнопка, сердце или F8</option><option value="mistakes">За ошибочный ответ</option></SelectControl></label>}</section>}



