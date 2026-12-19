import {CaptionText} from './visual/primitives/CaptionText.tsx';
import {RoundProgress,RoundTimer} from './visual/compositions/RoundStatus.tsx';
import {GameScreen,GameStage} from './design-system/GameShell.tsx';
import { surfaceForWord } from "./visual/primitives/cardSurface.ts";
import { FitCopy } from "./visual/primitives/FitCopy.tsx";
import { ExerciseFace } from "./ExerciseFace.tsx";
import { sortingGroupMetrics } from "./visual/games/geometry.ts";
import { FittedGrid } from "./visual/games/FittedGrid.tsx";
import { ModalWindow } from "./visual/compositions/ModalWindow.tsx";
import { SortingGroup } from "./visual/games/SortingGroup.tsx";
import { IconButton } from "./visual/primitives/Buttons.tsx";
import { SortingLayout } from "./visual/games/SortingLayout.tsx";
import { CardButton } from "./visual/primitives/Card.tsx";
import { WordSelectionBody } from "./WordPicker.tsx";
import { GameDialog } from "./design-system/GameDialog.tsx";
import { readingLabel } from "./reading.ts";
import { LifeControls } from "./design-system/GameLimits.tsx";
import { spendLives } from "./life-policy.ts";
import { GameToolbar } from "./GameToolbar.tsx";
import { CardArtwork } from "./CardArtwork.tsx";
import React from "react";
import { initialLearning } from "./learning.ts";
import { groupTitle, type SortItem } from "./sorting.ts";
import {useSortingController} from './game-controllers/SortingController.tsx';
import {GameSettings} from './settings/GameSettings.tsx';
export function Sorting(){
const controller=useSortingController();
const {roundPlan,words,loadError,actionError,setError,error,groups,setGroups,exclusions,setExclusions,theme,setTheme,categoryStep,setCategoryStep,pictures,setPictures,checkingMode,setCheckingMode,display,setDisplay,lifeCount,setLifeCount,timed,setTimed,seconds,setSeconds,withLives,setWithLives,remaining,setRemaining,lives,setLives,items,setItems,placements,setPlacements,selected,setSelected,wrong,setWrong,running,setRunning,paused,setPaused,result,setResult,sound,setSound,lifeMode,setLifeMode,instant,field,fieldSize,setFieldSize,captions,setCaptions,hoverGroup,setHoverGroup,previewOverride,setPreviewOverride,picker,setPicker,chosen,setChosen,search,setSearch,editName,setEditName,checking,setChecking,verdict,setVerdict,stars,setStars,score,setScore,drag,checkTimer,root,tray,undo,clock,pools,preparation,previewItems,candidates,applyManual,audio,loadRound,start,place,check,remainingItems,geometry,rowCapacity,visible,bankLayout}=controller;
function card(item:SortItem,index:number,total:number,width:number,size=geometry.card){const w=item.word,v=w.variants?.[0];return <CardButton surface={surfaceForWord(w,pictures&&!!v)} feedback={wrong.includes(w.id)||verdict[w.id]===false?"wrong":verdict[w.id]===true?"correct":"idle"} style={{width:size,height:size,'--v-sort-card-size':size+'px'} as React.CSSProperties} aria-pressed={selected===w.id} data-motion-id={w.id} key={w.id} draggable={false} onPointerDown={e=>drag.begin(e,'[data-sort-group]',target=>place(w.id,Number(target.dataset.sortGroup)))} onClick={e=>{e.stopPropagation();if(drag.suppressClick())return;if(placements[w.id]!==undefined){setPlacements(p=>{const n={...p};delete n[w.id];return n})}else setSelected(w.id)}} disabled={paused||!!result||checking} aria-label={w.label} className={'sort-card '+(pictures&&captions?'has-caption ':'')+(selected===w.id?'chosen ':'')+(wrong.includes(w.id)?'sort-wrong':'')+(verdict[w.id]===true?' verdict-good':verdict[w.id]===false?' verdict-bad':'')}>{w.exercise?<ExerciseFace word={w}/>:pictures&&v?<CardArtwork image={v} label={w.label}/>:<FitCopy game>{readingLabel(w.label,groups[item.accepted[0]]?.learning||initialLearning)}</FitCopy>}{pictures&&captions&&<small><CaptionText>{readingLabel(w.label,groups[item.accepted[0]]?.learning||initialLearning)}</CaptionText></small>}</CardButton>}
return <GameScreen theme={theme} active={running} ref={root}>{roundPlan.confirmation}<main>{!running?<GameSettings game="sorting" context={controller}/>:<section className="v-play-area play-area"><GameToolbar tip={'Сначала выбери одну карточку. Сравни её с названиями групп и найди подходящую.'} help={!paused&&!checking&&!result?{
 quantity:controller.quantity,
 time:{value:timed?remaining:0,change:(n:number)=>{setTimed(n>0);setRemaining(n);if(n)setSeconds(n)}},
 hearts:{value:withLives?lives:0,change:(n:number)=>{controller.setFree(false);setWithLives(n>0);setLives(n);if(n)setLifeCount(Math.ceil(n));controller.undo.current=null}},
 addTime:timed?()=>setRemaining(n=>n>0?n+30:0):undefined,
 lives:controller.configuredLives?{enabled:withLives,toggle:()=>controller.setFree(v=>!v)}:undefined,
 captions:pictures?{enabled:captions,toggle:()=>setCaptions(v=>!v)}:undefined
 }:undefined} task={groups.some(g=>g.learning.mode==='exercise'||g.learning.mode==='math')?'Рассмотри и разложи по группам':pictures?'Назови и разложи по группам':'Прочитай и разложи по группам'}
 pause={<IconButton size="toolbar" label="Пауза" icon="Pause" className="icon-button toolbar-pause"  disabled={checking} onClick={()=>setPaused(!paused)}/>}
 sound={<IconButton size="toolbar" label="Звуки" icon={sound?'Sound':'SoundOff'} className="icon-button"  onClick={()=>setSound(!sound)}/>}
 hint={pictures?<IconButton size="toolbar" label={captions?'Скрыть подписи к картинкам':'Показать подписи к картинкам'} icon="RoundCaptions" className="icon-button zg-caption-toggle"  title="Подписи к картинкам" aria-pressed={captions} onClick={()=>setCaptions(value=>!value)}/>:null}
 fullscreen={<IconButton size="toolbar" label="Полный экран" icon="Sight" className="icon-button"  onClick={()=>document.fullscreenElement?document.exitFullscreen():root.current?.requestFullscreen()}/>}
 status={<><RoundProgress value={items.length-remainingItems.length} total={items.length}/>{timed?<RoundTimer remaining={remaining} elapsed={clock.elapsed}/>:clock.status}{withLives&&<LifeControls maximum={lifeCount} lives={lives} mode={lifeMode} disabled={paused||!!result||checking} onSpend={()=>{undo.current=lives;setLives(spendLives(lives))}} onUndo={()=>{if(undo.current!==null&&result!=='Все карточки на своих местах!'&&remaining>0){setLives(undo.current);undo.current=null;setResult('')}}}/>} </>}
 /><GameStage runtime={controller.runtime} theme={theme} ref={field} celebrate={result==='Все карточки на своих местах!'} className="sorting-stage"><SortingLayout style={{'--v-sort-bank-height':bankLayout.rows*(bankLayout.size+bankLayout.gap)+8+'px','--sort-card-size':geometry.card+'px','--sort-placed-card-size':geometry.placedCard+'px','--sort-bin-columns':geometry.columns} as React.CSSProperties}  bankRef={tray} bankLabel="Выберите карточку, затем группу. Можно перетаскивать." bank={<>{<FittedGrid items={visible} label="Банк карточек" render={(item,i,total,width,size)=>card(item,i,total,width,size)}/>}</>} groups={<><FittedGrid groups items={groups.map((g,i)=>({g,i}))} label="Группы" render={({g,i},index,total,width,size,height)=><SortingGroup style={{height:sortingGroupMetrics(items.filter(x=>placements[x.word.id]===i).length,width,height,bankLayout.size).height}} title={groupTitle(g)} targetDisabled={!selected||paused||!!result||checking} onPlace={()=>{if(selected)place(selected,i)}} className={'sort-bin '+(selected&&!paused&&!checking&&!result?'drop-ready ':'')+(hoverGroup===i?'drop-hover':'')} key={i} data-sort-group={i} onClick={()=>selected&&place(selected,i)} onDragOver={e=>{e.preventDefault();setHoverGroup(i)}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setHoverGroup(null)}} onDrop={e=>{e.preventDefault();setHoverGroup(null);place(e.dataTransfer.getData('text/plain'),i)}}><FittedGrid align="start" preferred={sortingGroupMetrics(items.filter(x=>placements[x.word.id]===i).length,width,height,bankLayout.size).size} items={items.filter(x=>placements[x.word.id]===i)} label={groupTitle(g)} render={(item,j,total,width,size)=>card(item,j,total,width,size)}/></SortingGroup>}/></>} actions={<> {!instant&&<button className="v-control-button v-button v-button--primary primary" disabled={!!remainingItems.length||paused||!!result||checking} onClick={check}>Проверить</button>}</>}/>{paused&&!result&&<GameDialog title="Небольшая пауза" description="Карточки и время подождут." onContinue={()=>setPaused(false)} onSettings={()=>setRunning(false)}/>}{result&&(roundPlan.isLast||withLives&&lives===0||timed&&remaining===0)&&<GameDialog stars={timed&&remaining===0||withLives&&lives===0?0:roundPlan.award} title={result} description={roundPlan.count===1&&score?score:undefined} onNew={controller.fresh} onRepeat={()=>roundPlan.repeat(loadRound)} onSettings={()=>setRunning(false)}/>}</GameStage></section>}{picker&&<ModalWindow className="modal word-selection-dialog" label="Карточки" onDismiss={()=>{setPicker(false);setError('')}}><WordSelectionBody words={candidates} selected={chosen} onChange={setChosen} search={search} setSearch={setSearch} max={groups.reduce((n,g)=>n+g.count,0)} disabled={chosen.length!==groups.reduce((n,g)=>n+g.count,0)} onConfirm={applyManual} onCancel={()=>{setPicker(false);setError('')}}/>{error&&<p role="status">{error}</p>}</ModalWindow>}</main></GameScreen>;
}


