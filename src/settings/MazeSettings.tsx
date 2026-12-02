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
 const chosen=c.learning.selectionMode==='approved'?(c.learning.approvedWordIds||[]):[];
 return <SettingsWindow game="Лабиринт" layout={{
  taskSearch:<TaskSearch game="maze" words={c.words} onPick={p=>{c.setLearning(p.learning);c.setFilters(p.filters||defaultFilters);c.setMaterialOverride(null)}}/>,
  material:<MaterialSettings game="maze" words={c.words} f={c.filters} setF={p=>c.setFilters(f=>({...f,...p}))} l={c.learning} setL={l=>{c.setLearning(l);if(l.mode!==c.learning.mode)c.setMaterialOverride(null)}}/>,
  task:<section className="v-settings-section settings-block">
   <label>Режим<SelectControl aria-label="Режим лабиринта" value={c.mode} onChange={e=>c.setMode(e.target.value as MazeMode)}><option value="rule" disabled={c.learning.mode==='structure'}>По правилу</option><option value="arrows">По стрелкам</option></SelectControl></label>
   <div role="group" aria-label="Размер поля"><h3>Размер поля</h3><div className="v-maze-grid-options">{MAZE_GRIDS.map(grid=>{const d=fixedMazeDimensions(grid);return <Button key={grid} tone={c.grid===grid?'primary':'secondary'} aria-label={'Поле '+d.columns+' × '+d.rows} aria-pressed={c.grid===grid} onClick={()=>c.setGrid(grid)}><span className="v-maze-mini" style={{gridTemplateColumns:'repeat('+d.columns+',1fr)'}} aria-hidden="true">{Array.from({length:d.count!},(_,i)=><i key={i}/>)}</span>{d.columns} × {d.rows}</Button>})}</div></div>
   {c.mode==='arrows'&&<>
    <ToggleGroup<MazeArrowPresentation> label="Показ направления" value={c.arrowPresentation} options={[{value:'sequential',label:'Поочерёдно'},{value:'counted',label:'С количеством ходов'},{value:'diagonal',label:'С диагональными ходами'}]} onChange={c.setArrowPresentation}/>
    <ToggleGroup<MazeDirectionDisplay> label="Обозначение направления" value={c.directionDisplay} options={[{value:'arrows',label:'Стрелки'},{value:'letters',label:'Буквы'}]} onChange={c.setDirectionDisplay}/>
    <label className="v-choice check"><input type="checkbox" checked={c.trackRoute} onChange={e=>c.setTrackRoute(e.target.checked)}/>Слежение за маршрутом</label>
   </>}
   {c.mode==='rule'&&supportsDistractorChoice(c.learning)&&<label>Неверные ответы<SelectControl value={c.learning.distractorMode||'similar'} onChange={e=>c.setLearning(l=>({...l,distractorMode:e.target.value as 'similar'|'varied'}))}><option value="similar">Похожие</option><option value="varied">Разнообразные</option></SelectControl></label>}
   {c.learning.mode!=='math'&&c.learning.mode!=='exercise'&&<label>Карточки<SelectControl aria-label="Вид карточек" value={c.material} onChange={e=>c.setMaterial(e.target.value)}><option value="pictures">Картинки</option><option value="words">Слова</option></SelectControl></label>}
  </section>,
  rules:<section className="v-settings-section settings-block">{c.roundPlan.settings()}{c.limits.settings}</section>,
  appearance:<section className="v-settings-section settings-block"><h2>Оформление</h2><ThemePicker theme={c.theme} setTheme={c.setTheme}/></section>,
  footer:<><SetupPreview message={c.error||c.preparation.error||c.launchError} actions={<><WordPicker words={c.words} selected={chosen} max={50} onConfirm={ids=>{c.setLearning(l=>({...l,selectionMode:'approved',approvedWordIds:ids}))}}/><IconButton label="Перемешать состав" icon="Return1" onClick={()=>c.setShuffleKey(n=>n+1)}/></>}><MaterialSummary items={c.materialPreview.slice(0,8).map(x=>({label:x.text}))}/></SetupPreview><Button size="launch" data-size="launch" disabled={!c.preparation.round||!!c.error} onClick={c.start}>Начать игру</Button></>
 }}/>;
}
