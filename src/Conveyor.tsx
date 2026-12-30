import {useFreshRound} from './useFreshRound.tsx';
import {useLayoutEffect,useRef} from 'react';
import {mountScenePalette} from './phaser/mountScenePalette.ts';
import {readingFace} from './reading.ts';
import {resolveExerciseFace} from './settings/format-registry.ts';
import {displayText} from './exercise-generator.ts';
import {iconSource} from './visual/primitives/Icon.tsx';
import {MOTION} from './design-system/motion.ts';
import {ConveyorFace} from './ConveyorFace.tsx';
import {RoundProgress} from './visual/compositions/RoundStatus.tsx';
import {GameScreen,GameStage} from './design-system/GameShell.tsx';
import { surfaceForWord } from "./visual/primitives/cardSurface.ts";
import { exerciseRuleTitle } from "./task-registry.ts";
import { GameActions } from "./visual/compositions/GameActions.tsx";
import { AnswerButton } from "./visual/primitives/AnswerButton.tsx";
import { IconButton } from "./visual/primitives/Buttons.tsx";
import { ConveyorTrack } from "./visual/games/ConveyorTrack.tsx";
import { CardSurface } from "./visual/primitives/Card.tsx";
import { GameDialog } from "./design-system/GameDialog.tsx";
import { GameToolbar } from "./GameToolbar.tsx";
import {useConveyorController} from './game-controllers/ConveyorController.tsx';
import {GameSettings} from './settings/GameSettings.tsx';
export function Conveyor(){
const controller=useConveyorController();
const {trackRef,trackLayout}=controller;
const root=useRef<HTMLDivElement>(null);
const {words,error,theme,setTheme,learning,setLearning,filters,setFilters,task,setTask,mathKind,setMathKind,add,setAdd,subtract,setSubtract,multiply,setMultiply,divide,setDivide,includeZero,setIncludeZero,sound,setSound,captions,setCaptions,material,setMaterial,condition,setCondition,level,setLevel,count,setCount,max,setMax,deck,setDeck,state,setState,paused,setPaused,message,setMessage,limits,shuffleKey,setShuffleKey,manualIds,setManualIds,latest,syllableMode,universe,suitable,suitableIds,classifiedUniverse,positives,negatives,legal,preparation,loadRound,start,answer,active}=controller;
 const fresh=useFreshRound(
  ()=>{setManualIds(null);setShuffleKey(k=>k+1)},
  ()=>{if(controller.speechUnit&&preparation.error)setState(null);else start()},
  !!controller.speechUnit&&controller.poolBusy
 );


const running=!!state,showControls=!!state&&!state.finished&&!limits.lost;
useLayoutEffect(()=>{
 if(!running)return;
 const find=(selector:string)=>()=>root.current?.querySelector<HTMLElement>(selector);
 const detachTrack=mountScenePalette(controller.runtime,find('.conveyor-belt'),slot=>{
  const card=latest.current?.cards.find(item=>item.card.id===slot.dataset.paletteId)?.card;
  if(!card)return {text:'',material:true,static:true};
  const face=readingFace(card.textUnit?{text:card.text,unit:card.textUnit}:card.text,learning,card.word??card.selectionWord);
  const display=resolveExerciseFace(card.word)?.display;
  const image=!display&&material==='pictures'?card.word?.variants?.[0]:undefined;
  return {text:display?displayText(display):face.text,display:display??(image?undefined:face),image,caption:image&&captions?face.text:undefined,material:true,static:true};
 },board=>[{element:board,heading:board,text:'',field:true}]);
 return detachTrack;
},[running,controller.runtime,latest,learning,material,captions]);
useLayoutEffect(()=>{
 if(!showControls)return;
 return mountScenePalette(controller.runtime,()=>root.current?.querySelector<HTMLElement>('.conveyor-answer'),slot=>({text:slot.dataset.answer==='positive'?'✓':'×',action:true,icon:iconSource(slot.dataset.answer==='positive'?'Check':'X')}));
},[showControls,controller.runtime]);
return <GameScreen theme={theme} active={!!state} ref={root}><main>
 {!state?<GameSettings game="conveyor" context={controller}/>:<section className="v-play-area play-area"><GameToolbar tip={condition==='math'?'Сначала посчитай сам, затем сравни с ответом на карточке.':'Рассмотри одну карточку. Если она подходит к заданию, выбери галочку. Если нет, выбери крестик.'} help={!paused&&!state.finished&&!limits.lost?{...limits.help,quantity:controller.quantity,
 speed:{slow:controller.slow,toggle:()=>controller.setSlow(v=>!v)},
 captions:learning.mode!=='exercise'&&material==='pictures'?{enabled:captions,toggle:()=>setCaptions(v=>!v)}:undefined}:undefined} task={learning.mode==='exercise'?exerciseRuleTitle(learning.exercise):condition==='correct'?'Назови верно':condition==='math'?'Проверь равенство':learning.mode==='reading'?'Прочитай':condition==='material'?(deck[0]?.targetSound?'Найди звук '+deck[0].targetSound.toUpperCase():'Подходит к заданию?'):'Назови верно'}
 pause={<IconButton size="toolbar" label={paused?'Продолжить':'Пауза'} icon={paused?'Play':'Pause'} className="icon-button toolbar-pause"  onClick={()=>setPaused(v=>!v)}/>}
 sound={<IconButton size="toolbar" label={sound?'Выключить звук':'Включить звук'} icon={sound?'Sound':'SoundOff'} className="icon-button"  onClick={()=>setSound(v=>!v)}/>}
 hint={learning.mode!=='exercise'&&material==='pictures'?<IconButton size="toolbar" icon="RoundCaptions" className="zg-caption-toggle" label={captions?'Скрыть подписи':'Показать подписи'} aria-pressed={captions} onClick={()=>setCaptions(v=>!v)}/>:undefined}
 fullscreen={<IconButton size="toolbar" label="Полный экран" icon="Sight" className="icon-button"  onClick={e=>{if(document.fullscreenElement)void document.exitFullscreen();else void e.currentTarget.closest('.app')?.requestFullscreen()}}/>}
 status={<><RoundProgress value={state.correct} total={deck.length}/>{limits.status}</>}
 /><GameStage runtime={controller.runtime} theme={theme} phaserBackground className="conveyor-stage" overlay={(paused||state.finished||limits.lost)&&<GameDialog stars={limits.lost||state.finished?limits.stars(state.correct,deck.length):undefined} onNew={fresh} onRepeat={()=>loadRound([...deck])} title={limits.lost||(state.finished?'Игра завершена':'Пауза')} onContinue={paused&&!state.finished&&!limits.lost?()=>setPaused(false):undefined} onSettings={()=>{setState(null);latest.current=null}}/>}><ConveyorTrack ref={trackRef} className="v-conveyor-track conveyor-belt" aria-label="Движение слева направо">{trackLayout&&state.cards.map(item=><CardSurface surface={item.card.word?surfaceForWord(item.card.word,material==='pictures'):'programmatic'} data-content={material} data-palette-card data-palette-id={item.card.id} data-palette-moving data-scene-card-moving data-palette-feedback={Math.min(1,(item.feedbackLeft||0)*1000/MOTION.conveyorFeedbackMs)} feedback={item.answered?(item.correct?"correct":"wrong"):"idle"} className={'v-conveyor-card conveyor-card '+(material!=='pictures'?'text-card ':'')+(item===active?'is-current':'')+(item.answered?(item.correct?' conveyor-correct':' conveyor-wrong'):'')} key={item.card.id} style={trackLayout.cardAt(item.position)}><ConveyorFace card={item.card} learning={learning} material={material} captions={captions}/></CardSurface>)}</ConveyorTrack>{!state.finished&&!limits.lost&&<GameActions className="conveyor-answer"><AnswerButton data-palette-action answer="positive" className="icon-button answer-yes" label="Да, подходит или верно" disabled={!active||paused} onClick={()=>answer(true)}/><AnswerButton data-palette-action answer="negative" className="icon-button answer-no" label="Нет, не подходит или неверно" disabled={!active||paused} onClick={()=>answer(false)}/></GameActions>}</GameStage></section>}
 </main></GameScreen>;
}


