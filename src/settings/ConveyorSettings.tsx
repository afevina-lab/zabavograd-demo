import {ConveyorFace} from '../ConveyorFace.tsx';
import {ConveyorPreview} from '../visual/compositions/ConveyorPreview.tsx';
import {formatViews,fixedFormatViews,fixedExerciseFaceViews} from '../visual/compositions/SamplePicker.tsx';
import {compatibleFormatOptions} from './format-compatibility.ts';
import {basicFaceFormats,formatMaterial} from './format-registry.ts';
import {exerciseViews} from './exerciseViews.ts';
import {GameSample} from '../visual/compositions/GameSample.tsx';
import { TaskSearch } from "../TaskSearch.tsx";
import { SelectControl } from "../design-system/SelectControl.tsx";
import { MaterialSummary } from "../design-system/MaterialSummary.tsx";
import { SettingsWindow } from "../design-system/SettingsWindow.tsx";
import { SetupPreview } from "../design-system/SetupPreview.tsx";
import { MathSettingsPanel } from "../MathSettingsPanel.tsx";
import { GameSelect } from "../GameSelect.tsx";
import { TextDisplaySettings } from "../TextDisplaySettings.tsx";
import { WordPicker } from "../WordPicker.tsx";
import { QuantitySlider } from "../QuantitySlider.tsx";
import { contentKinds } from "../reading.ts";
import { ThemePicker } from "../design-system/ThemePicker.tsx";
import { Icon } from "../visual/primitives/Icon.tsx";
import { MaterialSettings } from "../MaterialSettings.tsx";
import { defaultFilters } from "../model.ts";
import { supportsDistractorChoice } from '../task-material-policy.ts';
import { initialLearning } from "../learning.ts";
import { type ConveyorLevel } from "../conveyor.ts";
const speeds:ConveyorLevel[]=['very-slow','slow','easy','medium','hard'];
import type {useConveyorController} from '../game-controllers/ConveyorController.tsx';
export default function ConveyorSettings({context}:{context:ReturnType<typeof useConveyorController>}){
 const {words,error,theme,setTheme,learning,setLearning,filters,setFilters,task,setTask,mathKind,setMathKind,add,setAdd,subtract,setSubtract,multiply,setMultiply,divide,setDivide,includeZero,setIncludeZero,sound,setSound,captions,setCaptions,material,setMaterial,condition,setCondition,level,setLevel,stopCenter,setStopCenter,count,setCount,max,setMax,deck,setDeck,state,setState,paused,setPaused,message,setMessage,limits,shuffleKey,setShuffleKey,manualIds,setManualIds,latest,syllableMode,universe,suitable,suitableIds,classifiedUniverse,positives,negatives,manualSuitable,manualNegatives,legal,preparation,loadRound,start,answer,active}=context;
 const lexicalOptions=learning.mode!=='exercise'&&learning.mode!=='math'?compatibleFormatOptions([learning],condition==='correct'?['word']:basicFaceFormats,id=>{
  const source=manualIds?context.manualResults.filter(w=>manualIds.includes(w.id)):context.automatic;
  return formatMaterial(source,id).length>=count;
 }):undefined;
 const views=lexicalOptions?formatViews(lexicalOptions,material==='pictures'?'image':'word',id=>setMaterial(id==='image'?'pictures':'words')):learning.mode==='math'?fixedFormatViews('number',!!preparation.deck.length):exerciseViews(words,filters,learning,setLearning,2,'prompt',preparation.deck.find(c=>c.word?.exercise)?.word)??fixedExerciseFaceViews(preparation.deck.find(c=>c.word?.exercise)?.word);
 return <SettingsWindow game="Конвейер" layout={{
  clearTask:()=>{setLearning(initialLearning);setFilters(defaultFilters);setTask('naming');setMaterial('pictures');setCondition('none');setManualIds(null)},
  sample:<ConveyorPreview cards={preparation.deck.map(card=><ConveyorFace key={card.id} card={card} learning={learning} material={material} captions={captions} toggleCaption={()=>setCaptions(!captions)}/>)} options={views} level={level} stopCenter={stopCenter}/> ,
 taskSearch:<TaskSearch game="conveyor" words={words} onPick={preset=>{setTask(preset.learning.mode==='automation'||preset.learning.mode==='differentiation'?'sounds':preset.learning.mode==='any'?'naming':preset.learning.mode);setLearning(preset.learning);setFilters({...preset.filters||defaultFilters});setMaterial(preset.learning.mode==='math'?'math':preset.presentation);setCondition('none');setManualIds(null);setMathKind(preset.learning.math?.kind||'examples');setMax(preset.learning.math?.target||10);setAdd(preset.learning.math?.add!==false);setSubtract(!!preset.learning.math?.subtract);setMultiply(!!preset.learning.math?.multiply);setDivide(!!preset.learning.math?.divide);setCount(preset.count)}}/>,
 contentAs:"section",contentClassName:"settings conveyor-settings",
 material:<><section className="v-settings-section settings-block" data-setup-section="material">

 {['words','pictures'].includes(material)&&<MaterialSettings game="conveyor" readingUnits={learning.mode==='reading'?{value:context.readingUnit,reason:context.readingUnitReason,change:value=>{context.setReadingUnit(value);setManualIds(null)}}:undefined} textDisplayProvided={material==='words'||captions} hideTask words={words} f={filters} setF={part=>setFilters(f=>({...f,...part}))} l={learning} setL={next=>{setLearning(next);setManualIds(null);if(contentKinds(next).some(k=>k!=='words'))setMaterial('words')}}/>}

 {material==='math'&&<MathSettingsPanel allowComposition={false} l={learning} setL={next=>{setLearning(next);const m=next.math!;if(m.kind!==mathKind)setCondition('none');setMathKind(m.kind||'examples');setMax(m.target||10);setAdd(m.add??true);setSubtract(m.subtract??true);setMultiply(m.multiply??false);setDivide(m.divide??false);setIncludeZero(m.includeZero??true)}}/>}
 </section></>,
 task:<><section className="v-settings-section settings-block" data-setup-section="task"><h2>Задание</h2>{learning.mode!=='exercise'&&['words','pictures'].includes(material)&&<>{(material==='words'||captions)&&<TextDisplaySettings l={learning} setL={setLearning}/>}</>}{condition==='material'&&supportsDistractorChoice(learning)&&<label>Неверные ответы<SelectControl value={learning.distractorMode||'similar'} onChange={e=>setLearning(l=>({...l,distractorMode:e.target.value as 'similar'|'varied'}))}><option value="similar">Похожие</option><option value="varied">Разнообразные</option></SelectControl></label>}</section></>,
 rules:<><section className="v-settings-section settings-block" data-setup-section="rules"><h2>Правила игры</h2><QuantitySlider label="Карточек" value={count} min={1} max={material==='math'?24:Math.max(1,Math.min(24,positives.length))} onChange={setCount}/><div className="v-conveyor-speed"><QuantitySlider sliderOnly label="Скорость конвейера" min={1} max={5} value={Math.max(1,speeds.indexOf(level)+1)} valueText={{"very-slow":"Очень медленно",slow:"Медленно",easy:"Умеренно",medium:"Быстро",hard:"Очень быстро"}[level]} onChange={n=>setLevel(speeds[n-1])}/></div><label className="v-choice check"><input type="checkbox" role="switch" checked={stopCenter} onChange={e=>setStopCenter(e.target.checked)}/>Остановка по центру</label>{learning.mode!=='exercise'&&<label>Проверка<SelectControl value={condition} onChange={e=>setCondition(e.target.value)}><option value="none">Без условия — оценивает педагог</option>{!context.speechUnit&&learning.mode!=='structure'&&!learning.namingLanguage&&['words','pictures'].includes(material)&&<option value="material">Подходит к заданию?</option>}{!context.speechUnit&&material==='words'&&<option value="correct">Слово написано без ошибок</option>}{material==='math'&&<option value="math">Равенство верно</option>}</SelectControl></label>}{limits.settings}</section></>,
 
 appearance:<section className="v-settings-section settings-block" data-setup-section="appearance"><h2>Оформление</h2><ThemePicker theme={theme} setTheme={setTheme}/></section>,
 footer:<><SetupPreview restore={context.restore} actions={<><button type="button" className="v-control-button v-icon-button icon-button" onClick={()=>{setManualIds(null);setShuffleKey(k=>k+1)}} aria-label="Перемешать состав" title="Перемешать состав"><Icon name="Shuffle"/></button>{['words','pictures'].includes(material)&&<WordPicker max={24} eligibleIds={positives.map(w=>w.id)} words={[...manualSuitable,...manualNegatives]} selected={preparation.deck.flatMap(c=>c.word?[c.word.id]:[])} onConfirm={ids=>{setManualIds(ids);setCount(ids.length)}}/>}</>}
 message={error||message||preparation.error||(!preparation.deck.length?'Нет подходящих карточек. Измените задание или условия.':condition==='material'&&learning.mode!=='differentiation'&&!negatives.length?'Нет неподходящих карточек для проверки. Измените условия.':undefined)}>
 <MaterialSummary onRemove={context.speechUnit||material==='math'||learning.mode==='exercise'?undefined:i=>{if(condition!=='material'&&count>1&&positives.length<=count)setCount(count-1);setManualIds(null);const card=preparation.deck[i];context.omit(card.word?.label??card.selectionWord?.label??card.text)}} items={preparation.deck.map(c=>({label:c.text}))}/>
 </SetupPreview><button className="v-control-button v-button v-button--primary primary" disabled={!!preparation.error||!legal||(['words','pictures'].includes(material)&&(!positives.length||condition==='material'&&learning.mode!=='differentiation'&&!negatives.length))} data-size="launch" onClick={start}>Начать игру</button></>
 }}/>;
}

