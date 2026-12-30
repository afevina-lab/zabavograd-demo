import {SessionTime} from './visual/primitives/SessionTime.tsx';
import {CaptionText} from './visual/primitives/CaptionText.tsx';
import {RoundProgress,RoundTimer} from './visual/compositions/RoundStatus.tsx';
import {GameScreen,GameStage} from './design-system/GameShell.tsx';
import { surfaceForWord } from "./visual/primitives/cardSurface.ts";
import { FitCopy } from "./visual/primitives/FitCopy.tsx";
import { ExerciseFace, TaskDisplay } from "./ExerciseFace.tsx";
import {resolveExerciseFace} from "./settings/format-registry.ts";
import {displayText} from "./exercise-generator.ts";
import { sortingPlacedCardLimit } from "./visual/games/geometry.ts";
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
import React, {useCallback,useLayoutEffect} from "react";
import { initialLearning } from "./learning.ts";
import { groupTitle, groupSchemaDisplay, type SortItem } from "./sorting.ts";
import {useSortingController} from './game-controllers/SortingController.tsx';
import {GameSettings} from './settings/GameSettings.tsx';
export function Sorting(){
const controller=useSortingController();
const {roundPlan,words,loadError,actionError,setError,error,groups,setGroups,exclusions,setExclusions,theme,setTheme,categoryStep,setCategoryStep,pictures,setPictures,checkingMode,setCheckingMode,display,setDisplay,lifeCount,setLifeCount,timed,setTimed,seconds,setSeconds,withLives,setWithLives,remaining,lives,setLives,items,setItems,placements,setPlacements,selected,setSelected,wrong,setWrong,running,setRunning,paused,setPaused,result,setResult,sound,setSound,lifeMode,setLifeMode,instant,captions,setCaptions,previewOverride,setPreviewOverride,picker,setPicker,chosen,setChosen,search,setSearch,editName,setEditName,checking,setChecking,verdict,setVerdict,stars,setStars,score,setScore,drag,root,undo,clock,pools,preparation,previewItems,candidates,applyManual,audio,loadRound,start,place,check,remainingItems,layoutRef,visible,bankLayout,materialAspect}=controller;
const bankCardSize=bankLayout.grid.size;
const placedCardLimit=useCallback((width:number,height:number)=>sortingPlacedCardLimit(width,height,bankCardSize,materialAspect),[bankCardSize,materialAspect]);
function card(item:SortItem){const w=item.word,v=w.variants?.[0];return <CardButton surface={surfaceForWord(w,pictures&&!!v)} feedback={wrong.includes(w.id)||verdict[w.id]===false?"wrong":verdict[w.id]===true?"correct":"idle"} aria-pressed={selected===w.id} data-motion-id={w.id} data-palette-card data-palette-id={w.id} key={w.id} draggable={false} onPointerDownCapture={e=>drag.begin(e,'[data-sort-group]',target=>place(w.id,Number(target.dataset.sortGroup)),(source,x,y)=>controller.runtime.beginCardDrag?.(source,x,y)??{move(){},end(){}})} onClick={e=>{e.stopPropagation();if(drag.suppressClick())return;if(placements[w.id]!==undefined){setPlacements(p=>{const n={...p};delete n[w.id];return n})}else setSelected(w.id)}} disabled={paused||!!result||checking} aria-label={w.label} className={'sort-card '+(pictures&&captions?'has-caption ':'')+(selected===w.id?'chosen ':'')+(wrong.includes(w.id)?'sort-wrong':'')+(verdict[w.id]===true?' verdict-good':verdict[w.id]===false?' verdict-bad':'')}>{w.exercise?<ExerciseFace word={w}/>:pictures&&v?<CardArtwork image={v} label={w.label}/>:<FitCopy game>{readingLabel(w.label,groups[item.accepted[0]]?.learning||initialLearning)}</FitCopy>}{pictures&&captions&&<small><CaptionText>{readingLabel(w.label,groups[item.accepted[0]]?.learning||initialLearning)}</CaptionText></small>}</CardButton>}
useLayoutEffect(()=>{
 if(!running)return;
 let boardElement:HTMLDivElement|null|undefined;
 let cancelled=false;
 let removePalette:(()=>void)|undefined;
 let observeSlots:MutationObserver|undefined;
 const install=()=>{
  if(cancelled)return;
  boardElement=root.current?.querySelector<HTMLDivElement>('.v-sorting-board');
  if(!boardElement||!controller.runtime.placePalette){requestAnimationFrame(install);return;}
 observeSlots?.disconnect();
 removePalette?.();
 boardElement.dataset.phaserOwned='true';
 const buttons=Array.from(boardElement.querySelectorAll<HTMLButtonElement>('[data-palette-card],[data-palette-action]'));
 const byId=new Map(items.map(item=>[item.word.id,item]));
 const faces=buttons.map(button=>{
  if(button.hasAttribute('data-palette-action'))return {text:button.textContent?.trim()||'',action:true as const,material:true as const};
  const item=byId.get(button.dataset.paletteId||''),word=item?.word;
  const label=word?readingLabel(word.label,groups[item?.accepted[0]??0]?.learning||initialLearning):button.getAttribute('aria-label')||'';
  const display=resolveExerciseFace(word)?.display;
  return {text:display?displayText(display):label,image:!display&&pictures?word?.variants?.[0]:undefined,display,caption:pictures&&captions?label:undefined,material:true as const};
 });
 const panels=Array.from(boardElement.querySelectorAll<HTMLElement>('[data-sort-group]')).flatMap(element=>{
  const heading=element.querySelector<HTMLElement>('.v-sort-heading');
  return heading?[{element,heading,text:heading.title}]:[];
 });
 removePalette=controller.runtime.placePalette(boardElement,faces,panels);
 const board=boardElement;
 observeSlots=new MutationObserver(()=>{
  const current=Array.from(board.querySelectorAll<HTMLButtonElement>('[data-palette-card],[data-palette-action]'));
  if(current.length!==buttons.length||current.some((button,i)=>button!==buttons[i]))install();
 });
 observeSlots.observe(board,{childList:true,subtree:true});
 };
 install();
 return ()=>{cancelled=true;observeSlots?.disconnect();if(boardElement)boardElement.dataset.phaserOwned='';removePalette?.()};
},[controller.runtime,items,placements,selected,wrong,verdict,pictures,captions,groups,pools,instant,running,bankLayout.visibleCount]);
return <GameScreen theme={theme} active={running} ref={root}>{roundPlan.confirmation}<main>{!running?<GameSettings game="sorting" context={controller}/>:<section className="v-play-area play-area"><GameToolbar tip={'Сначала выбери одну карточку. Сравни её с названиями групп и найди подходящую.'} help={!paused&&!checking&&!result?{
 quantity:controller.quantity,
 time:{value:timed?remaining:0,change:(n:number)=>{setTimed(n>0);clock.setRemaining(n);if(n)setSeconds(n)}},
 hearts:{value:withLives?lives:0,change:(n:number)=>{controller.setFree(false);setWithLives(n>0);setLives(n);if(n)setLifeCount(Math.ceil(n));controller.undo.current=null}},
 addTime:timed?()=>clock.addTime(30):undefined,
 lives:controller.configuredLives?{enabled:withLives,toggle:()=>controller.setFree(v=>!v)}:undefined,
 captions:pictures?{enabled:captions,toggle:()=>setCaptions(v=>!v)}:undefined
 }:undefined} task={groups.some(g=>g.learning.mode==='exercise'||g.learning.mode==='math')?'Рассмотри и разложи по группам':pictures?'Назови и разложи по группам':'Прочитай и разложи по группам'}
 pause={<IconButton size="toolbar" label="Пауза" icon="Pause" className="icon-button toolbar-pause"  disabled={checking} onClick={()=>setPaused(!paused)}/>}
 sound={<IconButton size="toolbar" label="Звуки" icon={sound?'Sound':'SoundOff'} className="icon-button"  onClick={()=>setSound(!sound)}/>}
 hint={pictures?<IconButton size="toolbar" label={captions?'Скрыть подписи к картинкам':'Показать подписи к картинкам'} icon="RoundCaptions" className="icon-button zg-caption-toggle"  title="Подписи к картинкам" aria-pressed={captions} onClick={()=>setCaptions(value=>!value)}/>:null}
 fullscreen={<IconButton size="toolbar" label="Полный экран" icon="Sight" className="icon-button"  onClick={()=>document.fullscreenElement?document.exitFullscreen():root.current?.requestFullscreen()}/>}
 status={<><RoundProgress value={items.length-remainingItems.length} total={items.length}/>{timed?<RoundTimer remaining={remaining} elapsed={clock.elapsed}/>:<SessionTime seconds={clock.elapsed} className="toolbar-session-progress"/>}{withLives&&<LifeControls maximum={lifeCount} lives={lives} mode={lifeMode} disabled={paused||!!result||checking} onSpend={()=>{undo.current=lives;setLives(spendLives(lives))}} onUndo={()=>{if(undo.current!==null&&result!=='Все карточки на своих местах!'&&remaining>0){setLives(undo.current);undo.current=null;setResult('')}}}/>} </>}
 /><GameStage runtime={controller.runtime} theme={theme} phaserBackground celebrate={result==='Все карточки на своих местах!'} className="sorting-stage" overlay={<>{paused&&!result&&<GameDialog title="Небольшая пауза" description="Карточки и время подождут." onContinue={()=>setPaused(false)} onSettings={()=>setRunning(false)}/>}{result&&(roundPlan.isLast||withLives&&lives===0||timed&&remaining===0)&&<GameDialog stars={timed&&remaining===0||withLives&&lives===0?0:roundPlan.award} title={result} description={roundPlan.count===1&&score?score:undefined} onNew={controller.fresh} onRepeat={()=>roundPlan.repeat(loadRound)} onSettings={()=>setRunning(false)}/>}</>}><SortingLayout boardRef={layoutRef} style={{padding:bankLayout.boardPadding,'--v-sort-bank-height':bankLayout.bankHeight+'px'} as React.CSSProperties} bankStyle={{padding:bankLayout.bankPadding}} bankLabel="Выберите карточку, затем группу. Можно перетаскивать." bank={<>{<FittedGrid grid={bankLayout.grid} items={visible} label="Банк карточек" render={card}/>}</>} groups={<><FittedGrid runtime={controller.runtime} groups items={groups.map((g,i)=>({g,i}))} label="Группы" render={({g,i})=>{const placed=items.filter(x=>placements[x.word.id]===i),schema=groupSchemaDisplay(g,items.filter(x=>x.accepted.includes(i)).map(x=>x.word))??groupSchemaDisplay(g,pools[i]||[]);return <SortingGroup title={groupTitle(g)} headingContent={schema&&<TaskDisplay display={schema}/>} targetDisabled={!selected||paused||!!result||checking} onPlace={()=>{if(selected)place(selected,i)}} className={'sort-bin '+(selected&&!paused&&!checking&&!result?'drop-ready ':'')} key={i} data-sort-group={i} onClick={()=>selected&&place(selected,i)}><FittedGrid runtime={controller.runtime} align="start" aspectRatio={materialAspect} preferred={placedCardLimit} items={placed} label={groupTitle(g)} render={card}/></SortingGroup>}}/></>} actions={<> {!instant&&<button className="v-control-button v-button v-button--primary primary" data-palette-action disabled={!!remainingItems.length||paused||!!result||checking} onClick={check}>Проверить</button>}</>}/></GameStage></section>}{picker&&<ModalWindow className="modal word-selection-dialog" label="Карточки" onDismiss={()=>{setPicker(false);setError('')}}><WordSelectionBody words={candidates} selected={chosen} onChange={setChosen} search={search} setSearch={setSearch} max={groups.reduce((n,g)=>n+g.count,0)} disabled={chosen.length!==groups.reduce((n,g)=>n+g.count,0)} onConfirm={applyManual} onCancel={()=>{setPicker(false);setError('')}}/>{error&&<p role="status">{error}</p>}</ModalWindow>}</main></GameScreen>;
}


