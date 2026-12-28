import {exerciseViews} from './exerciseViews.ts';
import {arithmeticFace} from '../math-material.ts';
import {MaterialSummary} from '../design-system/MaterialSummary.tsx';
import {fixedFormatViews} from '../visual/compositions/SamplePicker.tsx';
import {requiresTextMaterial,readingFace} from '../reading.ts';
import {displayDescriptor} from './format-registry.ts';
import {CardArtwork} from '../CardArtwork.tsx';
import {FitCopy} from '../visual/primitives/FitCopy.tsx';
import type {Word} from '../material-types.ts';
import {transformationArtwork,transformationFaceFormat,transformationResult} from '../transformations.ts';
import {initialLearning} from '../learning.ts';
import {transformationAnswer} from "../transformations.ts";
import {GameSample} from '../visual/compositions/GameSample.tsx';
import { TaskSearch } from "../TaskSearch.tsx";
import { SettingsWindow } from "../design-system/SettingsWindow.tsx";
import { SetupPreview } from "../design-system/SetupPreview.tsx";
import { GameSelect } from "../GameSelect.tsx";
import { TextDisplaySettings } from "../TextDisplaySettings.tsx";
import { QuantitySlider } from "../QuantitySlider.tsx";
import { WordPicker } from "../WordPicker.tsx";
import { MaterialSettings } from "../MaterialSettings.tsx";
import { defaultFilters } from "../model.ts";
import { Icon } from "../visual/primitives/Icon.tsx";
import { ThemePicker } from "../design-system/ThemePicker.tsx";
import { type TransformationMode } from "../transformations.ts";
import type {useTransformationsController} from '../game-controllers/TransformationsController.tsx';
export default function TransformationsSettings({context}:{context:ReturnType<typeof useTransformationsController>}){
 const {theme,setTheme,mode,setMode,phase,setPhase,library,error,words,paused,setPaused,completed,setCompleted,errors,index,setIndex,started,setStarted,limits,learning,setLearning,filters,setFilters,count,setCount,manual,setManual,random,setRandom,session,setSession,candidates,shuffleKey,setShuffleKey,pool,activeWords,word,reset,loadRound,start,reveal}=context;
 const readingRequired=requiresTextMaterial(learning);
 const first=pool[0];
 const fixed=learning.mode!=='exercise';
 const face=(answer:boolean)=>learning.mode==='math'?'number':transformationFaceFormat(mode,answer,first);
 const renderFace=(word:Word,answer:boolean)=>{
  if(learning.mode==='math'){
   const text=arithmeticFace(word,answer);
   return <strong><FitCopy game material={displayDescriptor(text)}>{text.text}</FitCopy></strong>;
  }
  if(transformationFaceFormat(mode,answer,word)==='word'){
   const text=readingFace(word.label,{...learning,mode:'reading'},word);
   return <strong><FitCopy game material={word.textMaterial?displayDescriptor(text):undefined}>{text.text}</FitCopy></strong>;
  }
  const image=transformationArtwork(word,mode),result=transformationResult(mode,answer);
  if(image&&result.scale===1&&result.count===1)return <CardArtwork image={image} label={word.label}/>;
  return image?<div className="v-sample-exercise"><div style={{width:result.scale*100+'%',height:result.scale*100+'%',margin:'auto'}}><CardArtwork image={image} label={word.label} number={result.count>1?'plural':'singular'}/></div></div>:null;
 };
 const formatOptions=(answer:boolean)=>fixed?fixedFormatViews(face(answer),!!first,!answer&&readingRequired?'Для задания необходим текстовый материал':undefined):undefined;
 return <SettingsWindow game="Превращения" layout={{
  clearTask:()=>{setLearning(initialLearning);setFilters(defaultFilters);setManual(null)},
  sample:<GameSample renderFace={learning.mode!=='exercise'?renderFace:undefined} exerciseFaceOptions={learning.mode!=='exercise'?undefined:(word,answer)=>exerciseViews(library,filters,learning,setLearning,count,answer?'response':'prompt',word)} options={formatOptions(false)} centerOptions={formatOptions(true)} game="transformations" words={pool} mode={face(false)+'-'+face(true)} answer={first&&mode!=="reading"&&learning.mode!=="math"?transformationAnswer(first,mode):undefined}/>,
 taskSearch:<TaskSearch game="transformations" words={library} onPick={preset=>{setLearning(preset.learning);setFilters({...preset.filters||defaultFilters});setMode('reading');setManual(null);setCount(preset.count)}}/>,
 contentAs:'main',contentClassName:'transformation-setup settings',
 material:<><section className="v-settings-section settings-block" data-setup-section="material"><MaterialSettings game="transformations" readingUnits={learning.mode==='reading'?{value:context.readingUnit,reason:context.readingUnitReason,change:value=>{context.setReadingUnit(value);setManual(null)}}:undefined} textDisplayProvided words={library} f={filters} setF={part=>setFilters(f=>({...f,...part}))} l={learning} setL={next=>{setLearning(next);if(requiresTextMaterial(next))setMode('reading')}}/></section></>,
 task:<><section className="v-settings-section settings-block" data-setup-section="task"><h2>Задание</h2>{learning.mode!=='math'&&learning.mode!=='exercise'&&<GameSelect label="Задание" hideLabel value={mode} onChange={value=>setMode(value as TransformationMode)}><option value="small" disabled={readingRequired}>Назови ласково</option><option value="many" disabled={readingRequired}>Один — много</option><option value="reading">{context.speechUnit?'Чтение текста':'Чтение: слово — картинка'}</option></GameSelect>}{learning.mode!=='math'&&learning.mode!=='exercise'&&<TextDisplaySettings l={learning} setL={setLearning}/>}</section></>,
 rules:<><section className="v-settings-section settings-block" data-setup-section="rules"><h2>Правила игры</h2><QuantitySlider label="Количество заданий" value={count} min={1} max={Math.max(1,Math.min(20,candidates.length))} onChange={setCount}/>{learning.exercise?.task!=='speech-count'&&<label className="v-choice check"><input type="checkbox" role="switch" checked={random} onChange={e=>setRandom(e.target.checked)}/>Перемешивать карточки</label>}{limits.settings}</section></>,
 
 appearance:<section className="v-settings-section settings-block" data-setup-section="appearance"><h2>Оформление</h2><ThemePicker theme={theme} setTheme={setTheme}/></section>,
 footer:<><SetupPreview restore={context.restore} actions={<>{learning.exercise?.task!=='speech-count'&&<WordPicker words={candidates} selected={pool.map(w=>w.id)} onConfirm={ids=>{setManual({source:candidates,ids});setCount(ids.length)}}/>}{learning.exercise?.task!=='speech-count'&&<button type="button" className="v-control-button v-icon-button icon-button" onClick={()=>{setManual(null);setShuffleKey(k=>k+1)}} aria-label="Перемешать состав" title="Перемешать состав"><Icon name="Shuffle"/></button>}</>}
 message={error||context.poolError||(context.poolBusy?'Подбираем материал…':!words.length?'Загружаем библиотеку…':!pool.length?'Нет подходящего материала. Измените учебную задачу или условия.':undefined)}>
 <MaterialSummary onRemove={context.speechUnit||learning.mode==='math'||learning.mode==='exercise'?undefined:i=>{if(count>1&&pool.length===candidates.length)setCount(count-1);context.omit(pool[i].label)}} items={pool.map(w=>w.label).map(label=>({label}))}/>
 </SetupPreview><button className="v-control-button v-button v-button--primary primary" disabled={context.poolBusy||!!context.poolError||!pool.length||pool.length!==count} data-size="launch" onClick={start}>Начать игру</button></>
 }}/>;
}
