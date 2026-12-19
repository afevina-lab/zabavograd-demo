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
 const [wins,setWins]=useState(0);
 const [count,setCount]=useSetting('count',domino?1:6);
 const playing=domino?!!table:steps.length>0,won=playing&&index>=count;
 const limits=useGameLimits(playing&&!won,paused);
 const setup=useSceneSetup(kind,limits,count,setCount);
 const {theme,selected,title,task,format}=setup;
 function launch(fresh:boolean){
  const next=playing&&fresh?setup.prepare():setup;
  if(domino){
   const series=fresh?Array.from({length:20},()=>deal()):tables;
   setTables(series);setTable(series[0]);setWins(0);
   if(fresh)setLabels(next.faces);
  }else if(fresh)setSteps(next.preview);
  setNotice('');setIndex(0);setErrors(0);setPaused(false);limits.reset();
 }
 const settings=()=>{setTable(undefined);setSteps([]);setPaused(false)};
 const blocked=paused||won||!!limits.lost;
 return <GameScreen theme={theme} active={playing}>
  {!playing?<SceneSettings setup={setup} start={()=>launch(true)}/>:<>
   <GameToolbar task={domino&&!labels.length?title:title+' · '+selected} tip={task} pause={<IconButton size="toolbar" label="Пауза" icon="Pause" disabled={blocked} onClick={()=>setPaused(true)}/>}
    status={<><span>{index} / {count}</span>{limits.status}</>}
    help={{...limits.help,quantity:blocked?undefined:{label:domino?"Партии":"Задания",value:count,min:index+1,max:20,change:setCount}}}/>
   <GameStage theme={theme} celebrate={won} overlay={blocked&&<GameDialog title={paused?'Пауза':limits.lost||(domino?(table?.winner===0?'Ты выиграл!':table?.winner===2?'Ничья':'Выиграл соперник'):'Готово!')}
    description={domino?'Выиграно партий — '+wins+' из '+count:'Выполнено заданий — '+index+' из '+count} stars={paused?undefined:limits.stars(domino?wins:index,count+errors)}
    onContinue={paused?()=>setPaused(false):undefined} onSettings={settings} onRepeat={()=>launch(false)} onNew={()=>launch(true)}/>}>
    {domino?<Domino table={table!} words={labels} blocked={blocked} mistake={id=>limits.mistake(1,index+'-'+id)} change={next=>{
     setTable(next);
     if(next.winner===undefined)return;
     if(next.winner===0)setWins(wins+1);
     setIndex(index+1);
     if(index+1<count)setTable(tables[index+1]);
    }}/>:<><div className="word-task" aria-live="polite">{notice||task}</div>
    <WordBoard pictures={format==='images'} kind={kind} step={steps[Math.min(index,count-1)]} disabled={blocked} choose={(correct,id)=>{
     if(correct){setIndex(index+1);setNotice('')}
     else{limits.mistake(1,index+'-'+id);setErrors(n=>n+1);setNotice('Попробуй ещё раз')}
    }}/></>}
   </GameStage>
  </>}
 </GameScreen>;
}
