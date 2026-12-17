import {MaterialSummary} from './design-system/MaterialSummary.tsx';
import {useMaterialOmissions} from './design-system/useMaterialOmissions.ts';
import {pictureOptions} from './visual/compositions/SamplePicker.tsx';
import {RoundProgress} from './visual/compositions/RoundStatus.tsx';
import {GameSample} from './visual/compositions/GameSample.tsx';
import {useMemo,useState} from 'react';
import {TaskSearch} from './TaskSearch.tsx';
import {SettingsWindow} from './design-system/SettingsWindow.tsx';
import {SetupPreview} from './design-system/SetupPreview.tsx';
import {GameSelect} from './GameSelect.tsx';
import {MaterialSettings} from './MaterialSettings.tsx';
import {QuantitySlider} from './QuantitySlider.tsx';
import {ThemePicker} from './design-system/ThemePicker.tsx';
import {GameToolbar} from './GameToolbar.tsx';
import {GameDialog} from './design-system/GameDialog.tsx';
import {Scenery} from './design-system/Scenery.tsx';
import {IconButton} from './visual/primitives/Buttons.tsx';
import {AnswerButton} from './visual/primitives/AnswerButton.tsx';
import {CardArtwork} from './CardArtwork.tsx';
import {useTheme} from './design-system/useTheme.ts';
import {useGameViewport,enterGameViewport} from './design-system/useGameViewport.ts';
import {visualThemeVars} from './visual/foundation/visualThemeVars.ts';
import {themeAttributes} from './design-system/themes.ts';
import {defaultFilters,type Filters,type Word} from './model.ts';
import {initialLearning,learningPool,balancedPick,type Learning} from './learning.ts';
import {availableMaterial,canSelectAutomatically,distinctCaptions} from './material-policy.ts';
import {useLibrary} from './useLibrary.ts';
import {WordPicker} from './WordPicker.tsx';
import {generateSudoku,findSudokuLastGap,canPlaceSudoku,isSudokuComplete,sudokuBoxes,type SudokuDifficulty,type SudokuPuzzle,type SudokuSize} from './sudoku.ts';

