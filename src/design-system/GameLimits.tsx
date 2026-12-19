import {useSetting} from '../gamePreferences.tsx';
import {RoundTimer} from '../visual/compositions/RoundStatus.tsx';
import {starsForScore} from '../result-score.ts';
import {SessionTime} from '../visual/primitives/SessionTime.tsx';
import {LifeMeter} from '../visual/primitives/LifeMeter.tsx';
import {useEffect,useRef,useState} from 'react';
import {ChallengeSettings as Challenges} from './ChallengeSettings.tsx';
import {recordErrors,automaticLives,manualLives,spendLives,type LifeMode} from '../life-policy.ts';
export function useElapsedTime(active:boolean,paused:boolean){
 const [elapsed,setElapsed]=useState(0);
 useEffect(()=>{if(!active||paused)return;const timer=setInterval(()=>setElapsed(value=>value+1),1000);return()=>clearInterval(timer)},[active,paused]);
 return {elapsed,reset:()=>setElapsed(0),status:<SessionTime seconds={elapsed} className="toolbar-session-progress"/>};
}
export function LifeControls({lives,mode,disabled,onSpend,onUndo,maximum=5}:{maximum?:number;lives:number;mode:LifeMode;disabled:boolean;onSpend:()=>void;onUndo:()=>void}){
 return <LifeMeter lives={lives} maximum={maximum} disabled={disabled} manual={manualLives(mode)} onSpend={onSpend} onUndo={onUndo}/>;
}
export function useGameLimits(active:boolean,paused:boolean){
 const [lifeCount,setLifeCount]=useSetting('limit.lifeCount',5);

 const [timed,setTimed]=useSetting('limit.timed',false),[seconds,setSeconds]=useSetting('limit.seconds',120),[configuredLives,setWithLives]=useSetting('limit.configuredLives',false),[free,setFree]=useState(false),[mode,setMode]=useSetting<LifeMode>('limit.mode','mistakes');
 const [remaining,setRemaining]=useState(120),[lives,setLives]=useState(5);const undo=useRef<number|null>(null);
 const seenErrors=useRef(new Set<string>());
 const withLives=configuredLives&&!free;
 const lost=timed&&remaining===0?'Время закончилось':withLives&&lives===0?'Жизни закончились':'';
 const clock=useElapsedTime(active&&!lost,paused);
 const spend=(errors=1)=>setLives(v=>{undo.current=v;return spendLives(v,errors)});
 const restore=()=>{if(undo.current!==null){setLives(undo.current);undo.current=null}};
 useEffect(()=>{if(!active||paused||lost||!timed)return;const t=setInterval(()=>setRemaining(n=>Math.max(0,n-1)),1000);return()=>clearInterval(t)},[active,paused,lost,timed]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(!active||paused||!withLives||e.repeat||(e.target as HTMLElement).closest('input,select,textarea'))return;if(e.key==='F8'&&!lost&&manualLives(mode)){e.preventDefault();spend()}if(e.key==='F9'){e.preventDefault();restore()}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[active,paused,withLives,mode,lost]);
 return {help:active&&!lost&&!paused?{
  time:{value:timed?remaining:0,change:(n:number)=>{setTimed(n>0);setRemaining(n);if(n)setSeconds(n)}},
 hearts:{value:withLives?lives:0,change:(n:number)=>{setFree(false);setWithLives(n>0);setLives(n);if(n)setLifeCount(Math.ceil(n));undo.current=null}},
 addTime:timed?()=>setRemaining(n=>n>0?n+30:0):undefined,
  lives:configuredLives?{enabled:withLives,toggle:()=>setFree(v=>!v)}:undefined
 }:undefined,configuration:{lifeCount,setLifeCount,timed,setTimed,seconds,setSeconds,withLives:configuredLives,setWithLives,mode,setMode},lost,stars:(correct:number,total:number)=>starsForScore(correct,total),reset:()=>{setFree(false);seenErrors.current.clear();clock.reset();setRemaining(seconds);setLives(lifeCount);undo.current=null},mistake:(n=1,event?:string)=>{if(!active||paused||lost||n<=0)return;if(event&&!recordErrors(seenErrors.current,[event]))return;if(withLives&&automaticLives(mode))spend(n)},settings:<Challenges lifeCount={lifeCount} setLifeCount={setLifeCount} timed={timed} setTimed={setTimed} seconds={seconds} setSeconds={setSeconds} lives={configuredLives} setLives={setWithLives} lifeMode={mode} setLifeMode={setMode}/>,status:<>{timed?<RoundTimer remaining={remaining} elapsed={clock.elapsed}/>:clock.status}{withLives&&<LifeControls maximum={lifeCount} lives={lives} mode={mode} disabled={!active||paused||!!lost} onSpend={()=>spend()} onUndo={restore}/>}</>};
}



