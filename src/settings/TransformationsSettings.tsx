import {exerciseViews} from './exerciseViews.ts';
import {MaterialSummary} from '../design-system/MaterialSummary.tsx';
import {viewOption} from '../visual/compositions/SamplePicker.tsx';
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
 return <SettingsWindow game="Превращения" layout={{
  clearTask:()=>{setLearning(initialLearning);setFilters(defaultFilters);setManual(null)},
  sample:<GameSample exerciseOptions={exerciseViews(library,filters,learning,setLearning)} options={learning.mode!=='math'&&learning.mode!=='exercise'?(['small','many','reading'] as const).map((value,i)=>viewOption(['Назови ласково','Один — много','Чтение'][i],mode===value,()=>setMode(value))):undefined} game="transformations" words={pool} mode={mode==="reading"?"word-image":"image-word"} answer={pool[0]&&mode!=="reading"&&learning.mode!=="math"?transformationAnswer(pool[0],mode):undefined}/>,
 taskSearch:<TaskSearch game="transformations" words={library} onPick={preset=>{setLearning(preset.learning);setFilters({...preset.filters||defaultFilters});setMode('reading');setManual(null);setCount(preset.count)}}/>,
 contentAs:'main',contentClassName:'transformation-setup settings',
 material:<><section className="v-settings-section settings-block" data-setup-section="material"><MaterialSettings game="transformations" textDisplayProvided words={library} f={filters} setF={part=>setFilters(f=>({...f,...part}))} l={learning} setL={next=>{setLearning(next);if(next.mode==='reading'||next.contentKinds?.includes('syllables'))setMode('reading')}}/></section></>,
 task:<><section className="v-settings-section settings-block" data-setup-section="task"><h2>Задание</h2>{learning.mode!=='math'&&learning.mode!=='exercise'&&<GameSelect label="Задание" hideLabel value={mode} onChange={value=>setMode(value as TransformationMode)}><option value="small">Назови ласково</option><option value="many">Один — много</option><option value="reading">Чтение: слово — картинка</option></GameSelect>}{learning.mode!=='math'&&learning.mode!=='exercise'&&<TextDisplaySettings l={learning} setL={setLearning}/>}</section></>,
 rules:<><section className="v-settings-section settings-block" data-setup-section="rules"><h2>Правила игры</h2><QuantitySlider label="Количество заданий" value={count} min={1} max={Math.max(1,Math.min(20,candidates.length))} onChange={setCount}/>{learning.exercise?.task!=='speech-count'&&<label className="v-choice check"><input type="checkbox" role="switch" checked={random} onChange={e=>setRandom(e.target.checked)}/>Перемешивать карточки</label>}{limits.settings}</section></>,
 
 appearance:<section className="v-settings-section settings-block" data-setup-section="appearance"><h2>Оформление</h2><ThemePicker theme={theme} setTheme={setTheme}/></section>,
 footer:<><SetupPreview restore={context.restore} actions={<>{learning.exercise?.task!=='speech-count'&&<WordPicker words={candidates} selected={pool.map(w=>w.id)} onConfirm={ids=>{setManual({source:candidates,ids});setCount(ids.length)}}/>}{learning.exercise?.task!=='speech-count'&&<button type="button" className="v-control-button v-icon-button icon-button" onClick={()=>{setManual(null);setShuffleKey(k=>k+1)}} aria-label="Перемешать состав" title="Перемешать состав"><Icon name="Shuffle"/></button>}</>}
 message={error||(!words.length?'Загружаем библиотеку…':!pool.length?'Нет подходящего материала. Измените учебную задачу или условия.':undefined)}>
 <MaterialSummary onRemove={learning.mode==='math'||learning.mode==='exercise'?undefined:i=>{if(count>1&&pool.length===candidates.length)setCount(count-1);context.omit(pool[i].label)}} items={pool.map(w=>w.label).map(label=>({label}))}/>
 </SetupPreview><button className="v-control-button v-button v-button--primary primary" disabled={!pool.length||pool.length!==count} data-size="launch" onClick={start}>Начать игру</button></>
 }}/>;
}
