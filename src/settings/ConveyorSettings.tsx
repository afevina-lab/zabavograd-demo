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
import type {useConveyorController} from '../game-controllers/ConveyorController.tsx';
export default function ConveyorSettings({context}:{context:ReturnType<typeof useConveyorController>}){
 const {words,error,theme,setTheme,learning,setLearning,filters,setFilters,task,setTask,mathKind,setMathKind,add,setAdd,subtract,setSubtract,multiply,setMultiply,divide,setDivide,includeZero,setIncludeZero,sound,setSound,captions,setCaptions,material,setMaterial,condition,setCondition,level,setLevel,count,setCount,max,setMax,deck,setDeck,state,setState,paused,setPaused,message,setMessage,limits,shuffleKey,setShuffleKey,manualIds,setManualIds,latest,syllableMode,universe,suitable,suitableIds,classifiedUniverse,positives,negatives,legal,preparation,loadRound,start,answer,active}=context;
 return <SettingsWindow game="Конвейер" layout={{
 taskSearch:<TaskSearch game="conveyor" words={words} onPick={preset=>{setTask(preset.learning.mode==='automation'||preset.learning.mode==='differentiation'?'sounds':preset.learning.mode==='any'?'naming':preset.learning.mode);setLearning(preset.learning);setFilters({...preset.filters||defaultFilters});setMaterial(preset.learning.mode==='math'?'math':preset.presentation);setCondition('none');setManualIds(null);setMathKind(preset.learning.math?.kind||'examples');setMax(preset.learning.math?.target||10);setAdd(preset.learning.math?.add!==false);setSubtract(!!preset.learning.math?.subtract);setMultiply(!!preset.learning.math?.multiply);setDivide(!!preset.learning.math?.divide);setCount(preset.count)}}/>,
 contentAs:"section",contentClassName:"settings conveyor-settings",
 material:<><section className="v-settings-section settings-block" data-setup-section="material"><GameSelect label="Учебная задача" hideLabel value={learning.mode==='exercise'?'exercise':task} onChange={value=>{const next=value;setTask(next);setMaterial(next==='math'?'math':next==='reading'?'words':'pictures');setLearning({...initialLearning,mode:next==='lexical'?'lexical':next==='sounds'?'automation':next==='structure'?'structure':next==='reading'?'reading':next==='exercise'?'exercise':'any'});setCondition('none')}}><option value="naming">Называние</option><option value="lexical">Лексическая тема</option><option value="sounds">Работа со звуками</option><option value="structure">Слоговая структура</option><option value="reading">Чтение</option><option value="math">Математика</option><option value="exercise">Учебные упражнения</option></GameSelect>

 {['words','pictures'].includes(material)&&<MaterialSettings game="conveyor" textDisplayProvided={material==='words'||captions} hideTask words={words} f={filters} setF={part=>setFilters(f=>({...f,...part}))} l={learning} setL={next=>{setLearning(next);setManualIds(null);if(contentKinds(next).some(k=>k!=='words'))setMaterial('words')}}/>}

 {material==='math'&&<MathSettingsPanel allowComposition={false} l={{...initialLearning,mode:'math',math:{kind:mathKind,target:max,add,subtract,multiply,divide,includeZero}}} setL={next=>{const m=next.math!;if(m.kind!==mathKind)setCondition('none');setMathKind(m.kind||'examples');setMax(m.target||10);setAdd(m.add??true);setSubtract(m.subtract??true);setMultiply(m.multiply??false);setDivide(m.divide??false);setIncludeZero(m.includeZero??true)}}/>}
 </section></>,
 task:<><section className="v-settings-section settings-block" data-setup-section="task"><h2>Задание</h2>{learning.mode!=='exercise'&&['words','pictures'].includes(material)&&<><div className="v-stack setup-dependent-field"><GameSelect label="Карточки" ariaLabel="Вид карточек" hideLabel value={material} onChange={setMaterial}><option value="pictures" disabled={syllableMode}>Картинки</option><option value="words">Текст (слова и слоги)</option></GameSelect>{material==='pictures'&&<label className="v-choice check"><input type="checkbox" role="switch" checked={captions} onChange={e=>setCaptions(e.target.checked)}/>Показывать подписи</label>}</div>{(material==='words'||captions)&&<TextDisplaySettings l={learning} setL={setLearning}/>}</>}{condition==='material'&&supportsDistractorChoice(learning)&&<label>Неверные ответы<SelectControl value={learning.distractorMode||'similar'} onChange={e=>setLearning(l=>({...l,distractorMode:e.target.value as 'similar'|'varied'}))}><option value="similar">Похожие</option><option value="varied">Разнообразные</option></SelectControl></label>}<QuantitySlider label="Карточек" value={count} min={1} max={material==='math'?24:Math.max(1,Math.min(24,positives.length))} onChange={setCount}/></section></>,
 rules:<><section className="v-settings-section settings-block" data-setup-section="rules"><h2>Правила игры</h2><label>Скорость конвейера<SelectControl icon="speed" value={level} onChange={e=>setLevel(e.target.value as ConveyorLevel)}><option value="easy">Простой — остановка в центре</option><option value="medium">Средний — очень медленно</option><option value="hard">Сложный — быстрее</option></SelectControl></label>{learning.mode!=='exercise'&&<label>Проверка<SelectControl value={condition} onChange={e=>setCondition(e.target.value)}><option value="none">Без условия — оценивает педагог</option>{['words','pictures'].includes(material)&&<option value="material">Подходит к заданию?</option>}{material==='words'&&<option value="correct">Слово написано без ошибок</option>}{material==='math'&&<option value="math">Равенство верно</option>}</SelectControl></label>}{limits.settings}</section></>,
 
 appearance:<section className="v-settings-section settings-block" data-setup-section="appearance"><h2>Оформление</h2><ThemePicker theme={theme} setTheme={setTheme}/></section>,
 footer:<><SetupPreview actions={<><button type="button" className="v-control-button v-icon-button icon-button" onClick={()=>{setManualIds(null);setShuffleKey(k=>k+1)}} aria-label="Перемешать состав" title="Перемешать состав"><Icon name="Return1"/></button>{['words','pictures'].includes(material)&&<WordPicker max={24} eligibleIds={positives.map(w=>w.id)} words={[...positives,...negatives]} selected={preparation.deck.flatMap(c=>c.word?[c.word.id]:[])} onConfirm={ids=>{setManualIds(ids);setCount(ids.length)}}/>}</>}
 message={error||message||preparation.error||(!preparation.deck.length?'Нет подходящих карточек. Измените задание или условия.':condition==='material'&&learning.mode!=='differentiation'&&!negatives.length?'Нет неподходящих карточек для проверки. Измените условия.':undefined)}>
 <MaterialSummary items={preparation.deck.map(c=>({label:c.text}))}/>
 </SetupPreview><button className="v-control-button v-button v-button--primary primary" disabled={!!preparation.error||!legal||(['words','pictures'].includes(material)&&(!positives.length||condition==='material'&&learning.mode!=='differentiation'&&!negatives.length))} data-size="launch" onClick={start}>Начать игру</button></>
 }}/>;
}
