import {FitCopy} from './visual/primitives/FitCopy.tsx';
import {taskById} from './task-registry.ts';
import {ExerciseFace} from './ExerciseFace.tsx';
import {TaskSearch} from './TaskSearch.tsx';
import {visualThemeVars} from './visual/foundation/visualThemeVars.ts';
import {GameActions} from './visual/compositions/GameActions.tsx';
import {AnswerButton} from './visual/primitives/AnswerButton.tsx';
import {IconButton} from './visual/primitives/Buttons.tsx';
import {ConveyorTrack} from './visual/games/ConveyorTrack.tsx';
import {CardSurface} from './visual/primitives/Card.tsx';
import {playGameSound,useGameSoundOutcome,setGameSound,resetSoundCombo} from './design-system/game-audio.ts';
import {SelectControl,selectIcon} from './design-system/SelectControl.tsx';
import {MaterialSummary} from './design-system/MaterialSummary.tsx';
import {SettingsWindow} from './design-system/SettingsWindow.tsx';
import {SetupPreview} from './design-system/SetupPreview.tsx';
import {GameDialog} from './design-system/GameDialog.tsx';
import {useGameViewport,enterGameViewport} from './design-system/useGameViewport.ts';
import {MathSettingsPanel} from './MathSettingsPanel.tsx';
import {GameSelect} from './GameSelect.tsx';
import {TextDisplaySettings} from './TextDisplaySettings.tsx';
import {readingLabel} from './reading.ts';
import {useGameLimits} from './design-system/GameLimits.tsx';
import {WordPicker} from './WordPicker.tsx';
import {MOTION} from './design-system/motion.ts';
import {QuantitySlider} from './QuantitySlider.tsx';
import {GameToolbar} from './GameToolbar.tsx';
import {starsForScore} from './result-score.ts';
import {contentKinds,generateCombinations,materialCandidates} from './reading.ts';
import {useEffect,useMemo,useRef,useState} from 'react';
import {useLibrary} from './useLibrary.ts';
import {useTheme} from './design-system/useTheme.ts';
import {themeAttributes,themeVars} from './design-system/themes.ts';
import {Scenery} from './design-system/Scenery.tsx';
import {ThemePicker} from './design-system/ThemePicker.tsx';
import {Icon} from './visual/primitives/Icon.tsx';
import {MaterialSettings} from './MaterialSettings.tsx';
import {CardArtwork} from './CardArtwork.tsx';
import {defaultFilters} from './model.ts';
import {groups,initialLearning,learningPool,balancedPick} from './learning.ts';

import {arithmeticDeck,compositionDeck,corruptWord,conveyorConditions,materialConveyorDeck,conveyorErrorCount,validConveyorNegative,startConveyor,stepConveyor,answerConveyor,conveyorTarget,type ConveyorCard,type ConveyorState,type ConveyorLevel} from './conveyor.ts';