const difficulties:Record<SudokuDifficulty,string>={easy:'Простой',medium:'Средний',hard:'Посложнее'};
const cellCount=(grid:number[][])=>grid.flat().filter(Boolean).length;
function MaterialSymbol({word,pictures}:{word:Word;pictures:boolean}){
 return pictures&&word.variants?.[0]?<CardArtwork image={word.variants[0]} label={word.label}/>:<span className="sudoku-symbol-text">{word.label}</span>;
}
export function Sudoku(){
 const[theme,setTheme]=useTheme(),{words:allWords,error:libraryError}=useLibrary();
 const[size,setSize]=useState<SudokuSize>(3),[difficulty,setDifficulty]=useState<SudokuDifficulty>('easy');
 const[learning,setLearning]=useState<Learning>(initialLearning),[filters,setFilters]=useState<Filters>(defaultFilters);
const {words:library,omit,restore}=useMaterialOmissions(allWords,learning);
 const[pictures,setPictures]=useState(false),[manual,setManual]=useState<{source:Word[];ids:string[]}|null>(null),[shuffleKey,setShuffleKey]=useState(0);
 const[candidateKey,setCandidateKey]=useState(0);
 const candidates=useMemo(()=>{
  const pool=learningPool(library,filters,learning,false);
  const visible=pictures&&learning.mode!=='math'?pool.filter(word=>word.variants?.length):pool;
  return distinctCaptions(visible);
 },[library,filters,learning,pictures,candidateKey]);
 const activeManual=manual?.source===candidates?manual.ids.filter(id=>candidates.some(word=>word.id===id)).slice(0,size):null;
 const selected=useMemo(()=>{
  if(activeManual){if(activeManual.length!==size)return [];return activeManual.map(id=>candidates.find(word=>word.id===id)!).filter(Boolean);}
  const automatic=candidates.filter(canSelectAutomatically);
  if(automatic.length<size)return [];
  try{return balancedPick(automatic,size,learning);}catch{return [];}
 },[activeManual,candidates,size,learning,shuffleKey]);
 const [started,setStarted]=useState(false),[puzzle,setPuzzle]=useState<SudokuPuzzle|null>(null),[grid,setGrid]=useState<number[][]>([]);
 const [selectedCell,setSelectedCell]=useState<[number,number]|null>(null),[hintCell,setHintCell]=useState<[number,number]|null>(null);
 const [notice,setNotice]=useState(''),[conflicts,setConflicts]=useState<string[]>([]),[paused,setPaused]=useState(false),[complete,setComplete]=useState(false);
 useGameViewport(started);
 const box=sudokuBoxes(size),filled=cellCount(grid);
 function begin(){
  if(selected.length!==size)return;
  enterGameViewport();const next=generateSudoku(size,difficulty);setPuzzle(next);setGrid(next.grid.map(row=>[...row]));setSelectedCell(null);setHintCell(null);setConflicts([]);setNotice('Выбери пустую клетку, затем подходящий элемент внизу.');setPaused(false);setComplete(false);setStarted(true);
 }
 function reset(){setStarted(false);setPaused(false);setComplete(false);setPuzzle(null);setSelectedCell(null);setHintCell(null);setConflicts([]);setNotice('');}
 function place(index:number){
  if(!puzzle||!selectedCell||paused||complete)return;
  const [row,column]=selectedCell;if(puzzle.grid[row][column])return;
  const value=index+1;
  if(!canPlaceSudoku(grid,size,row,column,value)){
   setConflicts([`${row}-${column}`]);setNotice('Этот элемент уже есть в строке, столбце или блоке. Попробуй другой.');return;
  }
  const next=grid.map(line=>[...line]);next[row][column]=value;setGrid(next);setConflicts([]);setHintCell(null);
  if(isSudokuComplete(next,puzzle.solution)){setComplete(true);setPaused(true);setNotice('');}
  else setNotice('Хорошо! Ищи следующую строку, столбец или блок с одной пустой клеткой.');
 }
 function clearCell(){
  if(!puzzle||!selectedCell)return;const [row,column]=selectedCell;if(puzzle.grid[row][column])return;
  const next=grid.map(line=>[...line]);next[row][column]=0;setGrid(next);setConflicts([]);setHintCell(null);
 }
 function hint(){
  const move=findSudokuLastGap(grid,size);
  if(!move){setNotice('Проверь заполненные клетки: в них может быть ошибка.');return;}
  setSelectedCell([move.row,move.column]);setHintCell([move.row,move.column]);setNotice(`Подсказка: в ${move.unit} осталась одна пустая клетка.`);
 }
 function check(){
  if(!puzzle)return;
  const wrong:string[]=[];grid.forEach((row,r)=>row.forEach((value,c)=>{if(value&&value!==puzzle.solution[r][c])wrong.push(`${r}-${c}`)}));
  setConflicts(wrong);setNotice(wrong.length?'Отметил клетки, которые нужно проверить.':'Все заполненные клетки верны — продолжай!');
 }
 const availableManual=activeManual||[];
 const imageOptions=pictures&&learning.mode!=='math';
 return <div className={`app v-root v-game-screen ${started?'game-active':''}`} {...themeAttributes(theme)} style={visualThemeVars(theme,import.meta.env.BASE_URL)}>
  {!started?<SettingsWindow game="Судоку" layout={{
  materialLearning:learning,
  clearTask:()=>{setLearning(initialLearning);setFilters(defaultFilters);setManual(null)},
  sample:<GameSample options={learning.mode!=='math'?pictureOptions(pictures,v=>{setPictures(v);setManual(null)}):undefined} game="sudoku" words={selected} mode={pictures?"pictures":"words"} columns={size} rows={size}/>,
   taskSearch:<TaskSearch words={library} onPick={preset=>{setLearning(preset.learning);setFilters({...preset.filters||defaultFilters});setManual(null);setCandidateKey(k=>k+1)}}/>,
   contentAs:'main',contentClassName:'sudoku-setup settings',
   primary:<section className="v-settings-section settings-block" data-setup-section="material"><h2>Учебный материал</h2><MaterialSettings required words={library} f={filters} setF={part=>setFilters(value=>({...value,...part}))} l={learning} setL={next=>{setLearning(next);setManual(null)}} textDisplayProvided/></section>,
   secondary:<><section className="v-settings-section settings-block" data-setup-section="rules"><h2>Размер и сложность</h2><GameSelect label="Размер поля" value={String(size)} onChange={value=>setSize(Number(value) as SudokuSize)}><option value="3">3 × 3 · начало</option><option value="4">4 × 4</option><option value="6">6 × 6</option><option value="9">9 × 9</option></GameSelect><GameSelect label="Сложность" value={difficulty} onChange={value=>setDifficulty(value as SudokuDifficulty)}>{Object.entries(difficulties).map(([key,label])=><option key={key} value={key}>{label}</option>)}</GameSelect>{learning.mode!=='math'&&<label className="v-choice check"><input type="checkbox" role="switch" checked={pictures} onChange={event=>{setPictures(event.target.checked);setManual(null)}}/>Показывать картинки</label>}</section></>,
   rules:<p className="sudoku-rules-copy">Каждый выбранный элемент встречается в каждой строке и каждом столбце один раз. В полях от 4 × 4 есть и отдельные блоки.</p>,
   appearance:<section className="v-settings-section settings-block" data-setup-section="appearance"><h2>Оформление</h2><ThemePicker theme={theme} setTheme={setTheme}/></section>,
   footer:<><SetupPreview restore={restore} actions={<><WordPicker words={candidates} selected={availableManual} max={size} onConfirm={ids=>{setManual({source:candidates,ids});setShuffleKey(k=>k+1)}}/><IconButton className="icon-button" label="Перемешать элементы" icon="Shuffle" onClick={()=>{setManual(null);setShuffleKey(k=>k+1)}}/></>} message={errorMessage(libraryError,library.length,selected.length,size,pictures,learning.mode)}><MaterialSummary onRemove={learning.mode==='math'||learning.mode==='exercise'?undefined:i=>omit(selected[i].label)} items={selected.map(word=>word.label).map(label=>({label}))}/></SetupPreview><button className="v-control-button v-button v-button--primary primary" data-size="launch" disabled={selected.length!==size} onClick={begin}>Начать судоку</button></>
  }}/>:<main className="sudoku-play-area"><GameToolbar task="Судоку · найди место для элемента" pause={<IconButton size="toolbar" className="icon-button toolbar-pause" label={paused?'Продолжить':'Пауза'} icon={paused?'Play':'Pause'} onClick={()=>setPaused(value=>!value)}/>} help={!paused&&!complete?{peek:{label:"Подсказка: найти клетку с одним пропуском",show:hint}}:undefined} status={<RoundProgress value={filled} total={size*size}/>}/><div className="v-live-stage stage sudoku-stage" aria-label="Игровое поле судоку"><Scenery theme={theme}/><div className="sudoku-play-content"><p className="sudoku-notice" role="status">{notice}</p><div className={`sudoku-grid sudoku-size-${size}`} style={{'--sudoku-size':size} as React.CSSProperties} role="grid" aria-label={`Судоку ${size} на ${size}`}>
   {grid.flatMap((row,r)=>row.map((value,c)=>{const fixed=!!puzzle?.grid[r][c],key=`${r}-${c}`,chosen=selectedCell?.[0]===r&&selectedCell?.[1]===c,boxEnd=!!box&&(c%box.columns===box.columns-1),rowEnd=!!box&&(r%box.rows===box.rows-1);return <button type="button" role="gridcell" key={key} aria-label={`Строка ${r+1}, столбец ${c+1}${value?`, ${selected[value-1]?.label||''}`:', пустая'}`} aria-selected={chosen} className={`sudoku-cell${fixed?' is-given':''}${chosen?' is-selected':''}${hintCell?.[0]===r&&hintCell?.[1]===c?' is-hinted':''}${conflicts.includes(key)?' has-conflict':''}${boxEnd?' ends-box-column':''}${rowEnd?' ends-box-row':''}`} onClick={()=>{setSelectedCell([r,c]);setConflicts([])}} disabled={fixed||paused||complete}>
    {value>0&&selected[value-1]&&<MaterialSymbol word={selected[value-1]} pictures={imageOptions}/>}<span className="sudoku-cell-sr">{value?selected[value-1]?.label:'Пусто'}</span>
   </button>}))}
  </div><div className="sudoku-palette" role="group" aria-label="Выбери элемент для клетки">{selected.map((word,index)=><button type="button" key={word.id} className="sudoku-choice" onClick={()=>place(index)} disabled={!selectedCell||paused||complete} aria-label={`Вставить ${word.label}`}><MaterialSymbol word={word} pictures={imageOptions}/></button>)}<button type="button" className="sudoku-clear" onClick={clearCell} disabled={!selectedCell||paused||complete} aria-label="Очистить клетку">Очистить</button><AnswerButton answer="positive" className="sudoku-check" label="Проверить заполненные клетки" onClick={check} disabled={paused||complete}/></div></div>{(paused||complete)&&<GameDialog title={complete?'Судоку готово!':'Небольшая пауза'} description={complete?'Все элементы расставлены верно. Отличная работа!':'Поле подождёт, пока ты отдыхаешь.'} stars={complete?3:undefined} onSettings={reset} onRepeat={complete?begin:undefined} onContinue={!complete?()=>setPaused(false):undefined}/>}</div></main>}
 </div>;
}
function errorMessage(error:string,librarySize:number,selected:number,required:number,pictures:boolean,mode:Learning['mode']){
 if(error)return error;
 if(!librarySize)return 'Загружаем учебный материал…';
 if(pictures&&mode!=='math'&&selected<required)return 'Для этого размера поля выбери набор с достаточным количеством картинок.';
 if(selected<required)return `Для поля нужно ${required} разных элементов. Измени тему или размер.`;
 return undefined;
}
