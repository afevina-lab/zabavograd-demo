import type {useMazeController} from '../game-controllers/MazeController.tsx';
import {TaskSearch} from '../TaskSearch.tsx';
import {MaterialSettings} from '../MaterialSettings.tsx';
import {SettingsWindow} from '../design-system/SettingsWindow.tsx';
import {ThemePicker} from '../design-system/ThemePicker.tsx';
import {SetupPreview} from '../design-system/SetupPreview.tsx';
import {MaterialSummary} from '../design-system/MaterialSummary.tsx';
import {SelectControl} from '../design-system/SelectControl.tsx';
import {Button,IconButton} from '../visual/primitives/Buttons.tsx';
import {defaultFilters} from '../model.ts';
import type {MazeMode,MazeLayout} from '../maze.ts';
export default function MazeSettings({context:c}:{context:ReturnType<typeof useMazeController>}){
 return <SettingsWindow game="Лабиринт" layout={{
  taskSearch:<TaskSearch game="maze" words={c.words} onPick={p=>{c.setLearning(p.learning);c.setFilters(p.filters||defaultFilters);c.setMaterial(p.presentation)}}/>,
  material:<MaterialSettings game="conveyor" words={c.words} f={c.filters} setF={p=>c.setFilters(f=>({...f,...p}))} l={c.learning} setL={c.setLearning}/>,
  task:<section className="v-settings-section settings-block"><label>Режим<SelectControl aria-label="Режим лабиринта" value={c.mode} onChange={e=>c.setMode(e.target.value as MazeMode)}><option value="rule">Пройди только по верному</option><option value="arrows">Пройди по стрелкам</option></SelectControl></label><label>Расположение<SelectControl aria-label="Расположение поля" value={c.layout} onChange={e=>c.setLayout(e.target.value as MazeLayout)}><option value="auto">По экрану</option><option value="horizontal">Горизонтально</option><option value="vertical">Вертикально</option></SelectControl></label><p>Поле {c.dimensions.columns} × {c.dimensions.rows} или {c.dimensions.rows} × {c.dimensions.columns} — по сложности и расположению.</p><p>{c.mode==='rule'?'Нажимай на подходящие клетки рядом: сверху, снизу, слева или справа.':c.level<3?'Следуй стрелкам снизу, по одной клетке.':c.level<4?'Число рядом со стрелкой показывает, на сколько клеток нужно переместиться.':'Число показывает длину хода. Стрелки могут вести по диагонали.'}</p>{c.learning.mode!=='math'&&c.learning.mode!=='exercise'&&<label>Карточки<SelectControl aria-label="Вид карточек" value={c.material} onChange={e=>c.setMaterial(e.target.value)}><option value="pictures">Картинки</option><option value="words">Слова</option></SelectControl></label>}</section>,
  rules:<section className="v-settings-section settings-block">{c.limits.settings}</section>,
  appearance:<section className="v-settings-section settings-block"><h2>Оформление</h2><ThemePicker theme={c.theme} setTheme={c.setTheme}/></section>,
  footer:<><SetupPreview message={c.error||c.preparation.error} actions={<IconButton label="Перемешать состав" icon="Return1" onClick={()=>c.setShuffleKey(n=>n+1)}/>}><MaterialSummary items={c.preparation.board?.cells.slice(0,8).map(x=>({label:x.item.text}))||[]}/></SetupPreview><Button size="launch" disabled={!c.preparation.board||!!c.error} onClick={c.start}>Начать игру</Button></>
 }}/>;
}
