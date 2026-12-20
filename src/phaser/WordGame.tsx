import {playGameSound,useGameSoundOutcome} from '../design-system/game-audio.ts';
import {useSetting} from '../gamePreferences.tsx';
import {useSceneSetup} from './useSceneSetup.tsx';
import {SceneSettings} from '../settings/SceneSettings.tsx';
import type {Word} from '../model.ts';
import {Domino} from './Domino.tsx';
import {deal,type Table} from './domino.ts';
import {useState} from 'react';
import {GameScreen,GameStage} from '../design-system/GameShell.tsx';
import {GameDialog} from '../design-system/GameDialog.tsx';
import {useGameLimits} from '../design-system/GameLimits.tsx';
import {GameToolbar} from '../GameToolbar.tsx';
import {IconButton} from '../visual/primitives/Buttons.tsx';

import {WordBoard} from './WordScene.tsx';
import {type Kind,type Step} from './wordRounds.ts';
import './words.css';

export default function WordGame({kind}:{kind:Kind}){
 const [steps,setSteps]=useState<Step[]>([]),[index,setIndex]=useState(0),[paused,setPaused]=useState(false);
 const [errors,setErrors]=useState(0),[notice,setNotice]=useState('');
 const domino=kind==='domino';
 const [tables,setTables]=useState<Table[]>([]),[table,setTable]=useState<Table>(),[labels,setLabels]=useState<Word[]>([]);
 const [wins,setWins]=useState<number[]>([]);
 const [count,setCount]=useSetting('count',domino?1:6);
 const playing=domino?!!table:steps.length>0,won=playing&&index>=count;
 const limits=useGameLimits(playing&&!won,paused);
 const setup=useSceneSetup(kind,limits,count,setCount);
 const {theme,selected,title,task,format}=setup;
 function launch(fresh:boolean){
  const next=playing&&fresh?setup.prepare():setup;
  if(domino){
   const series=fresh?Array.from({length:20},()=>deal(Math.random,setup.players)):tables;
   setTables(series);setTable(series[0]);setWins(Array(setup.players).fill(0));
   if(fresh)setLabels(next.faces);
  }else if(fresh)setSteps(next.preview);
  setNotice('');setIndex(0);setErrors(0);setPaused(false);limits.reset();
 }
 const settings=()=>{setTable(undefined);setSteps([]);setPaused(false)};
 useGameSoundOutcome(won?'win':limits.lost?'lose':null);
 const blocked=paused||won||!!limits.lost;
 return <GameScreen theme={theme} active={playing}>
  {!playing?<SceneSettings setup={setup} start={()=>launch(true)}/>:<>
   <GameToolbar task={domino&&!labels.length?title:title+' · '+selected} tip={task} pause={<IconButton size="toolbar" label="Пауза" icon="Pause" disabled={blocked} onClick={()=>setPaused(true)}/>}
    status={<>{domino&&table&&<span className="domino-score" title="Ход и остаток костяшек">{setup.computer?(table.turn?'Ход соперника':'Твой ход'):'Игрок '+(table.turn+1)} · {table.hands.map(h=>h.length).join(':')} · {table.stock.length}</span>}<span>{index} / {count}</span>{limits.status}</>}
    help={{...limits.help,quantity:blocked?undefined:{label:domino?"Партии":"Задания",value:count,min:index+1,max:20,change:setCount}}}/>
   <GameStage theme={theme} celebrate={won} overlay={blocked&&<GameDialog title={paused?'Пауза':limits.lost||(domino?(table?.winner===-1?'Ничья':!setup.computer?'Выиграл игрок '+((table?.winner??0)+1):table?.winner===0?'Ты выиграл!':'Выиграл соперник'):'Готово!')}
    description={domino?'Победы по игрокам · '+wins.join(' / '):'Выполнено заданий — '+index+' из '+count} stars={paused?undefined:limits.stars(domino?(setup.computer?wins[0]:Math.max(...wins)):index,count+errors)}
    onContinue={paused?()=>setPaused(false):undefined} onSettings={settings} onRepeat={()=>launch(false)} onNew={()=>launch(true)}/>}>
    {domino?<Domino key={Math.min(index,count-1)} computer={setup.computer} level={setup.level} table={table!} words={labels} blocked={blocked} mistake={id=>{playGameSound('wrong',theme);limits.mistake(1,index+'-'+id)}} change={next=>{
     playGameSound(next.line.length>table!.line.length&&(!setup.computer||!table!.turn)?'match':'move',theme);
     setTable(next);
     if(next.winner===undefined)return;
     setWins(prev=>prev.map((n,i)=>n+Number(next.winner===i)));
     setIndex(index+1);
     if(index+1<count)setTable(tables[index+1]);
    }}/>:<>{notice&&<div className="word-task" role="status">{notice}</div>}
    <WordBoard pictures={format==='images'} kind={kind} step={steps[Math.min(index,count-1)]} disabled={blocked} choose={(correct,id)=>{
     playGameSound(correct?'match':'wrong',theme);
     if(correct){setIndex(index+1);setNotice('')}
     else{limits.mistake(1,index+'-'+id);setErrors(n=>n+1);setNotice('Попробуй ещё раз')}
    }}/></>}
   </GameStage>
  </>}
 </GameScreen>;
}
