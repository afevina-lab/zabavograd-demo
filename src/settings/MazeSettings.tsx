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
import {QuantitySlider} from '../QuantitySlider.tsx';
import {WordPicker} from '../WordPicker.tsx';
import {useSettingsAlbum} from '../settings/SettingsAlbumContext.tsx';
import {defaultFilters} from '../model.ts';
import {MAZE_CELL_RANGES,type MazeMode,type MazeLayout,type MazeArrowPresentation,type MazeDirectionDisplay} from '../maze.ts';
export default function MazeSettings({context:c}:{context:ReturnType<typeof useMazeController>}){
 const album=useSettingsAlbum(),[minimum,maximum]=MAZE_CELL_RANGES[c.level-1],chosen=c.learning.selectionMode==='approved'?(c.learning.approvedWordIds||[]):[];
 return <SettingsWindow game="Лабиринт" layout={{
  taskSearch:<TaskSearch game="maze" words={c.words} onPick={p=>{c.setLearning(p.learning);c.setFilters(p.filters||defaultFilters);c.setMaterial(p.presentation)}}/>,
  material:<MaterialSettings game="maze" words={c.words} f={c.filters} setF={p=>c.setFilters(f=>({...f,...p}))} l={c.learning} setL={c.setLearning}/>,
  task:<section className="v-settings-section settings-block">
   <label>Режим<SelectControl aria-label="Режим лабиринта" value={c.mode} onChange={e=>c.setMode(e.target.value as MazeMode)}><option value="rule">Следование правилу</option><option value="arrows">По стрелкам</option></SelectControl></label>
   <label>Расположение<SelectControl aria-label="Расположение поля" value={c.layout} onChange={e=>c.setLayout(e.target.value as MazeLayout)}><option value="auto">По экрану</option><option value="horizontal">Горизонтально</option><option value="vertical">Вертикально</option></SelectControl></label>
   <p>Размер поля меняется по ширине экрана. При большем числе ячеек путь требует больше ходов.</p>
   <QuantitySlider label="Количество ячеек" value={c.cellCount} min={minimum} max={maximum} onChange={c.setCellCount}/>
   {c.mode==='arrows'&&<>
    <ToggleGroup<MazeArrowPresentation> label="Показ направления" value={c.arrowPresentation} options={[{value:'sequential',label:'Поочерёдно'},{value:'counted',label:'С количеством ходов'},{value:'diagonal',label:'С диагональными ходами'}]} onChange={c.setArrowPresentation}/>
    <ToggleGroup<MazeDirectionDisplay> label="Обозначение направления" value={c.directionDisplay} options={[{value:'arrows',label:'Стрелки'},{value:'letters',label:'Буквы: Л, П, В, Н'}]} onChange={c.setDirectionDisplay}/>
   </>}
   <p>{c.mode==='rule'?'Следуй только по подходящим соседним клеткам. На каждом шаге один верный ход.':'Выполняй указания под полем. Формат показа направления выбирается здесь.'}</p>
   {c.learning.mode!=='math'&&c.learning.mode!=='exercise'&&<label>Карточки<SelectControl aria-label="Вид карточек" value={c.material} onChange={e=>c.setMaterial(e.target.value)}><option value="pictures">Картинки</option><option value="words">Слова</option></SelectControl></label>}
  </section>,
  rules:<section className="v-settings-section settings-block">{c.limits.settings}</section>,
  appearance:<section className="v-settings-section settings-block"><h2>Оформление</h2><ThemePicker theme={c.theme} setTheme={c.setTheme}/></section>,
  footer:<><SetupPreview message={c.error||c.preparation.error} actions={<><WordPicker words={c.words} selected={chosen} max={50} onConfirm={ids=>{c.setLearning(l=>({...l,selectionMode:'approved',approvedWordIds:ids}));if(ids.length&&album?.material===null)album.chooseMaterial(1)}}/><IconButton label="Перемешать состав" icon="Return1" onClick={()=>c.setShuffleKey(n=>n+1)}/></>}><MaterialSummary items={c.materialPreview.slice(0,8).map(x=>({label:x.text}))}/></SetupPreview><Button size="launch" disabled={!c.preparation.board||!!c.error} onClick={c.start}>Начать игру</Button></>
 }}/>;
}
