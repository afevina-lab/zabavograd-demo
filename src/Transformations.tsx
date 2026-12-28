import {useFreshRound} from './useFreshRound.tsx';
import {arithmeticFace} from './math-material.ts';
import {RoundProgress} from './visual/compositions/RoundStatus.tsx';
import {GameScreen,GameStage} from './design-system/GameShell.tsx';
import { FitCopy } from "./visual/primitives/FitCopy.tsx";
import { taskById } from "./task-registry.ts";
import { ExerciseFace } from "./ExerciseFace.tsx";
import { GameActions, ActionGroup } from "./visual/compositions/GameActions.tsx";
import { AnswerButton } from "./visual/primitives/AnswerButton.tsx";
import { IconButton } from "./visual/primitives/Buttons.tsx";
import { playGameSound } from "./design-system/game-audio.ts";
import { GameDialog } from "./design-system/GameDialog.tsx";
import { readingFace,readingLabel } from "./reading.ts";
import {displayDescriptor} from './settings/format-registry.ts';
import { GameToolbar } from "./GameToolbar.tsx";
import { TransformationScene } from "./design-system/TransformationScene.tsx";
import { transformationAnswer } from "./transformations.ts";
import {useTransformationsController} from './game-controllers/TransformationsController.tsx';
import {GameSettings} from './settings/GameSettings.tsx';
export function Transformations(){
const controller=useTransformationsController();
const {theme,setTheme,mode,setMode,phase,setPhase,library,error,words,paused,setPaused,completed,setCompleted,errors,index,setIndex,started,setStarted,limits,learning,setLearning,filters,setFilters,count,setCount,manual,setManual,random,setRandom,session,setSession,candidates,shuffleKey,setShuffleKey,pool,activeWords,word,reset,loadRound,start,reveal}=controller;
 const fresh=useFreshRound(
  ()=>{setManual(null);setShuffleKey(k=>k+1)},
  ()=>{if(pool.length)start();else reset()},
  controller.poolBusy
 );
 const text=word?.textMaterial?readingFace(word.textMaterial,learning):undefined;
 const renderArithmeticFace=(answer=false)=>{
  if(!word)return null;
  const face=arithmeticFace(word,answer);
  return <FitCopy game nowrap material={displayDescriptor(face)}>{face.text}</FitCopy>;
 };


return <GameScreen theme={theme} active={started} >
 {!started?<GameSettings game="transformations" context={controller}/>:<section className="v-play-area play-area" aria-label="Превращения"><GameToolbar tip={mode==='many'?'Представь, что таких предметов стало два. А как назвать целую группу?':mode==='small'?'Представь совсем маленький предмет. Как назвать его ласково?':learning.mode==='math'?'Назови числа и знак между ними. Какое действие нужно выполнить?':'Начни с первого звука. Прочитай слово медленно, потом целиком.'} help={limits.help?{...limits.help,quantity:learning.exercise?.task==='speech-count'?undefined:{
 value:session.length,min:index+1,max:Math.min(30,session.length+controller.automaticCandidates.filter(w=>!session.some(x=>x.id===w.id)).length),
 change:n=>{setSession([...session,...controller.automaticCandidates.filter(w=>!session.some(x=>x.id===w.id))].slice(0,n));setCount(n)}
 }}:undefined} task={learning.mode==='exercise'?(taskById(learning.exercise?.task||'')?.title||'Упражнение'):(learning.mode==='math'?'Реши задание':mode==='small'?'Назови ласково':mode==='many'?'Один — много':'Прочитай')+(phase==='answer'&&word&&learning.mode!=='math'&&mode!=='reading'?' · '+transformationAnswer(word,mode):'')}
 pause={<IconButton size="toolbar" label={paused?'Продолжить':'Пауза'} icon={paused?'Play':'Pause'} className="icon-button toolbar-pause"  onClick={()=>setPaused(v=>!v)}/>}
 status={<><RoundProgress value={index+1} total={activeWords.length}/>{limits.status}</>}
 /><GameStage runtime={controller.runtime} theme={theme}  className="transformation-stage">{word&&<TransformationScene runtime={controller.runtime} paused={paused||!!limits.lost} theme={theme} word={mode==='reading'&&learning.mode!=='math'&&learning.mode!=='exercise'?{...word,label:readingLabel(word.label,{...learning,mode:'reading'})}:word} mode={mode} phase={phase}>{learning.mode==='exercise'?<div className="exercise-transformation"><ExerciseFace word={word} answer={learning.exercise?.task!=='speech-count'&&phase==='answer'}/>{learning.exercise?.task==='speech-count'&&learning.exercise.captions&&phase==='answer'&&<p>{word.answer}</p>}</div>:learning.mode==='math'?<div className="v-transformation-math transformation-math-card"><div>{renderArithmeticFace()}</div>{phase==='answer'&&<div>{renderArithmeticFace(true)}</div>}</div>:text?<FitCopy game material={displayDescriptor(text)}>{text.text}</FitCopy>:undefined}</TransformationScene>}<div className="v-transformation-prompt transformation-prompt"><GameActions className="transformation-actions"><AnswerButton answer="negative" className="icon-button answer-no" label="Отметить ошибку" disabled={paused||!!limits.lost} onClick={()=>{if(!errors.current.has(index)){errors.current.add(index);limits.mistake(1,'task:'+index)}playGameSound('wrong')}}/><ActionGroup aria-label="Управление карточкой" disabled={paused||!!limits.lost}>{phase==='question'?<AnswerButton answer="positive" className="icon-button answer-yes" label={learning.mode==='math'?'Показать ответ':text?'Продолжить':'Показать превращение'} onClick={reveal}/>:phase==='answer'?<span role="status">Следующее задание через 3 секунды</span>:<AnswerButton answer="positive" className="icon-button answer-yes" label="Пропустить анимацию" onClick={()=>{setPhase('answer')}}/>}</ActionGroup></GameActions></div>{(paused&&!completed||completed||limits.lost)&&<GameDialog stars={limits.lost||completed?limits.stars(Math.max(0,(completed?activeWords.length:index+(phase==='answer'?1:0))-errors.current.size),activeWords.length):undefined} onNew={fresh} onRepeat={()=>loadRound([...session])} title={limits.lost||(completed?'Игра завершена':'Пауза')} onContinue={!completed&&!limits.lost?()=>setPaused(false):undefined} onSettings={reset}/>}</GameStage></section>}
 </GameScreen>;
}