export function Conveyor(){
 const {words,error}=useLibrary(),[theme,setTheme]=useTheme();
 const [learning,setLearning]=useState(initialLearning),[filters,setFilters]=useState(defaultFilters);
 const [task,setTask]=useState('naming');const [mathKind,setMathKind]=useState<'examples'|'composition'>('examples'),[add,setAdd]=useState(true),[subtract,setSubtract]=useState(true),[multiply,setMultiply]=useState(false),[divide,setDivide]=useState(false),[includeZero,setIncludeZero]=useState(true);
 const [sound,setSound]=useState(true),[captions,setCaptions]=useState(false);
 const [material,setMaterial]=useState('pictures'),[condition,setCondition]=useState('none'),[level,setLevel]=useState<ConveyorLevel>('easy');
 const [count,setCount]=useState(12),[max,setMax]=useState(10);
 const [deck,setDeck]=useState<ConveyorCard[]>([]),[state,setState]=useState<ConveyorState|null>(null),[paused,setPaused]=useState(false),[message,setMessage]=useState('');
 const limits=useGameLimits(!!state&&!state.finished,paused);
 const [shuffleKey,setShuffleKey]=useState(0),[manualIds,setManualIds]=useState<string[]|null>(null);
 const latest=useRef(state);latest.current=state;
 const syllableMode=['automation','differentiation','reading'].includes(learning.mode)&&contentKinds(learning).some(k=>k!=='words');
 const universe=useMemo(()=>{
  // The entire condition universe is classified: excluded sounds can be
  // intentionally shown as NO answers only in the condition-checking mode.
  const lexical=learningPool(words,filters,initialLearning);
  const combinations=learning.mode==='reading'?materialCandidates([],learning):syllableMode?generateCombinations({...learning,mode:'differentiation',sounds:Object.values(groups).flat(),targetSlots:undefined}):[];
  return [...lexical,...combinations].filter(w=>w.weight>0&&(learning.mode==='exercise'||material!=='pictures'||w.variants?.length));
 },[words,filters,learning,syllableMode,material]);
 const suitable=useMemo(()=>learningPool(words,filters,learning).filter(w=>learning.mode==='exercise'||material!=='pictures'||w.variants?.length),[words,filters,learning,material]);
 const suitableIds=useMemo(()=>new Set(suitable.map(w=>w.id)),[suitable]);
 const classifiedUniverse=useMemo(()=>condition==='material'&&['automation','differentiation','search'].includes(learning.mode)?universe.filter(w=>learning.searchTarget==='letter'||Boolean(w.phonemes)):condition==='material'&&learning.mode==='structure'?universe.filter(w=>w.type!==null):condition==='material'&&learning.mode==='lexical'?universe.filter(w=>w.categories?.length):universe,[condition,learning,universe]);
 const positives=useMemo(()=>learning.mode==='exercise'?suitable:condition==='material'?classifiedUniverse.filter(w=>suitableIds.has(w.id)):condition==='correct'?suitable.filter(w=>/^[а-яё]{2,}$/i.test(w.label)):suitable,[condition,classifiedUniverse,suitableIds,suitable]);
 const negatives=useMemo(()=>condition==='material'?classifiedUniverse.filter(w=>!suitableIds.has(w.id)&&validConveyorNegative(w,learning)):[],[condition,classifiedUniverse,suitableIds,learning]);
 const legal=learning.mode==='exercise'?true:material==='math'?condition==='none'||condition==='math':condition==='none'||condition==='material'||material==='words'&&condition==='correct';
 const preparation=useMemo(()=>{try{if(!legal)throw Error('Выберите совместимое задание.');const selectedPositive=manualIds?positives.filter(w=>manualIds.includes(w.id)):positives;const selectedNegative=manualIds?negatives.filter(w=>manualIds.includes(w.id)):negatives;
   let next:ConveyorCard[]=[];
   if(learning.mode==='exercise'){if(selectedPositive.length<count)throw Error('Недостаточно заданий: уменьшите количество.');next=balancedPick(selectedPositive,count,learning).map(w=>({id:w.id,text:w.label,word:w,expected:w.exercise?.expected===true}));}
   else if(material==='math'){if(mathKind==='examples'&&!add&&!subtract&&!multiply&&!divide)throw Error('Выберите хотя бы одно арифметическое действие.');next=mathKind==='composition'?compositionDeck(count,max,includeZero):arithmeticDeck(count,max,condition==='math',Math.random,{add,subtract,multiply,divide,includeZero});}
   else if(condition==='material'){
    next=materialConveyorDeck(selectedPositive,selectedNegative,count,learning);
   }else{
    if(selectedPositive.length<count)throw Error('Недостаточно подходящих карточек. Уменьшите количество или измените условие.');
    const items=balancedPick(selectedPositive,count,learning);
    const flags=conveyorConditions(count,condition==='correct');
    const known=new Set(words.map(w=>w.label.toLocaleLowerCase('ru')));
    next=items.map((word,i)=>{
     const bad=condition==='correct'&&!flags[i]?corruptWord(word.label,conveyorErrorCount(word.label),'mixed',known):null;
     return {id:'word-'+i,text:bad||word.label,word,original:word.label,expected:!bad};
    });
   }
   return {deck:next,error:''};
  }catch(e){return {deck:[],error:e instanceof Error?e.message:'Не удалось подобрать карточки.'}}
 },[legal,material,condition,count,max,learning,positives,negatives,words,shuffleKey,manualIds,mathKind,add,subtract,multiply,divide,includeZero]);
 useEffect(()=>setGameSound(sound),[sound]);
 useGameSoundOutcome(limits.lost?'lose':state?.finished?(limits.stars(state.correct,deck.length)>0?'win':'lose'):null);
 function loadRound(next:ConveyorCard[]){resetSoundCombo();enterGameViewport();limits.reset();setDeck(next);const initial=startConveyor(next);latest.current=initial;setState(initial);setPaused(false);setMessage('');}
 function start(){if(preparation.error)return;loadRound(preparation.deck);}

 useEffect(()=>{
  if(!state||state.finished||paused||limits.lost)return;
  let frame=0,last=0;const move=(now:number)=>{const elapsed=last?(now-last)/1000:0;if(last)setState(s=>s?stepConveyor(s,deck,level,elapsed,(learning.mode==='exercise'||condition!=='none')):s);last=now;frame=requestAnimationFrame(move)};frame=requestAnimationFrame(move);return()=>cancelAnimationFrame(frame);
 },[Boolean(state),state?.finished,paused,deck,level,condition,limits.lost]);
 useEffect(()=>{const handler=()=>{if(document.hidden)setPaused(true)};document.addEventListener('visibilitychange',handler);return()=>document.removeEventListener('visibilitychange',handler)},[]);
 function answer(yes:boolean){const current=latest.current;if(!current||paused||current.finished||limits.lost)return;const active=conveyorTarget(current);if(!active)return;const conditional=learning.mode==='exercise'||condition!=='none';const correct=conditional?yes===active.card.expected:yes;if(!correct)limits.mistake();const next=answerConveyor(current,yes,conditional,MOTION.conveyorFeedbackMs/1000);latest.current=next;setState(next);playGameSound(correct?'match':'wrong',theme,sound);}
 useEffect(()=>{const handler=(e:KeyboardEvent)=>{if((e.target as HTMLElement).closest('input,select,textarea,button')||e.repeat)return;if(e.key==='ArrowRight'){e.preventDefault();answer(true)}if(e.key==='ArrowLeft'){e.preventDefault();answer(false)}};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)});
 const active=state?conveyorTarget(state):undefined;
 useGameViewport(!!state);
 return <div className={'app v-root v-game-screen '+(state?'game-active':'')} {...themeAttributes(theme)} style={visualThemeVars(theme,import.meta.env.BASE_URL)}><main>
 {!state?<SettingsWindow game="Конвейер" layout={{
 taskSearch:<TaskSearch game="conveyor" words={words} onPick={preset=>{setLearning(preset.learning);setFilters({...preset.filters||defaultFilters});setMaterial(preset.learning.mode==='math'?'math':preset.presentation);setCondition('none');setManualIds(null);setMathKind(preset.learning.math?.kind||'examples');setMax(preset.learning.math?.target||10);setAdd(preset.learning.math?.add!==false);setSubtract(!!preset.learning.math?.subtract);setMultiply(!!preset.learning.math?.multiply);setDivide(!!preset.learning.math?.divide);setCount(preset.count)}}/>,
 contentAs:"section",contentClassName:"settings conveyor-settings",
 primary:<><section className="v-settings-section settings-block" data-setup-section="material"><h2>Учебный материал</h2><GameSelect label="Учебная задача" hideLabel value={learning.mode==='exercise'?'exercise':task} onChange={value=>{const next=value;setTask(next);setMaterial(next==='math'?'math':next==='reading'?'words':'pictures');setLearning({...initialLearning,mode:next==='lexical'?'lexical':next==='sounds'?'automation':next==='structure'?'structure':next==='reading'?'reading':next==='exercise'?'exercise':'any'});setCondition('none')}}><option value="naming">Называние</option><option value="lexical">Лексическая тема</option><option value="sounds">Работа со звуками</option><option value="structure">Слоговая структура</option><option value="reading">Чтение</option><option value="math">Математика</option><option value="exercise">Учебные упражнения</option></GameSelect>

 {['words','pictures'].includes(material)&&<MaterialSettings game="conveyor" textDisplayProvided={material==='words'||captions} hideTask words={words} f={filters} setF={part=>setFilters(f=>({...f,...part}))} l={learning} setL={next=>{setLearning(next);setManualIds(null);if(contentKinds(next).some(k=>k!=='words'))setMaterial('words')}}/>}

 {material==='math'&&<MathSettingsPanel allowComposition={false} l={{...initialLearning,mode:'math',math:{kind:mathKind,target:max,add,subtract,multiply,divide,includeZero}}} setL={next=>{const m=next.math!;if(m.kind!==mathKind)setCondition('none');setMathKind(m.kind||'examples');setMax(m.target||10);setAdd(m.add??true);setSubtract(m.subtract??true);setMultiply(m.multiply??false);setDivide(m.divide??false);setIncludeZero(m.includeZero??true)}}/>}
 </section><section className="v-settings-section settings-block" data-setup-section="task"><h2>Задание</h2>{learning.mode!=='exercise'&&['words','pictures'].includes(material)&&<><div className="v-stack setup-dependent-field"><GameSelect label="Карточки" ariaLabel="Вид карточек" hideLabel value={material} onChange={setMaterial}><option value="pictures" disabled={syllableMode}>Картинки</option><option value="words">Текст (слова и слоги)</option></GameSelect>{material==='pictures'&&<label className="v-choice check"><input type="checkbox" role="switch" checked={captions} onChange={e=>setCaptions(e.target.checked)}/>Показывать подписи</label>}</div>{(material==='words'||captions)&&<TextDisplaySettings l={learning} setL={setLearning}/>}</>}<QuantitySlider label="Карточек" value={count} min={6} max={24} onChange={setCount}/></section></>,
 secondary:<><section className="v-settings-section settings-block" data-setup-section="rules"><h2>Правила игры</h2><label>Сложность<SelectControl icon="speed" value={level} onChange={e=>setLevel(e.target.value as ConveyorLevel)}><option value="easy">Простой — остановка в центре</option><option value="medium">Средний — очень медленно</option><option value="hard">Сложный — быстрее</option></SelectControl></label>{learning.mode!=='exercise'&&<label>Проверка<SelectControl value={condition} onChange={e=>setCondition(e.target.value)}><option value="none">Без условия — оценивает педагог</option>{['words','pictures'].includes(material)&&<option value="material">Подходит к заданию?</option>}{material==='words'&&<option value="correct">Слово написано без ошибок</option>}{material==='math'&&<option value="math">Равенство верно</option>}</SelectControl></label>}{limits.settings}</section></>,
 appearance:<section className="v-settings-section settings-block" data-setup-section="appearance"><h2>Оформление</h2><ThemePicker theme={theme} setTheme={setTheme}/></section>,
 footer:<><SetupPreview actions={<><button type="button" className="v-control-button v-icon-button icon-button" onClick={()=>{setManualIds(null);setShuffleKey(k=>k+1)}} aria-label="Перемешать состав" title="Перемешать состав"><Icon name="Return1"/></button>{['words','pictures'].includes(material)&&<WordPicker max={24} eligibleIds={positives.map(w=>w.id)} words={[...positives,...negatives]} selected={preparation.deck.flatMap(c=>c.word?[c.word.id]:[])} onConfirm={ids=>{setManualIds(ids);setCount(ids.length)}}/>}</>}
 message={error||message||preparation.error||(!preparation.deck.length?'Нет подходящих карточек. Измените задание или условия.':condition==='material'&&!negatives.length?'Нет неподходящих карточек для проверки. Измените условия.':undefined)}>
 <MaterialSummary items={preparation.deck.map(c=>({label:c.text}))}/>
 </SetupPreview><button className="v-control-button v-button v-button--primary primary" disabled={!!preparation.error||!legal||(['words','pictures'].includes(material)&&(!positives.length||condition==='material'&&!negatives.length))} data-size="launch" onClick={start}>Начать игру</button></>
 }}/>:<section className="v-play-area play-area"><GameToolbar task={learning.mode==='exercise'?(taskById(learning.exercise?.task||'')?.title||'Упражнение'):condition==='correct'?'Назови верно':condition==='math'?'Проверь равенство':learning.mode==='reading'?'Прочитай':condition==='material'?'Подходит к заданию?':'Назови верно'}
 pause={<IconButton size="toolbar" label={paused?'Продолжить':'Пауза'} icon={paused?'Play':'Pause'} className="icon-button toolbar-pause"  onClick={()=>setPaused(v=>!v)}/>}
 sound={<IconButton size="toolbar" label={sound?'Выключить звук':'Включить звук'} icon={sound?'Sound':'SoundOff'} className="icon-button"  onClick={()=>setSound(v=>!v)}/>}
 hint={learning.mode!=='exercise'&&material==='pictures'?<IconButton size="toolbar" icon="Question" className="zg-caption-toggle" label={captions?'Скрыть подписи':'Показать подписи'} aria-pressed={captions} onClick={()=>setCaptions(v=>!v)}/>:undefined}
 fullscreen={<IconButton size="toolbar" label="Полный экран" icon="Sight" className="icon-button"  onClick={e=>{if(document.fullscreenElement)void document.exitFullscreen();else void e.currentTarget.closest('.app')?.requestFullscreen()}}/>}
 status={<><span>{state.correct} / {deck.length}</span>{limits.status}</>}
 /><div className="v-live-stage stage conveyor-stage"><Scenery theme={theme}/>{(paused||state.finished||limits.lost)&&<GameDialog stars={limits.lost?0:state.finished?limits.stars(state.correct,deck.length):undefined} onRepeat={()=>loadRound([...deck])} title={limits.lost||(state.finished?'Игра завершена':'Пауза')} onContinue={paused&&!state.finished&&!limits.lost?()=>setPaused(false):undefined} onSettings={()=>{setState(null);latest.current=null}}/>}<ConveyorTrack className="conveyor-belt" aria-label="Движение слева направо">{state.cards.map(item=><CardSurface data-content={material} feedback={item.answered?(item.correct?"correct":"wrong"):"idle"} className={'v-conveyor-card conveyor-card '+(material!=='pictures'?'text-card ':'')+(item===active?'is-current':'')+(item.answered?(item.correct?' conveyor-correct':' conveyor-wrong'):'')} key={item.card.id} style={{left:item.position*100+'%','--v-card-letters':Math.max(1,item.card.text.length)} as React.CSSProperties}>{item.card.word?.exercise?<ExerciseFace word={item.card.word}/>:material==='pictures'&&item.card.word?.variants?.[0]?<><CardArtwork image={item.card.word.variants[0]} label={item.card.text}/>{captions&&<small>{readingLabel(item.card.text,learning)}</small>}</>:<FitCopy game nowrap>{readingLabel(item.card.text,learning)}</FitCopy>}</CardSurface>)}</ConveyorTrack>{!state.finished&&!limits.lost&&<GameActions className="conveyor-answer"><AnswerButton answer="positive" className="icon-button answer-yes" label="Да, подходит или верно" disabled={!active||paused} onClick={()=>answer(true)}/><AnswerButton answer="negative" className="icon-button answer-no" label="Нет, не подходит или неверно" disabled={!active||paused} onClick={()=>answer(false)}/></GameActions>}</div></section>}
 </main></div>;
}






