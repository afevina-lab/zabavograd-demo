import {useFreshRound} from './useFreshRound.tsx';
import {CaptionText} from './visual/primitives/CaptionText.tsx';
import {RoundProgress} from './visual/compositions/RoundStatus.tsx';
import {GameScreen,GameStage} from './design-system/GameShell.tsx';
import { surfaceForWord } from "./visual/primitives/cardSurface.ts";
import { FitCopy } from "./visual/primitives/FitCopy.tsx";
import { exerciseRuleTitle } from "./task-registry.ts";
import { ExerciseFace } from "./ExerciseFace.tsx";
import { GameActions } from "./visual/compositions/GameActions.tsx";
import { AnswerButton } from "./visual/primitives/AnswerButton.tsx";
import { IconButton } from "./visual/primitives/Buttons.tsx";
import { ConveyorTrack } from "./visual/games/ConveyorTrack.tsx";
import { CardSurface } from "./visual/primitives/Card.tsx";
import { GameDialog } from "./design-system/GameDialog.tsx";
import { readingLabel } from "./reading.ts";
import { GameToolbar } from "./GameToolbar.tsx";
import { CardArtwork } from "./CardArtwork.tsx";
import {useConveyorController} from './game-controllers/ConveyorController.tsx';
import {GameSettings} from './settings/GameSettings.tsx';
export function Conveyor(){
const controller=useConveyorController();
const {words,error,theme,setTheme,learning,setLearning,filters,setFilters,task,setTask,mathKind,setMathKind,add,setAdd,subtract,setSubtract,multiply,setMultiply,divide,setDivide,includeZero,setIncludeZero,sound,setSound,captions,setCaptions,material,setMaterial,condition,setCondition,level,setLevel,count,setCount,max,setMax,deck,setDeck,state,setState,paused,setPaused,message,setMessage,limits,shuffleKey,setShuffleKey,manualIds,setManualIds,latest,syllableMode,universe,suitable,suitableIds,classifiedUniverse,positives,negatives,legal,preparation,loadRound,start,answer,active}=controller;
 const fresh=useFreshRound(()=>{setManualIds(null);setShuffleKey(k=>k+1)},start,false);


return <GameScreen theme={theme} active={!!state} ><main>
 {!state?<GameSettings game="conveyor" context={controller}/>:<section className="v-play-area play-area"><GameToolbar tip={condition==='math'?'Сначала посчитай сам, затем сравни с ответом на карточке.':'Рассмотри одну карточку. Если она подходит к заданию, выбери галочку. Если нет, выбери крестик.'} help={!paused&&!state.finished&&!limits.lost?{...limits.help,quantity:controller.quantity,
 speed:{slow:controller.slow,toggle:()=>controller.setSlow(v=>!v)},
 captions:learning.mode!=='exercise'&&material==='pictures'?{enabled:captions,toggle:()=>setCaptions(v=>!v)}:undefined}:undefined} task={learning.mode==='exercise'?exerciseRuleTitle(learning.exercise):condition==='correct'?'Назови верно':condition==='math'?'Проверь равенство':learning.mode==='reading'?'Прочитай':condition==='material'?(deck[0]?.targetSound?'Найди звук '+deck[0].targetSound.toUpperCase():'Подходит к заданию?'):'Назови верно'}
 pause={<IconButton size="toolbar" label={paused?'Продолжить':'Пауза'} icon={paused?'Play':'Pause'} className="icon-button toolbar-pause"  onClick={()=>setPaused(v=>!v)}/>}
 sound={<IconButton size="toolbar" label={sound?'Выключить звук':'Включить звук'} icon={sound?'Sound':'SoundOff'} className="icon-button"  onClick={()=>setSound(v=>!v)}/>}
 hint={learning.mode!=='exercise'&&material==='pictures'?<IconButton size="toolbar" icon="RoundCaptions" className="zg-caption-toggle" label={captions?'Скрыть подписи':'Показать подписи'} aria-pressed={captions} onClick={()=>setCaptions(v=>!v)}/>:undefined}
 fullscreen={<IconButton size="toolbar" label="Полный экран" icon="Sight" className="icon-button"  onClick={e=>{if(document.fullscreenElement)void document.exitFullscreen();else void e.currentTarget.closest('.app')?.requestFullscreen()}}/>}
 status={<><RoundProgress value={state.correct} total={deck.length}/>{limits.status}</>}
 /><GameStage runtime={controller.runtime} theme={theme}  className="conveyor-stage">{(paused||state.finished||limits.lost)&&<GameDialog stars={limits.lost||state.finished?limits.stars(state.correct,deck.length):undefined} onNew={fresh} onRepeat={()=>loadRound([...deck])} title={limits.lost||(state.finished?'Игра завершена':'Пауза')} onContinue={paused&&!state.finished&&!limits.lost?()=>setPaused(false):undefined} onSettings={()=>{setState(null);latest.current=null}}/>}<ConveyorTrack className="conveyor-belt" aria-label="Движение слева направо">{state.cards.map(item=><CardSurface surface={item.card.word?surfaceForWord(item.card.word,material==='pictures'):'programmatic'} data-content={material} feedback={item.answered?(item.correct?"correct":"wrong"):"idle"} className={'v-conveyor-card conveyor-card '+(material!=='pictures'?'text-card ':'')+(item===active?'is-current':'')+(item.answered?(item.correct?' conveyor-correct':' conveyor-wrong'):'')} key={item.card.id} style={{left:item.position*100+'%','--v-card-letters':Math.max(1,item.card.text.length)} as React.CSSProperties}>{item.card.word?.exercise?<ExerciseFace word={item.card.word}/>:material==='pictures'&&item.card.word?.variants?.[0]?<><CardArtwork image={item.card.word.variants[0]} label={item.card.text}/>{captions&&<small><CaptionText>{readingLabel(item.card.text,learning)}</CaptionText></small>}</>:<FitCopy game nowrap>{readingLabel(item.card.text,learning)}</FitCopy>}</CardSurface>)}</ConveyorTrack>{!state.finished&&!limits.lost&&<GameActions className="conveyor-answer"><AnswerButton answer="positive" className="icon-button answer-yes" label="Да, подходит или верно" disabled={!active||paused} onClick={()=>answer(true)}/><AnswerButton answer="negative" className="icon-button answer-no" label="Нет, не подходит или неверно" disabled={!active||paused} onClick={()=>answer(false)}/></GameActions>}</GameStage></section>}
 </main></GameScreen>;
}


