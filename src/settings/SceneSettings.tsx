import {numericPairOptions,numericPairFormats,resolveNumericPairFormat,formatOptions} from './format-registry.ts';
import {taskFormatOptions} from './format-compatibility.ts';
import {basicFaceFormats} from './format-registry.ts';
import {WordPicker} from '../WordPicker.tsx';
import {IconButton} from '../visual/primitives/Buttons.tsx';
import {SamplePicker,viewOption,formatViews,fixedFormatViews,type ViewOption} from '../visual/compositions/SamplePicker.tsx';
import {useSettingsAlbum} from './SettingsAlbumContext.tsx';
import {useCallback} from 'react';
import {SettingsFrame} from './GameSettings.tsx';
import {SettingsWindow} from '../design-system/SettingsWindow.tsx';
import {MaterialSummary} from '../design-system/MaterialSummary.tsx';
import {SetupPreview} from '../design-system/SetupPreview.tsx';
import {ThemePicker} from '../design-system/ThemePicker.tsx';
import {TaskSearch} from '../TaskSearch.tsx';
import {MaterialSettings} from '../MaterialSettings.tsx';
import {GameSelect} from '../GameSelect.tsx';
import {QuantitySlider} from '../QuantitySlider.tsx';
import {defaultFilters} from '../model.ts';
import {initialLearning} from '../learning.ts';
import {acceptsSceneTask} from './sceneTasks.ts';
import type {TaskPreset} from '../task-presets.ts';
import type {useSceneSetup} from '../phaser/useSceneSetup.tsx';
import {WordBoard} from '../phaser/WordScene.tsx';
import {Piece} from '../phaser/Domino.tsx';

function ScenePicker({name,options}:{name:string;options:ViewOption[]}){
 const album=useSettingsAlbum();
 return <SamplePicker name={name} options={options.map(option=>({
  ...option,choose:()=>{if(/^\d/.test(option.label))album?.markManualGame('quantity');option.choose()}
 }))}/>;
}

export function SceneSettings({setup:c,start}:{setup:ReturnType<typeof useSceneSetup>;start:()=>void}){
 const {kind,title,words,filters,setFilters,learning,setLearning,limits,size,setSize,count,setCount,format,setFormat,preview,selection,problem}=c;
 const config=limits.configuration;
 const accepts=useCallback((p:TaskPreset)=>acceptsSceneTask(kind,p),[kind]);
 const step=c.example?.step??preview[0],faces=c.example?.faces??c.faces;
 const dots=c.numeric;
 const views=dots?[]:c.figures||c.sceneView||learning.namingLanguage&&format==='images'?fixedFormatViews(c.sceneView==='outline'?'outline':c.sceneView==='silhouette'?'silhouette':'image',!problem):formatViews(taskFormatOptions(words,filters,learning,basicFaceFormats,c.required),format==='images'?'image':'word',id=>setFormat(id==='image'?'images':'words'));
 const numericOptions=numericPairOptions();
 const options=dots?formatViews(formatOptions(numericOptions.map(o=>o.faces[0])),numericPairFormats[resolveNumericPairFormat(format)][0],id=>{
  const option=numericOptions.find(o=>o.faces[0]===id);if(option)setFormat(option.id);
 }):
 kind==='domino'?views:[...views,...(kind==='eye'?[3,4,5,6,7,8]:[3,4,5]).map(n=>viewOption(kind==='eye'?n+' на карте':n+' в группе',size===n,()=>setSize(n),n===3))];
 return <SettingsFrame port={{
  route:kind,odd:kind==='odd'?{figures:c.figures,contrast:c.contrast,rules:c.rules,pairs:c.pairs,sound:c.sound,sounds:c.sounds,select:c.setOddSound}:undefined,game:'memory',standalone:dots,words,learning,filters,quantity:kind==='eye'?size:count,selection,
  seconds:config.seconds,setSeconds:config.setSeconds,timed:config.timed,lives:config.withLives,lifeCount:config.lifeCount,
  setMaterialLevel:n=>setLearning(l=>({...l,materialDifficulty:n})),
  setGameProfile:(r,m)=>{
   setLearning(l=>({...l,gameDifficulty:r.level,gameDifficultyResolved:r.resolvedLevel}));
   if(!m?.quantity&&kind==='eye')setSize([3,4,5,6,8][r.resolvedLevel-1]);
  }
 }}>
 <SettingsWindow game={title} layout={{
  clearTask:()=>{setLearning(initialLearning);setFilters(defaultFilters);c.setTaskName('')},
  taskSearch:<TaskSearch game="memory" words={words} accept={accepts} onPick={p=>{
   c.setOddSound('');setLearning({...p.learning,sceneView:p.perception==='noise'?undefined:p.perception});setFilters({...defaultFilters,...p.filters});c.setTaskName(p.title);
   if(p.learning.exercise?.task==='number-quantity')setFormat('dots');
   else if(dots||p.presentation==='words')setFormat(p.presentation==='words'?'words':'images');
  }}/>,
  material:c.figures||c.contrast?<p>{c.task}</p>:dots?<p>Сопоставляйте количества от 0 до 6. Пустая половинка означает ноль.</p>:<section className="v-settings-section settings-block" data-setup-section="material">
   <MaterialSettings game="memory" words={words} f={filters} setF={part=>setFilters(f=>({...f,...part}))} l={learning} setL={setLearning}/>
  </section>,
  sample:<div className="scene-sample" aria-label="Пример задания">{problem&&!c.example?<p>{problem}</p>:kind==='domino'?
   <div className="bone-sample"><Piece bone={[1,2]} words={faces}/><Piece bone={[2,4]} words={faces}/></div>:
   step&&<WordBoard kind={kind} pictures={format==='images'} step={step} disabled choose={()=>{}}/>}
   <ScenePicker name={kind==='eye'?'Вид и количество элементов':kind==='domino'?(dots?'Вид первой половины костяшки':'Вид костяшек'):'Вид и размер группы'} options={options}/>
  </div>,
  rules:<section className="v-settings-section settings-block" data-setup-section="rules">
   {kind==='domino'&&<GameSelect label="Соперники" value={c.opponentMode} onChange={c.setOpponent}>
    <option value="computer">С компьютером</option>
    {[2,3,4].map(n=><option key={n} value={n}>{n} игрока на одном устройстве</option>)}
   </GameSelect>}
   <QuantitySlider label={kind==='domino'?'Количество партий':'Количество заданий'} min={1} max={20} value={count} onChange={setCount}/>
   {limits.settings}
  </section>,
  task:<p>{c.task}</p>,
  appearance:<section className="v-settings-section settings-block" data-setup-section="appearance"><ThemePicker theme={c.theme} setTheme={c.setTheme}/></section>,
  footer:<><SetupPreview message={problem||undefined} actions={<><IconButton label="Перемешать состав" icon="Shuffle" onClick={c.shuffle} disabled={dots}/>
    {!dots&&!c.figures&&<WordPicker words={c.editable} selected={learning.approvedWordIds??selection.filter(w=>c.editable.some(v=>v.id===w.id)).map(w=>w.id)} max={kind==='domino'?7:100} onConfirm={ids=>setLearning(l=>({...l,selectionMode:ids.length?'approved':undefined,approvedWordIds:ids}))}/>}</>}>
   <MaterialSummary items={dots?[]:selection.map(w=>({label:w.label}))}/>
  </SetupPreview><button className="v-control-button v-button v-button--primary primary" data-size="launch" disabled={!!problem} onClick={start}>Начать игру</button></>
 }}/>
 </SettingsFrame>;
}
