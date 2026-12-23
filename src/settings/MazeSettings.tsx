import {useMemo} from 'react';
import {compatibleFormatOptions} from './format-compatibility.ts';
import {basicFaceFormats} from './format-registry.ts';
import {mazeWordPools} from '../maze-material.ts';
import {partitionDifferentiation} from '../task-material-policy.ts';
import {exerciseViews} from './exerciseViews.ts';
import {mazeMode} from './compatibility.ts';
import {viewOption,formatViews,fixedFormatViews} from '../visual/compositions/SamplePicker.tsx';
import {mazeDirectionLabel} from '../maze.ts';
import {initialLearning} from '../learning.ts';
import {GameSample} from '../visual/compositions/GameSample.tsx';
import {useSettingsAlbum} from './SettingsAlbumContext.tsx';
import type {useMazeController} from '../game-controllers/MazeController.tsx';
import {TaskSearch} from '../TaskSearch.tsx';
import {MaterialSettings} from '../MaterialSettings.tsx';
import {SettingsWindow} from '../design-system/SettingsWindow.tsx';
import {ThemePicker} from '../design-system/ThemePicker.tsx';
import {SetupPreview} from '../design-system/SetupPreview.tsx';
import {MaterialSummary} from '../design-system/MaterialSummary.tsx';
import {SelectControl} from '../design-system/SelectControl.tsx';
import {Button,IconButton} from '../visual/primitives/Buttons.tsx';
import {ToggleGroup} from '../visual/primitives/ToggleGroup.tsx';
import {WordPicker} from '../WordPicker.tsx';
import {defaultFilters} from '../model.ts';
import {supportsDistractorChoice} from '../task-material-policy.ts';
import {MAZE_GRIDS,fixedMazeDimensions,type MazeMode,type MazeArrowPresentation,type MazeDirectionDisplay} from '../maze.ts';
export default function MazeSettings({context:c}:{context:ReturnType<typeof useMazeController>}){
 const album=useSettingsAlbum();
 const formats=useMemo(()=>c.learning.mode==='math'||c.learning.mode==='exercise'?[]:compatibleFormatOptions([c.learning],basicFaceFormats,id=>{
  const {yes,no}=mazeWordPools(c.words,c.filters,c.learning,id==='image'?'pictures':'words',c.mode);
  if(c.mode==='arrows')return yes.length>0;
  if(c.learning.mode==='differentiation')return c.learning.sounds.some(sound=>{const p=partitionDifferentiation(yes.flatMap(card=>card.word?[card.word]:[]),c.learning,sound);return p.yes.length&&p.no.length});
  return yes.length>0&&no.length>0;
 }),[c.words,c.filters,c.learning,c.mode]);
 const selectFormat=(id:string)=>c.setMaterial(id==='image'?'pictures':'words');
 const chosen=c.learning.selectionMode==='approved'?(c.learning.approvedWordIds||[]):[];
 return <SettingsWindow game="Лабиринт" layout={{
  clearTask:()=>{c.setLearning(initialLearning);c.setFilters(defaultFilters);c.setMaterialOverride(null)},
  sample:<GameSample options={formats.length?formatViews(formats,c.material==='pictures'?'image':'word',selectFormat):c.learning.mode==='math'?fixedFormatViews('number',!!c.preparation.round):undefined} exerciseFaceOptions={c.learning.mode!=='exercise'?undefined:(word,answer)=>exerciseViews(c.words,c.filters,c.learning,c.setLearning,2,answer?'response':'prompt',word)} boardOptions={MAZE_GRIDS.map(grid=>{const d=fixedMazeDimensions(grid);return viewOption(d.columns+' × '+d.rows,c.grid===grid,()=>{album?.markManualGame('quantity');c.setGrid(grid)})})} navigationOptions={c.mode==='arrows'?(['arrows','letters'] as const).map(v=>viewOption(v==='arrows'?'Стрелки':'Буквы',c.directionDisplay===v,()=>c.setDirectionDisplay(v))):undefined} game="maze" words={c.pools.yes.slice(0,1).flatMap(item=>item.word?[item.word]:[])} navigation={c.mode==='arrows'?(c.preparation.round?.board.commands.slice(0,4).map(command=>mazeDirectionLabel(command.direction,c.directionDisplay)+(c.arrowPresentation==='sequential'?'':command.steps)).join(' ')||['↑','→','↓'].map(d=>mazeDirectionLabel(d as Parameters<typeof mazeDirectionLabel>[0],c.directionDisplay)).join(' ')):undefined} cells={c.preparation.round?.board.cells.map(cell=>cell.item)} mode={c.material} columns={c.dimensions.columns} rows={c.dimensions.rows}/>,
  taskSearch:<TaskSearch game="maze" words={c.words} onPick={p=>{c.setLearning(p.learning);c.setFilters(p.filters||defaultFilters);c.setMaterialOverride(null)}}/>,
  material:<><MaterialSettings game="maze" words={c.words} f={c.filters} setF={p=>c.setFilters(f=>({...f,...p}))} l={c.learning} setL={l=>{c.setLearning(l);if(l.mode!==c.learning.mode)c.setMaterialOverride(null)}}/>{c.learning.mode!=='math'&&<p className="v-help-copy">Подходит материала: {c.pools.yes.length}{c.mode==='rule'&&c.learning.mode!=='differentiation'?' · Нецелевых вариантов: '+c.pools.no.length:''}</p>}</>,
  task:<section className="v-settings-section settings-block">

   {c.mode==='arrows'&&<>
    <ToggleGroup<MazeArrowPresentation> label="Показ направления" value={c.arrowPresentation} options={[{value:'sequential',label:'Поочерёдно'},{value:'counted',label:'С количеством ходов'},{value:'diagonal',label:'С диагональными ходами'}]} onChange={c.setArrowPresentation}/>

    <label className="v-choice check"><input type="checkbox" checked={c.trackRoute} onChange={e=>c.setTrackRoute(e.target.checked)}/>Слежение за маршрутом</label>
   </>}
   {c.mode==='rule'&&supportsDistractorChoice(c.learning)&&<label>Неверные ответы<SelectControl value={c.learning.distractorMode||'similar'} onChange={e=>c.setLearning(l=>({...l,distractorMode:e.target.value as 'similar'|'varied'}))}><option value="similar">Похожие</option><option value="varied">Разнообразные</option></SelectControl></label>}
   {formats.length>0&&<label>Карточки<SelectControl aria-label="Вид карточек" value={c.material==='pictures'?'image':'word'} onChange={e=>selectFormat(e.target.value)}>{formats.map(o=><option key={o.id} value={o.id} disabled={!!o.reason} title={o.reason}>{o.label}{o.reason?' — '+o.reason:''}</option>)}</SelectControl></label>}
  </section>,
  rules:<section className="v-settings-section settings-block"><label>Режим<SelectControl aria-label="Режим лабиринта" value={c.mode} onChange={e=>c.setMode(e.target.value as MazeMode)}><option value="rule" disabled={mazeMode(c.learning,'rule')!=='rule'}>По правилу</option><option value="arrows" disabled={mazeMode(c.learning,'arrows')!=='arrows'}>По стрелкам</option></SelectControl></label>{c.roundPlan.settings()}{c.limits.settings}</section>,
  appearance:<section className="v-settings-section settings-block"><h2>Оформление</h2><ThemePicker theme={c.theme} setTheme={c.setTheme}/></section>,
  footer:<><SetupPreview restore={c.restore} message={c.error||c.preparation.error||c.launchError} actions={<><WordPicker words={c.words} selected={chosen} max={50} onConfirm={ids=>{c.setLearning(l=>({...l,selectionMode:'approved',approvedWordIds:ids}))}}/><IconButton label="Перемешать состав" icon="Shuffle" onClick={()=>c.setShuffleKey(n=>n+1)}/></>}><MaterialSummary onRemove={c.learning.mode==='math'||c.learning.mode==='exercise'?undefined:i=>{const cell=c.materialPreview[i];c.omit(cell.word?.label??cell.text)}} items={c.materialPreview.slice(0,8).map(x=>({label:x.text}))}/></SetupPreview><Button size="launch" data-size="launch" disabled={!c.preparation.round||!!c.error} onClick={c.start}>Начать игру</Button></>
 }}/>;
}
