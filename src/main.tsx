import {makeDeck} from './model.ts';
import {RestoreSettings} from './gamePreferences.tsx';
import {CaptionText} from './visual/primitives/CaptionText.tsx';
import {BackMark,backColor} from './visual/primitives/BackMark.tsx';
import {RoundProgress,RoundTimer} from './visual/compositions/RoundStatus.tsx';
import {GameScreen,GameStage} from './design-system/GameShell.tsx';
import { surfaceForWord } from "./visual/primitives/cardSurface.ts";
import { FitCopy } from "./visual/primitives/FitCopy.tsx";
import { taskById } from "./task-registry.ts";
import { ExerciseFace } from "./ExerciseFace.tsx";
import { starsForScore } from "./result-score.ts";
import { PreviewNotice } from "./visual/compositions/PreviewNotice.tsx";
import { ModalWindow } from "./visual/compositions/ModalWindow.tsx";
import { IconButton } from "./visual/primitives/Buttons.tsx";
import { CardButton,CardSurface } from "./visual/primitives/Card.tsx";
import { FlipFaces } from "./visual/primitives/FlipFaces.tsx";
import { MemoryBoard } from "./visual/games/Boards.tsx";
import { WordSelectionBody } from "./WordPicker.tsx";
import { installGameAudio } from "./design-system/game-audio.ts";
import { GameDialog } from "./design-system/GameDialog.tsx";
import { readingLabel } from "./reading.ts";
import { LifeControls } from "./design-system/GameLimits.tsx";
import { memoryStars } from "./life-policy.ts";
import {isDerivedFormat} from './derived-formats.ts';
import {formatLabel} from './settings/format-registry.ts';
import { DerivedArtwork } from "./design-system/DerivedArtwork.tsx";
import { Matching } from "./Matching.tsx";
import { GameToolbar } from "./GameToolbar.tsx";
import {Maze} from './Maze.tsx';
import { Conveyor } from "./Conveyor.tsx";
import { Transformations } from "./Transformations.tsx";
import { Sorting } from "./Sorting.tsx";
import { Sudoku } from "./Sudoku.tsx";
import { Icon } from "./visual/primitives/Icon.tsx";
import React from "react";
import { CardArtwork } from "./CardArtwork.tsx";
import { createRoot } from "react-dom/client";
import { flip, removeLife } from "./model.ts";
import { MOTION } from "./design-system/motion.ts";
import { layoutRows } from "./learning.ts";
import './visual/index.css';
import {useMemoryController} from './game-controllers/MemoryController.tsx';
import {GameSettings} from './settings/GameSettings.tsx';
const PhaserMemoryPilot=React.lazy(()=>import('./phaser/PhaserMemoryPilot.tsx'));
function App(){
const controller=useMemoryController();
const {readPrefs,prefs,formatTime,lifeCount,setLifeCount,lifeMode,setLifeMode,stageRef,cameraRef,board,setBoard,requestedMode,setMode,captions,setCaptions,learning,setLearning,settingsOpen,setSettingsOpen,mode,derivedKind,gameRoot,deal,setDeal,soundOn,setSoundOn,roundPlan,rounds,setRounds,sessionStats,playSound,nextRound,words,loadError,filters,setFilters,pairs,setPairs,theme,setTheme,preview,setPreview,timed,setTimed,seconds,setSeconds,withLives,setWithLives,selectionOverride,setSelectionOverride,round,setRound,paused,setPaused,previewLeft,setPreviewLeft,showPicker,setShowPicker,chosen,setChosen,search,setSearch,message,setMessage,pairAnimating,setPairAnimating,matchedKey,undo,pausedRef,rawPool,rawManualPool,prepared,manualPool,pool,automaticSelection,overrideCurrent,selection,manual,cardCount,best,active,setFilter,launchMemory,start,shuffle,openPicker}=controller;

const [peek,setPeek]=React.useState<{key:string;open:string[]}|null>(null);
const savedLives=React.useRef<{deck:NonNullable<typeof round>['deck'];count:number}|null>(null);
React.useEffect(()=>{
 if(!peek)return;
 const timer=setTimeout(()=>setPeek(null),2000);
 return ()=>clearTimeout(timer);
},[peek]);
const extra=pool.filter(w=>!selection.some(x=>x.id===w.id)&&!round?.deck.some(c=>c.word.id===w.id));
const help=round?.phase==='playing'&&!paused&&!settingsOpen?{
 time:{value:round.remaining??0,change:(n:number)=>{setTimed(n>0);if(n)setSeconds(n);setRound({...round,remaining:n||null})}},
 hearts:{value:round.lives??0,change:(n:number)=>{undo.current=null;savedLives.current=null;setWithLives(n>0);if(n)setLifeCount(Math.ceil(n));setRound({...round,lives:n||null})}},
 quantity:roundPlan.count===1&&!pairAnimating&&round.open.length===0?{
  label:'Пары',value:round.deck.length/2,min:Math.max(3,round.matched.length+1),max:Math.min(10,round.deck.length/2+extra.length),
  change:(n:number)=>{
   const current=Array.from(new Map(round.deck.map(c=>[c.word.id,c.word])).values());
   const kept=current.filter(w=>round.matched.includes(w.id));
   const added=extra.slice(0,Math.max(0,n-current.length));
   const words=[...kept,...current.filter(w=>!round.matched.includes(w.id)).slice(0,n-kept.length),...added];
   const deck=round.deck.filter(c=>words.includes(c.word));
   for(const c of makeDeck(added,Math.random,mode))deck.splice(Math.floor(Math.random()*(deck.length+1)),0,c);
   roundPlan.updateCurrent(words);setPairs(n);setSelectionOverride({pool,pairs:n,rounds,words,manual});
   setRound({...round,deck});
  }
 }:undefined,
 peek:round.open.length<2&&!pairAnimating?{
  label:round.open.length?'Показать пару на 2 секунды':'Приоткрыть карточку на 2 секунды',
  show:()=>{
   const first=round.deck.find(c=>c.key===round.open[0]);
   const options=round.deck.filter(c=>!round.matched.includes(c.word.id)&&(!first||c.word.id===first.word.id&&c.key!==first.key));
   const card=options[Math.floor(Math.random()*options.length)];
   if(card)setPeek({key:card.key,open:round.open});
  }
 }:undefined,
 addTime:round.remaining!==null?()=>setRound(r=>r?.phase==='playing'&&r.remaining!==null?{...r,remaining:r.remaining+30}:r):undefined,
 lives:round.lives!==null||savedLives.current?.deck===round.deck?{enabled:round.lives!==null,toggle:()=>{
  if(round.lives!==null)savedLives.current={deck:round.deck,count:round.lives};
  const lives=round.lives===null?savedLives.current?.count??null:null;
  undo.current=null;
  setRound(r=>r?.phase==='playing'&&r.deck===round.deck?{...r,lives}:r);
 }}:undefined,
 captions:mode.startsWith('image-')||mode==='word-image'?{enabled:captions,toggle:()=>setCaptions(v=>!v)}:undefined
}:undefined;
return <GameScreen theme={theme} active={!!round&&!settingsOpen} ref={gameRoot}>
 {roundPlan.confirmation}<main><div className="v-workspace workspace">{settingsOpen&&<GameSettings game="memory" context={controller}/>}
 <section className={`v-play-area play-area ${round?.phase==='preview'?'previewing':''}`} aria-label="Игровое поле"><GameToolbar tip="Запомни, где лежат открытые карточки. Найди две карточки из одной пары." help={help} task={learning.mode==='exercise'?(taskById(learning.exercise?.task||'')?.title||'Упражнение'):learning.mode==='reading'?'Прочитай и найди пару':learning.mode==='math'?'Реши и найди пару':'Назови и найди пару'}
 pause={active?<IconButton size="toolbar" label={paused?'Продолжить':'Пауза'} className="icon-button toolbar-pause" onClick={()=>setPaused(!paused)} icon={paused?'Play':'Pause'}/>:undefined}
 sound={<IconButton size="toolbar" label={soundOn?'Выключить звуковые эффекты':'Включить звуковые эффекты'} icon={soundOn?'Sound':'SoundOff'} className="icon-button"  aria-pressed={soundOn} onClick={()=>setSoundOn(!soundOn)}/>}
 hint={mode.startsWith('image-')||mode==='word-image'?<IconButton size="toolbar" label={captions?"Скрыть подписи к картинкам":"Показать подписи к картинкам"} icon="RoundCaptions" className="icon-button zg-caption-toggle"  title="Подписи к картинкам" aria-pressed={captions} onClick={()=>setCaptions(value=>!value)}/>:null}
 fullscreen={<IconButton size="toolbar" label="Полный экран" icon="Sight" className="icon-button"  onClick={async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await gameRoot.current?.requestFullscreen()}catch{setMessage('Полный экран недоступен в этом окне браузера.')}}}/>}
 status={<><RoundProgress value={round?.matched.length||0} total={round?round.deck.length/2:pairs} label="Пары"/>{round&&(round.remaining===null?<span className="toolbar-session-progress">{formatTime(round.elapsed)}</span>:<RoundTimer remaining={round.remaining} elapsed={round.elapsed}/>)}{round?.lives!==null&&round?.lives!==undefined&&<LifeControls maximum={lifeCount} lives={round.lives} mode={lifeMode} disabled={paused||round.phase!=='playing'} onSpend={()=>{undo.current={lives:round.lives!,manualPenalties:round.manualPenalties||0};setRound(removeLife(round))}} onUndo={()=>{if(undo.current!==null&&round.phase!=='won'&&round.remaining!==0){setRound({...round,lives:undo.current.lives,manualPenalties:undo.current.manualPenalties,phase:'playing'});undo.current=null}}}/>} </>}
 />
 {round?.phase==='preview'&&<PreviewNotice className="preview-banner" seconds={previewLeft} onStart={()=>{setPreviewLeft(0);setRound(current=>current?{...current,phase:'playing'}:current)}}/>}<GameStage runtime={round?controller.runtime:undefined} theme={theme} ref={stageRef} cameraRef={cameraRef} overlay={round&&<>{paused&&active&&<GameDialog title="Небольшая пауза" description={message||'Карточки и время подождут.'} onContinue={()=>{setPaused(false);setMessage('')}} onSettings={()=>{setRound(null);setSettingsOpen(true);setPaused(false);setMessage('')}}/>}{((round.phase==='won'&&roundPlan.isLast&&!pairAnimating)||round.phase==='lost')&&<GameDialog stars={memoryStars(sessionStats.current.matched+round.matched.length,selection.length,sessionStats.current.excess+(round.excess||0),sessionStats.current.manual+(round.manualPenalties||0))} title={round.phase==='won'?'Все пары нашлись!':round.remaining===0?'Время закончилось':'Жизни закончились'} description={`${sessionStats.current.matched+round.matched.length} из ${selection.length} пар · ${sessionStats.current.turns+round.turns} ходов · ${formatTime(sessionStats.current.elapsed+round.elapsed)}`} onNew={controller.fresh} onRepeat={()=>roundPlan.repeat(launchMemory)} onSettings={()=>{setRound(null);setSettingsOpen(true)}}/>}</>} celebrate={round?.phase==='won'&&roundPlan.isLast} className="zg-memory-stage">{!round?<div className="v-welcome welcome"><div className="v-sample-cards sample-cards" aria-hidden="true"><CardSurface>роза</CardSurface><CardSurface back className="back"><Icon name="Star"/></CardSurface><CardSurface>роза</CardSurface></div><p className="eyebrow">МАЛЕНЬКИЕ ОТКРЫТИЯ, ПАРА ЗА ПАРОЙ</p><h2>Что прячется<br/>на обороте?</h2><p>Найдите две одинаковые карточки.<br/>Каждое открытое слово произнесите вслух.</p><button className="v-control-button v-button v-button--primary primary" onClick={()=>start()} disabled={selection.length!==pairs*rounds||!!loadError}>Давайте играть <Icon name="RightArrow1"/></button></div>:<><MemoryBoard columns={best.cols} cardWidth={best.width} key={deal} className={`cards dealt count-${round.deck.length}`} style={{'--columns':best.cols,'--card-width':best.width+'px'} as React.CSSProperties}>{round.deck.map((c,i)=>{const found=round.matched.includes(c.word.id),visible=round.phase==='preview'||(peek?.open===round.open&&peek.key===c.key&&!paused)||found||round.open.includes(c.key);const cols=best.cols,rows=layoutRows(round.deck.length,cols);let offset=0,rowIndex=0;while(i>=offset+rows[rowIndex])offset+=rows[rowIndex++];const col=i-offset;return <CardButton framed={false} entering={!found} feedback={found?"matched":round.open.length===2&&round.open.includes(c.key)?"wrong":"idle"} style={{gridColumn:(cols-rows[rowIndex])+col*2+1+' / span 2',gridRow:rowIndex+1,'--zg-deal-delay':found?'0ms':i*MOTION.dealStaggerMs/Math.max(1,round.deck.length-1)+'ms'} as React.CSSProperties} key={c.key} data-card-key={c.key} data-peek={peek?.open===round.open&&peek.key===c.key&&!paused||undefined} data-face={c.face} className={`card ${round.open.length===2&&round.open.includes(c.key)?'mismatch':''} ${visible?'flipped':''} ${found?'found':''}`} disabled={pairAnimating||paused||round.phase!=='playing'||found||round.open.includes(c.key)||round.open.length===2} aria-label={visible?`${isDerivedFormat(c.face)?formatLabel(c.face):c.word.label}${found?', пара найдена':''}`:`Открыть карточку ${i+1}`} onClick={()=>controller.runtime.dispatch?.(()=>{let next=flip(round,c.key);if(next.matched.length>round.matched.length)setPairAnimating(true);if(next.lives!==round.lives&&round.lives!==null)undo.current={lives:round.lives!,manualPenalties:round.manualPenalties||0};playSound(next.matched.length>round.matched.length?'match':next.open.length===2?'wrong':'flip');setRound(next)})}><FlipFaces surface="picture" revealed={visible} backColor={controller.backStyle==='colors'?backColor(i):undefined} back={controller.backStyle==='numbers'?<FitCopy game nowrap>{i+1}</FitCopy>:controller.backStyle==='shapes'?<BackMark index={i}/>:null} front={<>{c.word.exercise?<ExerciseFace word={c.word} answer={c.key.endsWith(':1')}/>:c.face!=='word'?<span className={`v-picture-face picture-face ${c.face==='image'&&captions?'with-caption':''}`}>{isDerivedFormat(c.face)?<DerivedArtwork image={c.image!} kind={c.face}/>:<CardArtwork image={c.image!} label={c.word.label}/>}{c.face==='image'&&captions&&<small><CaptionText>{readingLabel(c.word.label,learning)}</CaptionText></small>}</span>:<FitCopy game>{readingLabel(c.word.answer&&c.key.endsWith(':1')?c.word.answer:c.word.label,learning)}</FitCopy>}</>}/></CardButton>})}</MemoryBoard></>}
 </GameStage></section></div>
 {loadError&&<p role="alert">{loadError}</p>}</main>
 {showPicker&&<ModalWindow className="modal word-selection-dialog" label="Карточки" onDismiss={()=>setShowPicker(false)}><WordSelectionBody words={manualPool} selected={chosen} onChange={setChosen} search={search} setSearch={setSearch} max={pairs*rounds} eligibleIds={pool.map(w=>w.id)} disabled={chosen.length!==pairs*rounds} onCancel={()=>setShowPicker(false)} onConfirm={()=>{if(derivedKind){prepared.select(chosen);setShowPicker(false);return;}setSelectionOverride({pool,pairs,rounds,words:chosen.map(id=>manualPool.find(w=>w.id===id)!),manual:true});window.dispatchEvent(new CustomEvent('zg:manual-word-selection',{detail:{ids:chosen}}));setShowPicker(false)}}/></ModalWindow>}
</GameScreen>;
}
const WordGame=React.lazy(()=>import('./phaser/WordGame.tsx'));
const route=new URLSearchParams(location.search).get('game');
(installGameAudio(),createRoot(document.getElementById('root')!)).render(<RestoreSettings>{route==="domino"||route==="odd"||route==="eye"?<React.Suspense fallback={<p>Загрузка…</p>}><WordGame kind={route}/></React.Suspense>:new URLSearchParams(location.search).get('game')==='phaser-preview'?<React.Suspense fallback={<p>Загрузка игровой сцены…</p>}><PhaserMemoryPilot/></React.Suspense>:new URLSearchParams(location.search).get('game')==='maze'?<Maze/>:new URLSearchParams(location.search).get('game')==='matching'?<Matching/>:new URLSearchParams(location.search).get('game')==='conveyor'?<Conveyor/>:new URLSearchParams(location.search).get('game')==='transformations'?<Transformations/>:new URLSearchParams(location.search).get('game')==='sorting'?<Sorting/>:new URLSearchParams(location.search).get('game')==='sudoku'?<Sudoku/>:<App/>}</RestoreSettings>);

