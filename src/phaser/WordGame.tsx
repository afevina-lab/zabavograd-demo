import {Domino} from './Domino.tsx';
import {deal,type Table} from './domino.ts';
import {useMemo,useState} from 'react';
import {useLibrary} from '../useLibrary.ts';
import {useSetting} from '../gamePreferences.tsx';
import {useTheme} from '../design-system/useTheme.ts';
import {GameScreen,GameStage} from '../design-system/GameShell.tsx';
import {GameDialog} from '../design-system/GameDialog.tsx';
import {useGameLimits} from '../design-system/GameLimits.tsx';
import {GameToolbar} from '../GameToolbar.tsx';
import {GameSelect} from '../GameSelect.tsx';
import {QuantitySlider} from '../QuantitySlider.tsx';
import {Button,IconButton} from '../visual/primitives/Buttons.tsx';
import {canSelectAutomatically} from '../material-policy.ts';
import {WordBoard} from './WordScene.tsx';
import {games,generate,type Kind,type Step} from './wordRounds.ts';
import './words.css';

export default function WordGame({kind}:{kind:Kind}){
 const [theme]=useTheme(),{words,error}=useLibrary();
 const [topic,setTopic]=useSetting('topic',''),[size,setSize]=useSetting('size',4),[count,setCount]=useSetting('count',kind==='domino'?1:6);
 const [steps,setSteps]=useState<Step[]>([]),[index,setIndex]=useState(0),[paused,setPaused]=useState(false);
 const [errors,setErrors]=useState(0),[notice,setNotice]=useState('');
 const domino=kind==='domino';
 const [faces,setFaces]=useSetting('faces','dots');
 const [tables,setTables]=useState<Table[]>([]),[table,setTable]=useState<Table>(),[labels,setLabels]=useState<string[]>([]);
 const [wins,setWins]=useState(0);
 const playing=domino?!!table:steps.length>0,won=playing&&index>=count;
 const limits=useGameLimits(playing&&!won,paused);
 const [pictures,setPictures]=useSetting('pictures',false);
 const all=useMemo(()=>Array.from(new Map(words.filter(w=>(!pictures||w.variants?.[0]?.src)&&w.topic?.includes('/')&&canSelectAutomatically(w)&&!w.formOf&&!w.aliasOf)
  .map(w=>[w.label.toLowerCase().replaceAll('ё','е'),w])).values()),[words,pictures]);
 const topics=useMemo(()=>{
  const counts=new Map<string,number>();
  for(const w of all)counts.set(w.topic!,(counts.get(w.topic!)||0)+1);
  return [...counts.keys()].filter(t=>counts.get(t)!>=(kind==='odd'?size-1:7)).sort((a,b)=>a.localeCompare(b,'ru'));
 },[all,kind,size]);
 const selected=topics.includes(topic)?topic:topics[0];
 const pool=all.filter(w=>w.topic===selected);
 const [name,tip]=games[kind];
 const title=kind==='odd'?['Третий лишний','Четвёртый лишний','Пятый лишний'][size-3]:name;
 const task=kind==='odd'?tip.replace('слово',pictures?'изображение':'слово')+' '+(selected||'').split('/').pop():tip;
 function launch(fresh:boolean){
  if(domino){
   const series=fresh?Array.from({length:20},()=>deal()):tables;
   setTables(series);setTable(series[0]);setWins(0);
   if(fresh)setLabels(faces==='dots'?[]:pool.map(w=>({w,key:Math.random()})).sort((a,b)=>a.key-b.key).slice(0,7).map(x=>x.w.label));
  }else if(fresh){
   const outside=all.filter(w=>w.topic!.split('/')[0]!==selected.split('/')[0]&&!w.categories?.includes(selected));
   setSteps(generate(kind,pool,outside,size));
  }
  setNotice('');setIndex(0);setErrors(0);setPaused(false);limits.reset();
 }
 const settings=()=>{setTable(undefined);setSteps([]);setPaused(false)};
 const blocked=paused||won||!!limits.lost;
 return <GameScreen theme={theme} active={playing}>
  {!playing?<section className="word-setup v-surface--panel">
   <a href="./home.html">← Все игры</a>
   <h1>{title}</h1><p>{tip}</p>
   {kind==='odd'&&<GameSelect label="Вариант" value={String(size)} onChange={v=>setSize(Number(v))}>
    <option value="3">Третий лишний</option><option value="4">Четвёртый лишний</option><option value="5">Пятый лишний</option>
   </GameSelect>}
   {!domino&&<GameSelect label="Материал" value={pictures?'images':'words'} onChange={v=>setPictures(v==='images')}><option value="words">Слова</option><option value="images">Картинки</option></GameSelect>}
   {domino&&<GameSelect label="Костяшки" value={faces} onChange={setFaces}><option value="dots">Классические точки</option><option value="words">Слова по теме</option></GameSelect>}
   {(!domino||faces==='words')&&<GameSelect label="Тема" value={selected||''} onChange={setTopic}>{topics.map(t=><option key={t}>{t}</option>)}</GameSelect>}
   <QuantitySlider label={domino?"Количество партий":"Количество заданий"} value={count} min={1} max={20} onChange={setCount}/>
   {limits.settings}
   {error||(!selected&&<p>{words.length?'Нет подходящих слов':'Загружаем слова…'}</p>)}
   <Button tone="primary" disabled={!selected} onClick={()=>launch(true)}>Начать игру</Button>
  </section>:<>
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
    <WordBoard pictures={pictures} kind={kind} step={steps[Math.min(index,count-1)]} disabled={blocked} choose={(correct,id)=>{
     if(correct){setIndex(index+1);setNotice('')}
     else{limits.mistake(1,index+'-'+id);setErrors(n=>n+1);setNotice('Попробуй ещё раз')}
    }}/></>}
   </GameStage>
  </>}
 </GameScreen>;
}
