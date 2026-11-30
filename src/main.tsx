import { surfaceForWord } from "./visual/primitives/cardSurface.ts";
import { FitCopy } from "./visual/primitives/FitCopy.tsx";
import { taskById } from "./task-registry.ts";
import { ExerciseFace } from "./ExerciseFace.tsx";
import { starsForScore } from "./result-score.ts";
import { PreviewNotice } from "./visual/compositions/PreviewNotice.tsx";
import { ModalWindow } from "./visual/compositions/ModalWindow.tsx";
import { visualThemeVars } from "./visual/foundation/visualThemeVars.ts";
import { SceneCamera } from "./visual/compositions/SceneCamera.tsx";
import { TimeBar } from "./visual/primitives/TimeBar.tsx";
import { IconButton } from "./visual/primitives/Buttons.tsx";
import { CardButton } from "./visual/primitives/Card.tsx";
import { FlipFaces } from "./visual/primitives/FlipFaces.tsx";
import { MemoryBoard } from "./visual/games/Boards.tsx";
import { WordSelectionBody } from "./WordPicker.tsx";
import { installGameAudio } from "./design-system/game-audio.ts";
import { GameDialog } from "./design-system/GameDialog.tsx";
import { readingLabel } from "./reading.ts";
import { LifeControls } from "./design-system/GameLimits.tsx";
import { automaticLives } from "./life-policy.ts";
import { DerivedArtwork } from "./design-system/DerivedArtwork.tsx";
import { Matching } from "./Matching.tsx";
import { GameToolbar } from "./GameToolbar.tsx";
import { Conveyor } from "./Conveyor.tsx";
import { Transformations } from "./Transformations.tsx";
import { Sorting } from "./Sorting.tsx";
import { Icon } from "./visual/primitives/Icon.tsx";
import { Scenery } from "./design-system/Scenery.tsx";
import React from "react";
import { CardArtwork } from "./CardArtwork.tsx";
import { createRoot } from "react-dom/client";
import { flip, removeLife } from "./model.ts";
import { themeAttributes } from "./design-system/themes.ts";
import { MOTION } from "./design-system/motion.ts";
import { layoutRows } from "./learning.ts";
import './visual/index.css';
import {useMemoryController} from './game-controllers/MemoryController.tsx';
import {GameSettings} from './settings/GameSettings.tsx';
function App(){
const controller=useMemoryController();
const {readPrefs,prefs,formatTime,lifeCount,setLifeCount,lifeMode,setLifeMode,stageRef,cameraRef,board,setBoard,requestedMode,setMode,captions,setCaptions,learning,setLearning,settingsOpen,setSettingsOpen,mode,derivedKind,gameRoot,deal,setDeal,soundOn,setSoundOn,roundPlan,rounds,setRounds,sessionStats,playSound,nextRound,words,loadError,filters,setFilters,pairs,setPairs,theme,setTheme,preview,setPreview,timed,setTimed,seconds,setSeconds,withLives,setWithLives,selectionOverride,setSelectionOverride,round,setRound,paused,setPaused,previewLeft,setPreviewLeft,showPicker,setShowPicker,chosen,setChosen,search,setSearch,message,setMessage,pairAnimating,setPairAnimating,matchedKey,undo,pausedRef,rawPool,rawManualPool,prepared,manualPool,pool,automaticSelection,overrideCurrent,selection,manual,cardCount,best,active,setFilter,launchMemory,start,shuffle,openPicker}=controller;

return <div ref={gameRoot} className={`app v-root v-game-screen ${theme} ${round&&!settingsOpen?'game-active':''}`} style={visualThemeVars(theme,import.meta.env.BASE_URL)} {...themeAttributes(theme)}>
 {roundPlan.confirmation}<main><div className="v-workspace workspace">{settingsOpen&&<GameSettings game="memory" context={controller}/>}
 <section className={`v-play-area play-area ${round?.phase==='preview'?'previewing':''}`} aria-label="Игровое поле"><GameToolbar task={learning.mode==='exercise'?(taskById(learning.exercise?.task||'')?.title||'Упражнение'):learning.mode==='reading'?'Прочитай и найди пару':learning.mode==='math'?'Реши и найди пару':'Назови и найди пару'}
 pause={active?<IconButton size="toolbar" label={paused?'Продолжить':'Пауза'} className="icon-button toolbar-pause" onClick={()=>setPaused(!paused)} icon={paused?'Play':'Pause'}/>:undefined}
 sound={<IconButton size="toolbar" label={soundOn?'Выключить звуковые эффекты':'Включить звуковые эффекты'} icon={soundOn?'Sound':'SoundOff'} className="icon-button"  aria-pressed={soundOn} onClick={()=>setSoundOn(!soundOn)}/>}
 hint={mode.startsWith('image-')||mode==='word-image'?<IconButton size="toolbar" label={captions?"Скрыть подписи к картинкам":"Показать подписи к картинкам"} icon="Question" className="icon-button zg-caption-toggle"  title="Подписи к картинкам" aria-pressed={captions} onClick={()=>setCaptions(value=>!value)}/>:null}
 fullscreen={<IconButton size="toolbar" label="Полный экран" icon="Sight" className="icon-button"  onClick={async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await gameRoot.current?.requestFullscreen()}catch{setMessage('Полный экран недоступен в этом окне браузера.')}}}/>}
 status={<><span><span className="v-counter-label">Пары </span><b>{round?.matched.length||0}/{round?round.deck.length/2:pairs}</b></span>{round&&<span className={round.remaining===null?'toolbar-session-progress':'toolbar-timer'}><span className="v-counter-label">{round.remaining===null?'Время':'Осталось'} </span><b>{formatTime(round.remaining??round.elapsed)}</b></span>}{round?.lives!==null&&round?.lives!==undefined&&<LifeControls maximum={lifeCount} lives={round.lives} mode={lifeMode} disabled={paused||round.phase!=='playing'} onSpend={()=>{undo.current=round.lives;setRound(removeLife(round))}} onUndo={()=>{if(undo.current!==null&&round.phase!=='won'&&round.remaining!==0){setRound({...round,lives:undo.current,phase:'playing'});undo.current=null}}}/>} </>}
 />
 {round?.phase==='preview'&&<PreviewNotice className="preview-banner" seconds={previewLeft} onStart={()=>{setPreviewLeft(0);setRound(current=>current?{...current,phase:'playing'}:current)}}/>}{round?.remaining!==null&&round?.remaining!==undefined&&<TimeBar value={round.remaining} maximum={seconds}/>}<div className="v-live-stage stage zg-memory-stage" ref={stageRef}><SceneCamera className="zg-scene-camera" ref={cameraRef}><Scenery theme={theme} celebrate={round?.phase==='won'&&roundPlan.isLast}/>{!round?<div className="v-welcome welcome"><div className="v-sample-cards sample-cards" aria-hidden="true"><div>роза</div><div className="back"><Icon name="Star"/></div><div>роза</div></div><p className="eyebrow">МАЛЕНЬКИЕ ОТКРЫТИЯ, ПАРА ЗА ПАРОЙ</p><h2>Что прячется<br/>на обороте?</h2><p>Найдите две одинаковые карточки.<br/>Каждое открытое слово произнесите вслух.</p><button className="v-control-button v-button v-button--primary primary" onClick={()=>start()} disabled={selection.length!==pairs*rounds||!!loadError}>Давайте играть <Icon name="RightArrow1"/></button></div>:<><MemoryBoard columns={best.cols} cardWidth={best.width} key={deal} className={`cards dealt count-${round.deck.length}`} style={{'--columns':best.cols,'--card-width':best.width+'px'} as React.CSSProperties}>{round.deck.map((c,i)=>{const found=round.matched.includes(c.word.id),visible=round.phase==='preview'||found||round.open.includes(c.key);const cols=best.cols,rows=layoutRows(round.deck.length,cols);let offset=0,rowIndex=0;while(i>=offset+rows[rowIndex])offset+=rows[rowIndex++];const col=i-offset;return <CardButton entering={!found} feedback={found?"matched":round.open.length===2&&round.open.includes(c.key)?"wrong":"idle"} style={{gridColumn:(cols-rows[rowIndex])+col*2+1+' / span 2',gridRow:rowIndex+1,'--zg-deal-delay':found?'0ms':i*MOTION.dealStaggerMs/Math.max(1,round.deck.length-1)+'ms'} as React.CSSProperties} key={c.key} data-card-key={c.key} data-face={c.face} className={`card ${round.open.length===2&&round.open.includes(c.key)?'mismatch':''} ${visible?'flipped':''} ${found?'found':''}`} disabled={pairAnimating||paused||round.phase!=='playing'||found||round.open.includes(c.key)||round.open.length===2} aria-label={visible?`${c.face==='outline'?'Контур':c.face==='silhouette'?'Силуэт':c.word.label}${found?', пара найдена':''}`:`Открыть карточку ${i+1}`} onClick={()=>{let next=flip(round,c.key);if(next.matched.length>round.matched.length)setPairAnimating(true);if(next.open.length===2&&next.turns>round.turns&&automaticLives(lifeMode)){undo.current=next.lives;next=removeLife(next);}playSound(next.matched.length>round.matched.length?'match':next.open.length===2?'wrong':'flip');setRound(next)}}><FlipFaces surface={surfaceForWord(c.word,c.face!=='word',c.key.endsWith(':1'))} revealed={visible} back={<span>{i+1}</span>} front={<>{c.word.exercise?<ExerciseFace word={c.word} answer={c.key.endsWith(':1')}/>:c.face!=='word'?<span className={`v-picture-face picture-face ${c.face==='image'&&captions?'with-caption':''}`}>{c.face==='outline'||c.face==='silhouette'?<DerivedArtwork image={c.image!} outline={c.face==='outline'}/>:<CardArtwork image={c.image!} label={c.word.label}/>}{c.face==='image'&&captions&&<small>{readingLabel(c.word.label,learning)}</small>}</span>:<FitCopy game>{readingLabel(c.word.answer&&c.key.endsWith(':1')?c.word.answer:c.word.label,learning)}</FitCopy>}</>}/></CardButton>})}</MemoryBoard></>}</SceneCamera>{round&&<>{paused&&active&&<GameDialog title="Небольшая пауза" description={message||'Карточки и время подождут.'} onContinue={()=>{setPaused(false);setMessage('')}} onSettings={()=>{setRound(null);setSettingsOpen(true);setPaused(false);setMessage('')}}/>}{((round.phase==='won'&&roundPlan.isLast&&!pairAnimating)||round.phase==='lost')&&<GameDialog stars={round.lives!==null?starsForScore(round.lives,lifeCount):starsForScore(sessionStats.current.matched+round.matched.length,sessionStats.current.turns+round.turns)} title={round.phase==='won'?'Все пары нашлись!':round.remaining===0?'Время закончилось':'Жизни закончились'} description={`${sessionStats.current.matched+round.matched.length} из ${selection.length} пар · ${sessionStats.current.turns+round.turns} ходов · ${formatTime(sessionStats.current.elapsed+round.elapsed)}`} onRepeat={()=>roundPlan.repeat(launchMemory)} onSettings={()=>{setRound(null);setSettingsOpen(true)}}/>}</>}
 </div></section></div>
 {loadError&&<p role="alert">{loadError}</p>}</main>
 {showPicker&&<ModalWindow className="modal word-selection-dialog" label="Карточки" onDismiss={()=>setShowPicker(false)}><WordSelectionBody words={manualPool} selected={chosen} onChange={setChosen} search={search} setSearch={setSearch} max={pairs*rounds} eligibleIds={pool.map(w=>w.id)} disabled={chosen.length!==pairs*rounds} onCancel={()=>setShowPicker(false)} onConfirm={()=>{if(derivedKind){prepared.select(chosen);setShowPicker(false);return;}setSelectionOverride({pool,pairs,rounds,words:chosen.map(id=>manualPool.find(w=>w.id===id)!),manual:true});window.dispatchEvent(new CustomEvent('zg:manual-word-selection',{detail:{ids:chosen}}));setShowPicker(false)}}/></ModalWindow>}
</div>;
}
(installGameAudio(),createRoot(document.getElementById('root')!)).render(new URLSearchParams(location.search).get('game')==='matching'?<Matching/>:new URLSearchParams(location.search).get('game')==='conveyor'?<Conveyor/>:new URLSearchParams(location.search).get('game')==='transformations'?<Transformations/>:new URLSearchParams(location.search).get('game')==='sorting'?<Sorting/>:<App/>);
