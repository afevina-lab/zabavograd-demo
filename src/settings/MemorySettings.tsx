import {arithmeticFace} from '../math-material.ts';
import {FitCopy} from '../visual/primitives/FitCopy.tsx';
import {faceFormatOptions} from './format-compatibility.ts';
import {derivedFormats,isDerivedFormat} from '../derived-formats.ts';
import {displayDescriptor,hasFormatMaterial,lexicalFormats,formatLabel,type FormatId} from './format-registry.ts';
import {exerciseViews} from './exerciseViews.ts';
import {MaterialSummary} from '../design-system/MaterialSummary.tsx';
import {viewOption,formatViews,fixedFormatViews} from '../visual/compositions/SamplePicker.tsx';
import {initialLearning} from '../learning.ts';
import {GameSample} from '../visual/compositions/GameSample.tsx';
import { TaskSearch } from "../TaskSearch.tsx";
import { SettingsWindow, SettingsGroup } from "../design-system/SettingsWindow.tsx";
import { SetupPreview } from "../design-system/SetupPreview.tsx";
import { GameSelect } from "../GameSelect.tsx";
import { TextDisplaySettings } from "../TextDisplaySettings.tsx";
import { DerivedArtwork } from "../design-system/DerivedArtwork.tsx";
import { QuantitySlider } from "../QuantitySlider.tsx";
import { Icon } from "../visual/primitives/Icon.tsx";
import { ThemePicker } from "../design-system/ThemePicker.tsx";
import { ChallengeSettings as Challenges } from "../design-system/ChallengeSettings.tsx";
import { compatibleMemoryMode, includesReading, includesSyllables } from "../reading.ts";
import { CardArtwork } from "../CardArtwork.tsx";
import { defaultFilters, type MemoryMode } from "../model.ts";
import { MaterialSettings } from "../MaterialSettings.tsx";
import type {useMemoryController} from '../game-controllers/MemoryController.tsx';
export default function MemorySettings({context}:{context:ReturnType<typeof useMemoryController>}){
 const {readPrefs,prefs,formatTime,lifeCount,setLifeCount,lifeMode,setLifeMode,stageRef,cameraRef,requestedMode,setMode,captions,setCaptions,learning,setLearning,settingsOpen,setSettingsOpen,mode,derivedKind,gameRoot,deal,setDeal,soundOn,setSoundOn,roundPlan,rounds,setRounds,sessionStats,playSound,nextRound,words,loadError,filters,setFilters,pairs,setPairs,theme,setTheme,preview,setPreview,timed,setTimed,seconds,setSeconds,withLives,setWithLives,selectionOverride,setSelectionOverride,round,setRound,paused,setPaused,previewLeft,setPreviewLeft,showPicker,setShowPicker,chosen,setChosen,search,setSearch,message,setMessage,pairAnimating,setPairAnimating,matchedKey,undo,pausedRef,rawPool,rawManualPool,prepared,manualPool,pool,automaticSelection,overrideCurrent,selection,manual,active,setFilter,launchMemory,start,shuffle,openPicker}=context;
 const {automatic,backStyle,setBackStyle,wordOnLeft,setWordOnLeft}=context;
 const numbersReady=learning.mode==='math'&&selection.length>0&&selection.every(word=>hasFormatMaterial(word,'number'));
 const wordsOnly=learning.mode==='math'||learning.mode==='exercise';
 const leftWord=mode==='word-word'||mode==='word-image'&&wordOnLeft;
 const centerWord=mode==='word-word'||mode==='word-image'&&!wordOnLeft;
 const selectedLeft:FormatId=leftWord?'word':derivedKind||'image';
 const selectedCenter:FormatId=centerWord?'word':'image';
 const leftAllowed=includesReading(learning)?['image','word'] as const:lexicalFormats;
 const centerAllowed=derivedKind?['image'] as const:['image','word'] as const;
 const faceChoices=faceFormatOptions(automatic,learning,leftAllowed,[selectedCenter],pairs*rounds);
 const leftOptions=active||wordsOnly?undefined:formatViews(faceChoices,selectedLeft,v=>{
  if(v==='image'){setWordOnLeft(false);setMode(centerWord||includesReading(learning)?'word-image':'image-image')}
  else if(v==='word'){setWordOnLeft(true);setMode(centerWord?'word-word':'word-image')}
  else if(isDerivedFormat(v)){setMode(`image-${v}`)}
 });
 const centerOptions=active||wordsOnly?undefined:[
  ...formatViews(faceFormatOptions(automatic,learning,centerAllowed,[selectedLeft],pairs*rounds),selectedCenter,v=>{
   if(v==='image'){setWordOnLeft(true);setMode(leftWord||includesReading(learning)?'word-image':derivedKind?mode:'image-image')}
   else if(v==='word'){setWordOnLeft(false);setMode(leftWord?'word-word':'word-image')}
  }),
  ...centerWord?[]:[viewOption('Подпись слова',captions,()=>setCaptions(!captions),true)]
 ];
 return <SettingsWindow game="Мемори" layout={{
  clearTask:()=>{setLearning(initialLearning);setFilters(defaultFilters)},
  sample:<GameSample renderFace={learning.mode==='math'?(word,answer)=>{
   const face=arithmeticFace(word,answer);
   return <strong><FitCopy game material={displayDescriptor(face)}>{face.text}</FitCopy></strong>;
  }:undefined} exerciseFaceOptions={active||learning.mode!=='exercise'?undefined:(word,answer)=>exerciseViews(words,filters,learning,setLearning,pairs*rounds,answer?'response':'prompt',word)} game="memory" words={selection} mode={mode} caption={captions}
   options={!active&&learning.mode==='math'?fixedFormatViews('number',numbersReady):leftOptions} centerOptions={!active&&learning.mode==='math'?fixedFormatViews('number',numbersReady):centerOptions} wordOnLeft={wordOnLeft}
   toggle={!active&&!wordsOnly&&!centerWord?()=>setCaptions(!captions):undefined}
   backStyle={backStyle} backOptions={active?undefined:(['numbers','colors','shapes'] as const).map((value,i)=>viewOption(['Числа','Цвета','Фигуры'][i],backStyle===value,()=>setBackStyle(value)))}/>,
 taskSearch:<TaskSearch game="memory" words={words} onPick={preset=>{setLearning(preset.learning);setFilters({...preset.filters||defaultFilters});setMode(compatibleMemoryMode(preset.perception&&isDerivedFormat(preset.perception)?`image-${preset.perception}`:preset.presentation==='pictures'?'image-image':'word-word',preset.learning));setPairs(Math.max(3,Math.min(8,preset.count)))}}/>,
 contentAs:"aside",contentClassName:"settings",
 material:<><SettingsGroup disabled={!!active}><section className="v-settings-section settings-block" data-setup-section="material"><MaterialSettings game="memory" textDisplayProvided={mode==='word-word'||mode==='word-image'||captions} words={words} f={filters} setF={setFilter} l={learning} setL={setLearning}/>

 </section></SettingsGroup></>,
 task:<><SettingsGroup disabled={!!active}><section className="v-settings-section settings-block" data-setup-section="task"><h2>Задание</h2>
 {learning.mode!=='exercise'&&<><GameSelect label="Отображение" ariaLabel="Режим карточек" value={mode} onChange={value=>setMode(value as MemoryMode)}><option value="word-word">{learning.mode==='math'?'Задание — ответ':'Слово — слово'}</option><option value="word-image" disabled={learning.mode==='math'||includesSyllables(learning)}>Слово — картинка</option><option value="image-image" disabled={learning.mode==='math'||includesReading(learning)||includesSyllables(learning)}>Картинка — картинка</option>{derivedFormats.map(kind=><option key={kind} value={`image-${kind}`} disabled={learning.mode==='math'||includesReading(learning)||includesSyllables(learning)||!!faceChoices.find(o=>o.id===kind)?.reason}>Картинка — {formatLabel(kind).toLocaleLowerCase('ru')}</option>)}</GameSelect>{mode.startsWith('image-')&&<label className="v-choice check"><input type="checkbox" role="switch" checked={captions} onChange={e=>setCaptions(e.target.checked)}/>С подписями</label>} {learning.mode!=='math'&&(mode==='word-word'||mode==='word-image'||captions)&&<TextDisplaySettings l={learning} setL={setLearning}/>} </>} </section></SettingsGroup></>,
 rules:<><SettingsGroup disabled={!!active}><section className="v-settings-section settings-block" data-setup-section="rules"><h2>Правила игры</h2><QuantitySlider label="Количество пар" value={pairs} min={3} max={Math.max(3,Math.min(10,Math.floor(rawPool.length/rounds)))} onChange={setPairs}/><QuantitySlider label="Количество раундов" value={rounds} min={1} max={Math.max(1,Math.min(10,Math.floor(rawPool.length/Math.max(3,pairs))))} onChange={setRounds}/><label className="v-choice check preview-check"><input type="checkbox" role="switch" aria-label="Предпоказ на 20 секунд" checked={preview} onChange={e=>setPreview(e.target.checked)}/><span>Предпоказ <span className="v-preview-duration">на 20 секунд</span></span></label>
 <Challenges lifeCount={lifeCount} setLifeCount={setLifeCount} timed={timed} setTimed={setTimed} seconds={seconds} setSeconds={setSeconds} lives={withLives} setLives={setWithLives} lifeMode={lifeMode} setLifeMode={setLifeMode}/></section></SettingsGroup></>,
 
 appearance:<section className="v-settings-section settings-block" data-setup-section="appearance"><h2>Оформление</h2><ThemePicker theme={theme} setTheme={v=>{setTheme(v);setDeal(n=>n+1)}}/></section>,
 footer:<><SetupPreview restore={context.restore} actions={<><button type="button" className="v-control-button v-icon-button icon-button" title="Перемешать состав" aria-label="Перемешать состав" onClick={shuffle} disabled={rawPool.length<pairs}><Icon name="Shuffle"/></button><button type="button" className="v-control-button v-icon-button icon-button" title="Выбрать слова вручную" aria-label="Выбрать слова вручную" onClick={openPicker}><Icon name="Pencil"/></button></>}
 message={loadError||(derivedKind&&prepared.busy?`Готовим изображения: проверено ${prepared.done}, нужно ${pairs*rounds}`:derivedKind&&prepared.cancelled?'Подготовка отменена.':!selection.length?'Недостаточно слов. Измените фильтры или количество пар.':undefined)}>
 <MaterialSummary onRemove={active||learning.mode==='math'||learning.mode==='exercise'?undefined:i=>{if(rounds===1&&pairs>3&&pool.length<=selection.length)setPairs(pairs-1);context.omit(selection[i].label)}} items={selection.map(w=>{const e=w.exercise,q=e?.task==='number-quantity'?(e.prompt.kind==='quantity'?e.prompt:e.response.kind==='quantity'?e.response:null):null;return q?String(q.count)+' — '+[...new Set(q.labels||[])].join(', '):w.label}).map(label=>({label}))}/>
 </SetupPreview>{!active?<button className="v-control-button v-button v-button--primary primary start" data-size="launch" onClick={()=>start()} disabled={selection.length!==pairs*rounds||!!loadError}>{round?'Начать заново':'Начать игру'}</button>:<button className="v-control-button v-button v-button--secondary secondary start" onClick={()=>{setPaused(true);setMessage('Чтобы изменить учебные параметры, завершите текущий раунд.');}}>Настройки текущего раунда</button>}</>,
 supplementary:derivedKind&&<div className="v-material-preparation material-preparation">{prepared.busy&&<button className="v-control-button v-button v-button--secondary secondary" onClick={prepared.cancel}>Отменить подготовку</button>}{prepared.cancelled&&<button className="v-control-button v-button v-button--secondary secondary" onClick={prepared.retry}>Подготовить снова</button>}{!prepared.busy&&selection.length>0&&<details className="v-filter-details filter-details"><summary>Посмотреть пары перед игрой</summary><div className="v-derived-preview derived-preview">{selection.slice(0,pairs).map(w=><div key={w.id}><CardArtwork image={w.variants![0]} label={w.label}/><DerivedArtwork image={w.variants![0]} kind={derivedKind}/><small>{w.label}</small></div>)}</div></details>}</div>
 }}/>;
}
