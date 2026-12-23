import {conditionAvailable} from './settings/condition-registry.ts';
import {taskFormatOptions} from './settings/format-compatibility.ts';
import {defaultFilters} from './model.ts';
import {useSettingsAlbum} from './settings/SettingsAlbumContext.tsx';
import {geometryRules} from './settings/attributes.ts';
import {places,containsAt,type Place} from './settings/pedagogy.ts';
import {requestLibrary} from './useLibrary.ts';
import {libraryMaskForLearning} from './library-requirements.ts';
import {MAX_QUANTITY_ITEMS} from './quantity-layout.ts';
import {effectiveExerciseLimit,MATH_STOPS} from './math-material.ts';
import {RangeSlider} from './design-system/RangeSlider.tsx';
import {ToggleGroup} from './visual/primitives/ToggleGroup.tsx';
import {useEffect,useMemo} from 'react';
import {GameSelect} from './GameSelect.tsx';
import {Choice} from './visual/primitives/Choice.tsx';
import {matchesTopicSelection} from './settings/topic-navigation.ts';
import {CategoryPicker} from './CategoryPicker.tsx';
import {availableExerciseTasks,generateExerciseWords,countingImage,classificationTargets,exercisePresetOptions} from './exercise-generator.ts';
import {taskById,compatibleTask,isBinaryGame,isTargetClassification,exerciseChoiceFormat,exerciseVariableFaces,withExerciseChoiceFormat} from './task-registry.ts';
import type {Learning} from './learning.ts';
import type {Word,Filters} from './material-types.ts';
import type {ExerciseOptions,Mechanic} from './exercise-types.ts';
export function ExerciseSettings({words,f=defaultFilters,l,setL,game,groupIndex=0,previewPresentation=false,allowTaskSelection=false}:{words:Word[];f?:Filters;l:Learning;setL:(l:Learning)=>void;game:Mechanic;groupIndex?:number;previewPresentation?:boolean;allowTaskSelection?:boolean}){
 const arrows=useSettingsAlbum()?.arrowRoute;
 const needsTasks=allowTaskSelection||!l.exercise?.task;
 const tasks=useMemo(()=>needsTasks?availableExerciseTasks(words,game):[],[words,game,needsTasks]);
 const raw:ExerciseOptions=l.exercise||exercisePresetOptions(words,tasks[0]?.id||'',game)||{task:'',game,level:'positions',sound:'с'};
 const o:ExerciseOptions={...raw,limit:effectiveExerciseLimit(raw,l.materialDifficulty??6)};
 const update=(part:Partial<ExerciseOptions>)=>setL({...l,exercise:{...raw,...part,game}});
 useEffect(()=>{if(!o.task&&tasks.length)update(exercisePresetOptions(words,tasks[0].id,game)||{task:tasks[0].id});else if(o.game!==game)update({});},[o.task,o.game,game,tasks.length]);
 // Numeric comparison can launch without lexical material. Its alternative
 // quantity face must still be checked against the real picture library.
 const comparisonMask=o.task==='comparison'?libraryMaskForLearning(l,game):0;
 useEffect(()=>{if(comparisonMask)requestLibrary(comparisonMask)},[comparisonMask]);
 const binaryTarget=isBinaryGame(game)&&isTargetClassification(o.task),needsAnswers=game==='sorting'||binaryTarget;
 const scopedWords=useMemo(()=>!needsAnswers?[]:l.categoryPaths?.length?words.filter(w=>matchesTopicSelection(w.categories,l.categoryPaths!,l.categoryPathsExact)):words,[needsAnswers,words,l.categoryPaths,l.categoryPathsExact]);
 const answers=useMemo(()=>{
  if(!needsAnswers)return [];
  const rows=generateExerciseWords(scopedWords,{...o,target:undefined,game},undefined,words);
  return binaryTarget?classificationTargets(rows):[...new Set(rows.map(w=>w.exercise!.group))];
 },[scopedWords,JSON.stringify(o),game,needsAnswers,binaryTarget,words]);
 useEffect(()=>{if(needsAnswers&&answers.length&&(!o.target||binaryTarget&&!answers.includes(o.target)))update({target:answers[groupIndex%answers.length]});},[game,o.task,answers.join('|'),o.target,needsAnswers,binaryTarget,groupIndex]);
 const availablePlaces=useMemo(()=>{
  if(o.task!=='sound-presence'||!isBinaryGame(game))return [];
  const pool=generateExerciseWords(words,{...o,place:undefined,game});
  return (Object.keys(places) as Place[]).filter(pos=>{
   let yes=false,no=false;
   for(const w of pool){
    if(l.categoryPaths?.length&&!matchesTopicSelection(w.categories,l.categoryPaths,l.categoryPathsExact))continue;
    if(containsAt(w.phonemes||[],o.sound||'с',pos))yes=true;else no=true;
    if(yes&&no)return true;
   }
   return false;
  });
 },[words,game,o.task,o.sound,o.presentation,l.categoryPaths,l.categoryPathsExact]);
 const modules=[...new Set(tasks.map(t=>t.module))],task=taskById(o.task);
 const soundOptions=useMemo(()=>o.task==='voiced-voiceless'?['б','в','г','д','ж','з']:o.task==='hard-soft'?[...'бвгдзклмнпрстфх']:o.task==='sound-presence'||o.task==='sound-analysis'&&o.level==='positions'?[...new Set(words.flatMap(w=>w.phonemes||[]))].sort((a,b)=>a.localeCompare(b,'ru')):[],[words,o.task,o.level]);
 const numericMax=o.task==='number-quantity'?(game==='matching'?10:20):o.task==='composition'?20:1000,numericMin=o.task==='composition'?2:1;
 return <div className="exercise-settings">
 {allowTaskSelection&&<GameSelect label="Упражнение" value={o.task} onChange={id=>setL({...l,categoryPaths:undefined,exercise:{...(exercisePresetOptions(words,id,game)||{task:id,game,level:'positions'}),seed:Date.now()%997}})}>{modules.map(module=><optgroup label={module} key={module}>{tasks.filter(t=>t.module===module).map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</optgroup>)}</GameSelect>}
 {o.task&&!compatibleTask(o.task,game)&&<p role="status">Сохранённое упражнение не подходит этой игре. Выберите другое.</p>}
 {needsTasks&&!tasks.length&&<p role="status">Для этой механики пока нет упражнений с подходящими данными.</p>}
 {o.task==='figure-rule'&&arrows&&<p>Иди по стрелкам и называй фигуры.</p>}
 {o.task==='figure-rule'&&!arrows&&<GameSelect label="Признак фигур" value={o.geometry||'four'} onChange={v=>update({geometry:v as keyof typeof geometryRules})}>{Object.entries(geometryRules).map(([k,v])=><option key={k} value={k}>{v}</option>)}</GameSelect>}
 {availablePlaces.length>0&&<GameSelect label="Где искать звук" value={o.place||'any'} onChange={value=>update({place:value==='any'?undefined:value as Place})}><option value="any">В любой части слова</option>{availablePlaces.map(pos=><option key={pos} value={pos}>{places[pos]}</option>)}</GameSelect>}
 {o.task==='sound-analysis'&&<GameSelect label="Уровень" value={o.level||'positions'} onChange={level=>update({level:level as ExerciseOptions['level'],target:undefined})}><option value="positions">Простой: начало, середина, конец</option><option value="sounds">Средний: каждый звук</option><option value="school">Школьный: слияния</option></GameSelect>}
 {(['sound-presence','hard-soft','voiced-voiceless'].includes(o.task)||o.task==='sound-analysis'&&o.level==='positions')&&<GameSelect label="Целевой звук" value={o.sound||'с'} onChange={sound=>update({sound,target:undefined,place:undefined})}>{soundOptions.map(s=><option key={s} value={s}>{s.toUpperCase()}</option>)}</GameSelect>}
 {o.task==='vowel-consonant'&&<Choice label="Включить гласные второго ряда" checked={!!o.includeIotated} onChange={includeIotated=>update({includeIotated})}/>}
 {o.task==='gender'&&<><GameSelect label="Отображение" value={o.genderDisplay||'gender'} onChange={genderDisplay=>update({genderDisplay:genderDisplay as ExerciseOptions['genderDisplay'],target:undefined})}><option value="gender">Род</option><option value="possessive">Мой, моя, моё, мои</option></GameSelect>{o.genderDisplay==='possessive'&&<Choice label="Включить множественное число" checked={!!o.includePlural} onChange={includePlural=>update({includePlural})}/>}</>}
 {conditionAvailable(l,'range')&&<RangeSlider label={o.task==='composition'?'Состав числа от–до':'Числа от–до'} min={numericMin} max={numericMax} values={MATH_STOPS.filter(value=>value>=numericMin&&value<=numericMax)} from={Math.max(numericMin,Math.min(numericMax,o.from??(o.task==='composition'?o.limit??7:numericMin)))} to={Math.max(numericMin,Math.min(numericMax,o.limit??10))} onChange={(from,limit)=>update({from,limit,limitManual:true,target:undefined})}/>}
 {o.task==='number-quantity'&&<Choice label="Разные предметы в группе" checked={!!o.heterogeneous} onChange={heterogeneous=>update({heterogeneous})}/>}
 {o.task==='comparison'&&o.quantityPictures&&(o.limit??0)>MAX_QUANTITY_ITEMS&&<p role="status">Количество предметов отображается до {MAX_QUANTITY_ITEMS}. Уменьшите диапазон или выберите число.</p>}
 {o.task==='translation'&&<><GameSelect label="Язык" value={o.language||'en'} onChange={language=>update({language:language as ExerciseOptions['language']})}><option value="en">Английский</option><option value="fr">Французский</option><option value="de">Немецкий</option><option value="es">Испанский</option></GameSelect><Choice label="С артиклем" checked={!!o.article} onChange={article=>update({article})}/></>}
 {game==='matching'&&o.task==='number-quantity'&&<ToggleGroup<'quantity-number'|'number-quantity'> label="Направление задания" value={o.reverse?'number-quantity':'quantity-number'} options={[{value:'quantity-number',label:'Количество → число'},{value:'number-quantity',label:'Число → количество'}]} onChange={direction=>update({reverse:direction==='number-quantity'})}/>}
 {game!=='memory'&&(['translation','part-whole','dwelling','source-product','synonyms','antonyms'].includes(o.task))&&<Choice label="Обратное направление" checked={!!o.reverse} onChange={reverse=>update({reverse})}/>}
 {o.task==='speech-count'&&<><GameSelect label="Предмет" value={o.sourceId||''} onChange={sourceId=>update({sourceId})}><option value="">Первый подходящий</option>{words.filter(w=>w.countForms&&countingImage(w)).map(w=><option key={w.id} value={w.id}>{w.label}</option>)}</GameSelect><Choice label="С подписями" checked={!!o.captions} onChange={captions=>update({captions})}/></>}
 {binaryTarget&&<GameSelect label="Правильное условие" value={o.target||answers[0]||''} onChange={target=>update({target})}>{answers.map(answer=><option key={answer} value={answer}>{answer}</option>)}</GameSelect>}
 {binaryTarget&&!answers.length&&<p role="status">Недостаточно материала для двух вариантов ответа.</p>}
 {game==='sorting'&&<GameSelect label="Группа ответов" value={o.target||answers[0]||''} onChange={target=>update({target})}>{answers.map(answer=><option key={answer} value={answer}>{answer}</option>)}</GameSelect>}
 {game==='conveyor'&&o.task==='comparison'&&<p>Оцениваем показанное сравнение: верно или неверно.</p>}
 {!previewPresentation&&exerciseVariableFaces(o).length>0&&<GameSelect label="Материал задания" value={exerciseChoiceFormat(o)||'word'} onChange={id=>update(withExerciseChoiceFormat(raw,id as Parameters<typeof withExerciseChoiceFormat>[1]))}>{taskFormatOptions(words,f,{...l,exercise:{...raw,game}}).map(p=><option key={p.id} value={p.id} disabled={!!p.reason} title={p.reason}>{p.label}{p.reason?' — '+p.reason:''}</option>)}</GameSelect>}
 {o.task==='translation'?<section><strong>Лексические темы</strong><CategoryPicker words={words} selected={l.categoryPaths||[]} onChange={categoryPaths=>setL({...l,categoryPaths,categoryPathsExact:true})}/></section>:task?.module!=='Математика'&&<details><summary>Лексическая тема — необязательно</summary><CategoryPicker words={words} selected={l.categoryPaths||[]} onChange={categoryPaths=>setL({...l,categoryPaths,categoryPathsExact:true})}/></details>}
 </div>;
}
