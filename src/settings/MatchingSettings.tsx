import {includesReading,includesSyllables} from '../reading.ts';
import {derivedFormats,isDerivedFormat,matchingModes} from '../derived-formats.ts';
import {hasFormatMaterial,lexicalFormats,formatLabel} from './format-registry.ts';
import {faceFormatOptions} from './format-compatibility.ts';
import {exerciseViews} from './exerciseViews.ts';
import {viewOption,formatViews,fixedFormatViews} from '../visual/compositions/SamplePicker.tsx';
import {initialLearning} from '../learning.ts';
import {GameSample} from '../visual/compositions/GameSample.tsx';
import { TaskSearch } from "../TaskSearch.tsx";
import { PickerDialog } from "../design-system/PickerDialog.tsx";
import { SetupAddButton } from "../design-system/SetupAddButton.tsx";
import { SelectControl, selectIcon } from "../design-system/SelectControl.tsx";
import { MaterialSummary } from "../design-system/MaterialSummary.tsx";
import { SettingsWindow } from "../design-system/SettingsWindow.tsx";
import { SetupPreview } from "../design-system/SetupPreview.tsx";
import { GameSelect } from "../GameSelect.tsx";
import { TextDisplaySettings } from "../TextDisplaySettings.tsx";
import { MaterialSettings } from "../MaterialSettings.tsx";
import { WordPicker } from "../WordPicker.tsx";
import { defaultFilters } from "../model.ts";
import { QuantitySlider } from "../QuantitySlider.tsx";
import { Icon } from "../visual/primitives/Icon.tsx";
import { ThemePicker } from "../design-system/ThemePicker.tsx";
import type {useMatchingController} from '../game-controllers/MatchingController.tsx';
import type {Word} from '../material-types.ts';
function quantityLabel(word:Word){const exercise=word.exercise;if(!exercise||exercise.task!=='number-quantity')return null;const q=exercise.prompt.kind==='quantity'?exercise.prompt:exercise.response.kind==='quantity'?exercise.response:null;return q?String(q.count)+' — '+[...new Set(q.labels||[])].join(', '):null;}
export default function MatchingSettings({context}:{context:ReturnType<typeof useMatchingController>}){
 const {roundPlan,words,error,families,familyError,learning,setLearning,filters,setFilters,theme,setTheme,mode,setMode,size,setSize,count,setCount,manual,setManual,session,setSession,bank,setBank,placements,setPlacements,selected,setSelected,message,setMessage,paused,setPaused,checkMode,setCheckMode,verdict,setVerdict,finished,setFinished,captions,setCaptions,limits,drag,displayMode,setDisplayMode,groupDialog,available,manualCandidates,manualDisplayCandidates,kind,captionMode,visualWords,manualVisualWords,prepared,busy,shuffleKey,setShuffleKey,chosenGroups,setChosenGroups,familyCandidates,familyAvailable,candidates,displayCandidates,selectedGroups,groups,maxCount,setupError,placed,remaining,complete,loadRound,start,place,check,retry,remove,resize}=context;
 const numbersReady=learning.mode==='math'&&groups.length>0&&groups.every(group=>group.elements.every(({word})=>hasFormatMaterial(word,'number')));
 const faceChoices=faceFormatOptions(available,learning,includesReading(learning)?['word','image']:lexicalFormats,[displayMode.endsWith('-word')?'word':'image'],count*roundPlan.rounds);
 return <SettingsWindow game="Соотнесение" layout={{
  clearTask:()=>{setLearning(initialLearning);setFilters(defaultFilters)},
  sample:<GameSample exerciseFaceOptions={learning.mode!=='exercise'?undefined:(word,answer)=>exerciseViews(words,filters,learning,setLearning,count*roundPlan.rounds,answer?'response':'prompt',word)} options={learning.mode!=='math'&&learning.mode!=='exercise'?formatViews(faceChoices,kind||(displayMode.startsWith('word-')?'word':'image'),v=>{
   setMode(isDerivedFormat(v)?matchingModes[v]:'reading');if(v==='noise')setSize(2);
   setDisplayMode((v==='word'?'word':'image')+'-'+(kind||isDerivedFormat(v)?'image':displayMode.split('-')[1]));
  }):learning.mode==='math'?fixedFormatViews('number',numbersReady):undefined} centerOptions={learning.mode!=='math'&&learning.mode!=='exercise'?formatViews(faceFormatOptions(available,learning,kind?['image']:['image','word'],[displayMode.startsWith('word-')?'word':'image'],count*roundPlan.rounds),kind?'image':displayMode.endsWith('-word')?'word':'image',v=>{
   if(!kind)setDisplayMode(displayMode.split('-')[0]+'-'+v);
  }):learning.mode==='math'?fixedFormatViews('number',numbersReady):undefined} game="matching" words={groups[0]?.elements.map(e=>e.word)||[]} mode={groups[0]?.elements.map(e=>e.appearance).join('-')||displayMode} caption={captions&&displayMode==='image-image'&&!kind} toggle={learning.mode!=='math'&&learning.mode!=='exercise'&&!kind&&displayMode==='image-image'?()=>setCaptions(!captions):undefined}/>,
 taskSearch:<TaskSearch game="matching" words={words} onPick={preset=>{setLearning(preset.learning);setFilters({...preset.filters||defaultFilters});setMode(preset.perception&&isDerivedFormat(preset.perception)?matchingModes[preset.perception]:'reading');setSize(2);setDisplayMode(preset.presentation==='pictures'?'image-image':'word-word');setChosenGroups(null);setCount(Math.max(1,Math.min(20,preset.count)))}}/>,
 contentAs:"main",contentClassName:"matching-setup settings",
 material:<><section className="v-settings-section settings-block" data-setup-section="material"><MaterialSettings game="matching" textDisplayProvided={!kind&&(displayMode!=='image-image'||captions)} words={words} l={learning} setL={l=>{setLearning(l);if(l.mode==='math'){setSize(2);setDisplayMode('word-word')}else if(l.mode!=='lexical'&&mode==='family'){setMode('reading');setSize(2)}if(l.mode==='reading'&&learning.mode!=='reading'||l.contentKinds?.some(k=>k!=='words')){setMode('reading');setSize(2);setDisplayMode(l.contentKinds?.some(k=>k!=='words')?'word-word':'word-image')}}} f={filters} setF={part=>setFilters(f=>({...f,...part}))}/></section></>,
 task:<><section className="v-settings-section settings-block" data-setup-section="task"><h2>Задание</h2>{learning.mode!=='math'&&learning.mode!=='exercise'&&!kind&&displayMode==='image-image'&&<label className="v-choice check"><input type="checkbox" role="switch" checked={captions} onChange={e=>setCaptions(e.target.checked)}/>Подписи к исходным картинкам</label>}{learning.mode!=='math'&&learning.mode!=='exercise'&&!kind&&(displayMode!=='image-image'||captions)&&<TextDisplaySettings l={learning} setL={setLearning}/>}{learning.mode!=='math'&&learning.mode!=='exercise'&&<label>Соотнести<SelectControl icon={selectIcon("Задание")} aria-label="Задание" aria-invalid={mode==='family'&&!familyAvailable||undefined} value={mode} onChange={e=>{setMode(e.target.value);setMessage('');if(e.target.value==='reading'||e.target.value==='noise')resize(2);else if(e.target.value!=='manual'&&size>3)resize(3)}}>{familyAvailable&&<option value="family">{size===3?'Самец — самка — детёныш':'Животное — детёныш'}</option>}{mode==='family'&&!familyAvailable&&<option value="family" disabled>Выберите условия</option>}{derivedFormats.map(value=><option key={value} value={matchingModes[value]} disabled={!!faceChoices.find(o=>o.id===value)?.reason}>{size===3&&value!=='noise'?'Картинка — контур — силуэт':'Картинка — '+formatLabel(value).toLocaleLowerCase('ru')}</option>)}<option value="reading">Одинаковые элементы</option><option value="manual">Свои группы</option></SelectControl></label>}
 {learning.mode!=='math'&&(mode==='family'||mode==='manual'||!!kind&&kind!=='noise')&&<QuantitySlider label="Элементов в группе (включая опору)" value={size} min={2} max={mode==='manual'?5:3} disabled={busy} onChange={resize}/>}
 {learning.mode!=='math'&&mode==='manual'?<section><SetupAddButton data-field-state={setupError?'required':'ready'} className={setupError?'is-required':''} aria-invalid={!!setupError} onClick={()=>groupDialog.current?.showModal()}>Настроить группы</SetupAddButton><PickerDialog ref={groupDialog} label="Настроить группы" onConfirm={()=>groupDialog.current?.close()} onCancel={()=>groupDialog.current?.close()} cancelLabel={null}><h2>Настроить группы</h2>{manual.map((row,i)=><fieldset className="v-settings-section settings-block" key={i}><legend>Группа {i+1}</legend><div className="v-matching-manual matching-manual">{row.map((id,j)=><label key={j}>{j===0?'Опора':'Ответ '+j}<SelectControl value={id} disabled={busy} onChange={e=>setManual(rows=>rows.map((r,k)=>k===i?r.map((v,l)=>l===j?e.target.value:v):r))}><option value="">Выберите слово</option>{available.map(w=><option key={w.id} value={w.id}>{w.label}</option>)}</SelectControl></label>)}</div><button type="button" className="v-control-button v-button v-button--secondary secondary" disabled={busy||manual.length===1} onClick={()=>setManual(rows=>rows.filter((_,j)=>j!==i))}>Удалить группу</button></fieldset>)}<button type="button" className="v-control-button v-button v-button--secondary secondary" disabled={busy||manual.length>=20} onClick={()=>setManual(rows=>[...rows,Array(size).fill('')])}>Добавить группу</button></PickerDialog></section>:null}
 </section></>,
 rules:<><section className="v-settings-section settings-block" data-setup-section="rules"><h2>Правила игры</h2>{(learning.mode==='math'||mode!=='manual')&&<QuantitySlider label="Количество групп" value={count} min={1} max={Math.max(1,learning.mode==='math'?Math.min(20,available.length):maxCount)} onChange={setCount}/>}<label>Проверка<SelectControl icon={selectIcon("Проверка")} aria-label="Проверка" value={checkMode} onChange={e=>setCheckMode(e.target.value)}><option value="instant">Сразу</option><option value="correct">В конце с исправлением</option><option value="finish">В конце с результатом</option></SelectControl></label>
 {roundPlan.settings(Math.max(1,Math.floor(maxCount/Math.max(1,count))))}{limits.settings}
 </section></>,
 
 appearance:<section className="v-settings-section settings-block" data-setup-section="appearance"><h2>Оформление</h2><ThemePicker theme={theme} setTheme={setTheme}/></section>,
 footer:<><SetupPreview restore={context.restore}
 actions={<><button type="button" className="v-control-button v-icon-button icon-button" onClick={()=>{if(kind)prepared.shuffle();else{setChosenGroups(null);setShuffleKey(k=>k+1)}}} aria-label="Перемешать состав" title="Перемешать состав"><Icon name="Shuffle"/></button><WordPicker max={8} words={kind?manualVisualWords:manualDisplayCandidates.map(g=>({...g.elements[0]?.word,id:g.id,label:quantityLabel(g.elements[0].word)||g.elements.map(e=>e.word.label).join(' — ')}))} selected={kind?groups.map(g=>g.id):selectedGroups.map(g=>g.id)} onConfirm={ids=>{setCount(ids.length);if(kind)prepared.select(ids);else setChosenGroups({source:manualCandidates,ids})}}/></>}
 message={error||familyError||setupError||(prepared.busy?'Подбираем '+count+' групп, проверено '+prepared.done:!groups.length?(message||'Нет полных групп. Измените тему или составьте группы вручную.'):undefined)}>
 <MaterialSummary onRemove={learning.mode==='math'||learning.mode==='exercise'||mode==='manual'?undefined:i=>context.omit(groups.flatMap(g=>g.elements)[i].word.label)} items={learning.exercise?.task==='number-quantity'&&learning.mode==='exercise'?groups.map(g=>({label:quantityLabel(g.elements[0].word)||g.elements[0].word.label})):groups.flatMap(g=>g.elements.map(e=>({label:e.word.label})))} empty="Нет полных групп. Измените тему или составьте группы вручную."/>
 </SetupPreview><button className="v-control-button v-button v-button--primary primary" disabled={prepared.busy||!!setupError||!!error} data-size="launch" onClick={start}>Начать игру</button></>,
 supplementary:(prepared.busy||prepared.cancelled)?<>{prepared.busy&&<button className="v-control-button v-button v-button--secondary secondary" onClick={prepared.cancel}>Отменить подготовку</button>}{prepared.cancelled&&<button className="v-control-button v-button v-button--secondary secondary" onClick={prepared.retry}>Подготовить снова</button>}</>:undefined
 }}/>;
}

