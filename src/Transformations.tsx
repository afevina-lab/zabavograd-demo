import { FitCopy } from "./visual/primitives/FitCopy.tsx";
import { taskById } from "./task-registry.ts";
import { ExerciseFace } from "./ExerciseFace.tsx";
import { visualThemeVars } from "./visual/foundation/visualThemeVars.ts";
import { GameActions, ActionGroup } from "./visual/compositions/GameActions.tsx";
import { AnswerButton } from "./visual/primitives/AnswerButton.tsx";
import { IconButton } from "./visual/primitives/Buttons.tsx";
import { playGameSound } from "./design-system/game-audio.ts";
import { GameDialog } from "./design-system/GameDialog.tsx";
import { readingLabel } from "./reading.ts";
import { GameToolbar } from "./GameToolbar.tsx";
import { Scenery } from "./design-system/Scenery.tsx";
import { themeAttributes } from "./design-system/themes.ts";
import { TransformationScene } from "./design-system/TransformationScene.tsx";
import { transformationAnswer } from "./transformations.ts";
import {useTransformationsController} from './game-controllers/TransformationsController.tsx';
import {GameSettings} from './settings/GameSettings.tsx';
export function Transformations(){
const controller=useTransformationsController();
const {theme,setTheme,mode,setMode,phase,setPhase,library,error,words,paused,setPaused,completed,setCompleted,errors,index,setIndex,started,setStarted,limits,learning,setLearning,filters,setFilters,count,setCount,manual,setManual,random,setRandom,session,setSession,candidates,shuffleKey,setShuffleKey,pool,activeWords,word,reset,loadRound,start,reveal}=controller;

return <div className={`app v-root v-game-screen ${started?'game-active':''}`} {...themeAttributes(theme)} style={visualThemeVars(theme,import.meta.env.BASE_URL)}>
 {!started?<GameSettings game="transformations" context={controller}/>:<section className="v-play-area play-area" aria-label="Превращения"><GameToolbar task={learning.mode==='exercise'?(taskById(learning.exercise?.task||'')?.title||'Упражнение'):(learning.mode==='math'?'Реши задание':mode==='small'?'Назови ласково':mode==='many'?'Один — много':'Прочитай')+(phase==='answer'&&word&&learning.mode!=='math'&&mode!=='reading'?' · '+transformationAnswer(word,mode):'')}
 pause={<IconButton size="toolbar" label={paused?'Продолжить':'Пауза'} icon={paused?'Play':'Pause'} className="icon-button toolbar-pause"  onClick={()=>setPaused(v=>!v)}/>}
 status={<><span>{index+1} / {activeWords.length}</span>{limits.status}</>}
 /><div className="v-live-stage stage transformation-stage"><Scenery theme={theme}/>{word&&learning.mode==='exercise'?<TransformationScene theme={theme} word={word} mode={mode} phase={phase}><div className="exercise-transformation"><ExerciseFace word={word} answer={learning.exercise?.task!=='speech-count'&&phase==='answer'}/>{learning.exercise?.task==='speech-count'&&learning.exercise.captions&&phase==='answer'&&<p>{word.answer}</p>}</div></TransformationScene>:word&&learning.mode==='math'?<TransformationScene theme={theme} word={word} mode={mode} phase={phase}><div className="v-transformation-math transformation-math-card"><div><FitCopy game nowrap>{word.label}</FitCopy></div>{phase==='answer'&&<div><FitCopy game nowrap>{word.answer}</FitCopy></div>}</div></TransformationScene>:word&&<TransformationScene theme={theme} word={mode==='reading'?{...word,label:readingLabel(word.label,{...learning,mode:'reading'})}:word} mode={mode} phase={phase}/>}<div className="v-transformation-prompt transformation-prompt"><GameActions className="transformation-actions"><AnswerButton answer="negative" className="icon-button answer-no" label="Отметить ошибку" disabled={paused||!!limits.lost} onClick={()=>{errors.current.add(index);playGameSound('wrong');limits.mistake()}}/><ActionGroup aria-label="Управление карточкой" disabled={paused||!!limits.lost}>{phase==='question'?<AnswerButton answer="positive" className="icon-button answer-yes" label={learning.mode==='math'?'Показать ответ':'Показать превращение'} onClick={reveal}/>:phase==='answer'?<span role="status">Следующее задание через 5 секунд</span>:<AnswerButton answer="positive" className="icon-button answer-yes" label="Пропустить анимацию" onClick={()=>{setPhase('answer')}}/>}</ActionGroup></GameActions></div>{(paused&&!completed||completed||limits.lost)&&<GameDialog stars={limits.lost?0:completed?limits.stars(activeWords.length-errors.current.size,activeWords.length):undefined} onRepeat={()=>loadRound([...session])} title={limits.lost||(completed?'Игра завершена':'Пауза')} onContinue={!completed&&!limits.lost?()=>setPaused(false):undefined} onSettings={reset}/>}</div></section>}
 </div>;
}

