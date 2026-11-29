import {FitCopy} from './visual/primitives/FitCopy.tsx';
import {taskById} from './task-registry.ts';
import {ExerciseFace} from './ExerciseFace.tsx';
import {usePausableDeadline} from './design-system/usePausableDeadline.ts';
import {TaskSearch} from './TaskSearch.tsx';
import {visualThemeVars} from './visual/foundation/visualThemeVars.ts';
import {GameActions,ActionGroup} from './visual/compositions/GameActions.tsx';
import {AnswerButton} from './visual/primitives/AnswerButton.tsx';
import {IconButton} from './visual/primitives/Buttons.tsx';
import {playGameSound,useGameSoundOutcome,resetSoundCombo} from './design-system/game-audio.ts';
import {GameDialog} from './design-system/GameDialog.tsx';
import {SettingsWindow} from './design-system/SettingsWindow.tsx';
import {SetupPreview} from './design-system/SetupPreview.tsx';
import {useGameViewport,enterGameViewport} from './design-system/useGameViewport.ts';
import {GameSelect} from './GameSelect.tsx';
import {TextDisplaySettings} from './TextDisplaySettings.tsx';
import {readingLabel} from './reading.ts';

import {useGameLimits} from './design-system/GameLimits.tsx';
import {QuantitySlider} from './QuantitySlider.tsx';
import {GameToolbar} from './GameToolbar.tsx';
import {WordPicker} from './WordPicker.tsx';
import {availableMaterial,canSelectAutomatically} from './material-policy.ts';
import {MaterialSettings} from './MaterialSettings.tsx';
import {initialLearning,learningPool,balancedPick} from './learning.ts';
import {defaultFilters} from './model.ts';
import {useLibrary} from './useLibrary.ts';
import {useEffect,useMemo,useRef,useState} from 'react';
import {Icon} from './visual/primitives/Icon.tsx';
import {ThemePicker} from './design-system/ThemePicker.tsx';
import {Scenery} from './design-system/Scenery.tsx';
import {useTheme} from './design-system/useTheme.ts';
import {themeAttributes,themeVars} from './design-system/themes.ts';
import {TransformationScene} from './design-system/TransformationScene.tsx';
import {MOTION} from './design-system/motion.ts';
import type {Word} from './model.ts';
import {transformationEligibility,transformationAnswer,type TransformationMode,type TransformationPhase} from './transformations.ts';
export function Transformations(){
 const[theme,setTheme]=useTheme(),[mode,setMode]=useState<TransformationMode>('reading'),[phase,setPhase]=useState<TransformationPhase>('question');
 const {words:library,error}=useLibrary();
 const words=useMemo(()=>availableMaterial(library,false,false),[library]);
 const [paused,setPaused]=useState(false),[completed,setCompleted]=useState(false);

 const errors=useRef(new Set<number>());
 const[index,setIndex]=useState(0),[started,setStarted]=useState(false);
 const limits=useGameLimits(started,paused);
 const [learning,setLearning]=useState(initialLearning),[filters,setFilters]=useState(defaultFilters),[count,setCount]=useState(10);
 const [manual,setManual]=useState<{source:Word[];ids:string[]}|null>(null),[random,setRandom]=useState(true),[session,setSession]=useState<Word[]>([]);

 const candidates=useMemo(()=>learningPool(words,filters,learning,false).filter(w=>learning.mode==='math'||learning.mode==='exercise'||transformationEligibility(w,mode,learning.mode)==='eligible'),[words,filters,learning,mode]);
 useEffect(()=>{if(learning.mode==='exercise'){setCount(learning.exercise?.task==='speech-count'?5:Math.min(10,candidates.length));setManual(null)}},[learning.mode,learning.exercise?.task,learning.exercise?.sourceId]);
 const [shuffleKey,setShuffleKey]=useState(0);
 const pool=useMemo(()=>learning.exercise?.task==='speech-count'?candidates.slice(0,count):manual?.source===candidates?candidates.filter(w=>manual.ids.includes(w.id)):balancedPick(candidates.filter(canSelectAutomatically),Math.min(count,candidates.filter(canSelectAutomatically).length),learning),[manual,candidates,count,shuffleKey]);
 const activeWords=started?session:pool;
 const word=activeWords[index];
 useGameSoundOutcome(limits.lost?'lose':completed?'win':null);
 function reset(){setPhase('question');setStarted(false);setCompleted(false);setPaused(false)}
 function loadRound(next:Word[]){errors.current.clear();enterGameViewport();resetSoundCombo();limits.reset();setPaused(false);setSession(next);setIndex(0);setPhase('question');setCompleted(false);setStarted(true)}
 function start(){const next=[...pool];if(learning.exercise?.task==='speech-count')next.sort((a,b)=>(a.exercise?.prompt.kind==='quantity'?a.exercise.prompt.count:0)-(b.exercise?.prompt.kind==='quantity'?b.exercise.prompt.count:0));if(random&&learning.exercise?.task!=='speech-count')for(let i=next.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[next[i],next[j]]=[next[j],next[i]]}loadRound(next);}
 function reveal(){if(phase!=='question'||paused||limits.lost)return;playGameSound('match');setPhase('transforming')}
 usePausableDeadline(started&&!completed&&!limits.lost&&phase!=='question'?index+':'+phase:null,paused,phase==='answer'?MOTION.transformationAnswerMs:MOTION.matchMs,()=>{if(phase==='transforming')setPhase('answer');else if(index+1>=activeWords.length){setCompleted(true);setPaused(true)}else{setIndex(i=>i+1);setPhase('question')}});
 useGameViewport(started);
 return <div className={`app v-root v-game-screen ${started?'game-active':''}`} {...themeAttributes(theme)} style={visualThemeVars(theme,import.meta.env.BASE_URL)}>
 {!started?<SettingsWindow game="Превращения" layout={{
 taskSearch:<TaskSearch game="transformations" words={library} onPick={preset=>{setLearning(preset.learning);setFilters({...preset.filters||defaultFilters});setMode('reading');setManual(null);setCount(preset.count)}}/>,
 contentAs:'main',contentClassName:'transformation-setup settings',
 primary:<><section className="v-settings-section settings-block" data-setup-section="material"><h2>Учебный материал</h2><MaterialSettings game="transformations" textDisplayProvided words={library} f={filters} setF={part=>setFilters(f=>({...f,...part}))} l={learning} setL={next=>{setLearning(next);if(next.mode==='reading')setMode('reading')}}/></section><section className="v-settings-section settings-block" data-setup-section="rules"><h2>Правила игры</h2>{learning.exercise?.task!=='speech-count'&&<label className="v-choice check"><input type="checkbox" role="switch" checked={random} onChange={e=>setRandom(e.target.checked)}/>Перемешивать карточки</label>}{limits.settings}</section></>,
 secondary:<section className="v-settings-section settings-block" data-setup-section="task"><h2>Задание</h2>{learning.mode!=='math'&&learning.mode!=='exercise'&&<GameSelect label="Задание" hideLabel value={mode} onChange={value=>setMode(value as TransformationMode)}><option value="small">Назови ласково</option><option value="many">Один — много</option><option value="reading">Чтение: слово — картинка</option></GameSelect>}{learning.mode!=='math'&&learning.mode!=='exercise'&&<TextDisplaySettings l={learning} setL={setLearning}/>}<QuantitySlider label="Количество заданий" value={count} min={1} max={Math.max(1,Math.min(20,candidates.length))} onChange={setCount}/></section>,
 appearance:<section className="v-settings-section settings-block" data-setup-section="appearance"><h2>Оформление</h2><ThemePicker theme={theme} setTheme={setTheme}/></section>,
 footer:<><SetupPreview actions={<>{learning.exercise?.task!=='speech-count'&&<WordPicker words={candidates} selected={pool.map(w=>w.id)} onConfirm={ids=>{setManual({source:candidates,ids});setCount(ids.length)}}/>}{learning.exercise?.task!=='speech-count'&&<button type="button" className="v-control-button v-icon-button icon-button" onClick={()=>{setManual(null);setShuffleKey(k=>k+1)}} aria-label="Перемешать состав" title="Перемешать состав"><Icon name="Return1"/></button>}</>}
 message={error||(!words.length?'Загружаем библиотеку…':!pool.length?'Нет подходящего материала. Измените учебную задачу или условия.':undefined)}>
 <p>{pool.map(w=>w.label).join(', ')}</p>
 </SetupPreview><button className="v-control-button v-button v-button--primary primary" disabled={!pool.length||pool.length!==count} data-size="launch" onClick={start}>Начать игру</button></>
 }}/>:<section className="v-play-area play-area" aria-label="Превращения"><GameToolbar task={learning.mode==='exercise'?(taskById(learning.exercise?.task||'')?.title||'Упражнение'):(learning.mode==='math'?'Реши задание':mode==='small'?'Назови ласково':mode==='many'?'Один — много':'Прочитай')+(phase==='answer'&&word&&learning.mode!=='math'&&mode!=='reading'?' · '+transformationAnswer(word,mode):'')}
 pause={<IconButton size="toolbar" label={paused?'Продолжить':'Пауза'} icon={paused?'Play':'Pause'} className="icon-button toolbar-pause"  onClick={()=>setPaused(v=>!v)}/>}
 status={<><span>{index+1} / {activeWords.length}</span>{limits.status}</>}
 /><div className="v-live-stage stage transformation-stage"><Scenery theme={theme}/>{word&&learning.mode==='exercise'?<TransformationScene theme={theme} word={word} mode={mode} phase={phase}><div className="exercise-transformation"><ExerciseFace word={word} answer={learning.exercise?.task!=='speech-count'&&phase==='answer'}/>{learning.exercise?.task==='speech-count'&&learning.exercise.captions&&phase==='answer'&&<p>{word.answer}</p>}</div></TransformationScene>:word&&learning.mode==='math'?<TransformationScene theme={theme} word={word} mode={mode} phase={phase}><div className="v-transformation-math transformation-math-card"><div><FitCopy game nowrap>{word.label}</FitCopy></div>{phase==='answer'&&<div><FitCopy game nowrap>{word.answer}</FitCopy></div>}</div></TransformationScene>:word&&<TransformationScene theme={theme} word={mode==='reading'?{...word,label:readingLabel(word.label,{...learning,mode:'reading'})}:word} mode={mode} phase={phase}/>}<div className="v-transformation-prompt transformation-prompt"><GameActions className="transformation-actions"><AnswerButton answer="negative" className="icon-button answer-no" label="Отметить ошибку" disabled={paused||!!limits.lost} onClick={()=>{errors.current.add(index);playGameSound('wrong');limits.mistake()}}/><ActionGroup aria-label="Управление карточкой" disabled={paused||!!limits.lost}>{phase==='question'?<AnswerButton answer="positive" className="icon-button answer-yes" label={learning.mode==='math'?'Показать ответ':'Показать превращение'} onClick={reveal}/>:phase==='answer'?<span role="status">Следующее задание через 5 секунд</span>:<AnswerButton answer="positive" className="icon-button answer-yes" label="Пропустить анимацию" onClick={()=>{setPhase('answer')}}/>}</ActionGroup></GameActions></div>{(paused&&!completed||completed||limits.lost)&&<GameDialog stars={limits.lost?0:completed?limits.stars(activeWords.length-errors.current.size,activeWords.length):undefined} onRepeat={()=>loadRound([...session])} title={limits.lost||(completed?'Игра завершена':'Пауза')} onContinue={!completed&&!limits.lost?()=>setPaused(false):undefined} onSettings={reset}/>}</div></section>}
 </div>;
}




