import {playGameSound} from './design-system/game-audio.ts';
import {SettingsFrame} from './settings/GameSettings.tsx';
import {useSettingsAlbum} from './settings/SettingsAlbumContext.tsx';
import {acceptsSceneTask} from './settings/sceneTasks.ts';
import type {TaskPreset} from './task-presets.ts';
const acceptsSudoku=(p:TaskPreset)=>acceptsSceneTask('sudoku',p);
import {PlayScene,usePlayLayout,usePlayScene} from './phaser/PlayScene.tsx';
import {boardGrid,sudokuGridLines} from './phaser/boardGeometry.ts';
import {useCardDrag} from './design-system/useCardDrag.tsx';
import {useGameLimits} from './design-system/GameLimits.tsx';
import {useFreshRound} from './useFreshRound.tsx';
import {useSetting} from './gamePreferences.tsx';
import {MaterialSummary} from './design-system/MaterialSummary.tsx';
import {useMaterialOmissions} from './design-system/useMaterialOmissions.ts';
import {viewOption,formatViews,fixedFormatViews} from './visual/compositions/SamplePicker.tsx';
import {compatibleFormatOptions} from './settings/format-compatibility.ts';
import {basicFaceFormats,formatMaterial} from './settings/format-registry.ts';
import {requiresTextMaterial,readingFace} from './reading.ts';
import {displayDescriptor,materialFaceAttributes} from './settings/format-registry.ts';
import {RoundProgress} from './visual/compositions/RoundStatus.tsx';
import {GameSample} from './visual/compositions/GameSample.tsx';
import {useCallback,useLayoutEffect,useMemo,useState,type ComponentProps} from 'react';
import {SettingsWindow} from './design-system/SettingsWindow.tsx';
import {SetupPreview} from './design-system/SetupPreview.tsx';
import {GameSelect} from './GameSelect.tsx';
import {MaterialSettings} from './MaterialSettings.tsx';
import {QuantitySlider} from './QuantitySlider.tsx';
import {ThemePicker} from './design-system/ThemePicker.tsx';
import {GameToolbar} from './GameToolbar.tsx';
import {GameDialog} from './design-system/GameDialog.tsx';
import {IconButton} from './visual/primitives/Buttons.tsx';
import {iconSource} from './visual/primitives/Icon.tsx';
import {AnswerButton} from './visual/primitives/AnswerButton.tsx';
import {useTheme} from './design-system/useTheme.ts';
import {useGameViewport,enterGameViewport} from './design-system/useGameViewport.ts';
import {visualThemeVars} from './visual/foundation/visualThemeVars.ts';
import {MOTION} from './design-system/motion.ts';
import {THEMES,assetUrl,themeAttributes} from './design-system/themes.ts';
import {defaultFilters,type Filters,type Word} from './model.ts';
import {initialLearning,learningPool,balancedPick,type Learning} from './learning.ts';
import {availableMaterial,canSelectAutomatically,distinctCaptions} from './material-policy.ts';
import {useLibrary} from './useLibrary.ts';
import {WordPicker} from './WordPicker.tsx';
import {generateSudoku,findSudokuLastGap,canPlaceSudoku,isSudokuComplete,type SudokuDifficulty,type SudokuPuzzle,type SudokuSize} from './sudoku.ts';

const difficulties:Record<SudokuDifficulty,string>={easy:'Простой',medium:'Средний',hard:'Посложнее'};
const cellCount=(grid:number[][])=>grid.flat().filter(Boolean).length;
type SudokuSampleProps=Omit<ComponentProps<typeof GameSample>,'game'|'columns'|'rows'|'boardOptions'>&{
 size:SudokuSize;
 onSizeChange:(size:SudokuSize)=>void;
};
const boardSizes:readonly SudokuSize[]=[3,4,6,9];
function SudokuSample({size,onSizeChange,...props}:SudokuSampleProps){
 const album=useSettingsAlbum();
 const boardOptions=boardSizes.map(value=>viewOption(value+' × '+value,size===value,()=>{
  album?.markManualGame('quantity');
  onSizeChange(value);
 }));
 return <GameSample {...props} game="sudoku" columns={size} rows={size} boardOptions={boardOptions}/>;
}
export function Sudoku(){
 const[theme,setTheme]=useTheme(),{words:allWords,error:libraryError}=useLibrary();
 const[size,setSize]=useSetting<SudokuSize>('size',3),[difficulty,setDifficulty]=useSetting<SudokuDifficulty>('difficulty','easy');
 const[learning,setLearning]=useSetting<Learning>('learning',initialLearning),[filters,setFilters]=useSetting<Filters>('filters',defaultFilters);
const {words:library,omit,restore}=useMaterialOmissions(allWords,learning);
 const[pictureLabels,setPictureLabels]=useSetting('pictureLabels',false);
 const[preferredPictures,setPictures]=useSetting('pictures',false),pictures=preferredPictures&&learning.mode!=='math'&&!requiresTextMaterial(learning),[manual,setManual]=useState<{source:Word[];ids:string[]}|null>(null),[shuffleKey,setShuffleKey]=useState(0);
 const[candidateKey,setCandidateKey]=useState(0);
 const pool=useMemo(()=>learningPool(library,filters,learning,false),[library,filters,learning,candidateKey]);
 const candidates=useMemo(()=>distinctCaptions(pictures?formatMaterial(pool,'image'):pool),[pool,pictures]);
 const formatChoices=useMemo(()=>compatibleFormatOptions([learning],basicFaceFormats,id=>distinctCaptions(formatMaterial(pool,id)).filter(canSelectAutomatically).length>=size),[pool,learning,size]);
 const activeManual=manual?.source===candidates?manual.ids.filter(id=>candidates.some(word=>word.id===id)).slice(0,size):null;
 const selected=useMemo(()=>{
  if(activeManual){if(activeManual.length!==size)return [];return activeManual.map(id=>candidates.find(word=>word.id===id)!).filter(Boolean);}
  const automatic=candidates.filter(canSelectAutomatically);
  if(automatic.length<size)return [];
  try{return balancedPick(automatic,size,learning);}catch{return [];}
 },[activeManual,candidates,size,learning,shuffleKey]);
 const [started,setStarted]=useState(false),[puzzle,setPuzzle]=useState<SudokuPuzzle|null>(null),[grid,setGrid]=useState<number[][]>([]);
 const [selectedCell,setSelectedCell]=useState<[number,number]|null>(null),[hintCell,setHintCell]=useState<[number,number]|null>(null);
 const [dropCell,setDropCell]=useState<string|null>(null);
 const [hoveredCell,setHoveredCell]=useState<string|null>(null);
 const [notice,setNotice]=useState(''),[conflicts,setConflicts]=useState<string[]>([]),[paused,setPaused]=useState(false),[complete,setComplete]=useState(false);
 useGameViewport(started);
 const filled=cellCount(grid);

 const limits=useGameLimits(started&&!complete,paused,'scene');
 const blocked=paused||complete||!!limits.lost;
 const fresh=useFreshRound(()=>{setManual(null);setShuffleKey(k=>k+1)},begin,false);
 function begin(){
  if(selected.length!==size)return;
  limits.reset();enterGameViewport();const next=generateSudoku(size,difficulty);setPuzzle(next);setGrid(next.grid.map(row=>[...row]));setSelectedCell(null);setHintCell(null);setHoveredCell(null);setConflicts([]);setNotice('');setPaused(false);setComplete(false);setStarted(true);
 }
 function reset(){setStarted(false);setPaused(false);setComplete(false);setPuzzle(null);setSelectedCell(null);setHintCell(null);setHoveredCell(null);setConflicts([]);setNotice('');}
 const backdrop=useMemo(()=>{
  const scene=THEMES[theme].scene;
  if(!scene.background)return;
  const base=import.meta.env.BASE_URL;
  return {src:assetUrl(scene.background,base),fill:parseInt(scene.fill.slice(1),16),
   driftMs:scene.motion==='drift'?MOTION.backgroundDriftMs:0,season:scene.season,
   location:scene.location,
   space:theme==='space'?{...scene.effects,sprites:scene.sprites.map(sprite=>({...sprite,src:assetUrl(sprite.src,base)}))}:undefined,
   portraitSrc:scene.portraitBackground?assetUrl(scene.portraitBackground,base):undefined};
 },[theme]);
 const runtime=usePlayScene("sudoku",limits.advance);
 const layout=useCallback((width:number,height:number)=>boardGrid(width,height,size,size),[size]);
 const {element,setElement,geometry}=usePlayLayout(runtime,layout);
 useLayoutEffect(()=>{
  if(!element||!geometry)return;
  const lines=sudokuGridLines(geometry,size);
  const cells=grid.flatMap((row,r)=>row.map((_,c)=>{
   const key=`${r}-${c}`;
   return {r,c,rect:geometry(r,c),fixed:!!puzzle?.grid[r][c],selected:selectedCell?.[0]===r&&selectedCell?.[1]===c,
    hovered:!blocked&&hoveredCell===key,conflict:conflicts.includes(key),drop:dropCell===key};
  }));
  const last=geometry(size-1,size-1);
  const boardWidth=last.left+last.width,boardHeight=last.top+last.height;
  let cancelled=false;
  let removePaint:(()=>void)|undefined;
  const paint=()=>{
   if(cancelled)return;
   if(!runtime.paintBoard){requestAnimationFrame(paint);return;}
   removePaint=runtime.paintBoard(element,(graphics,color,radius,pulse,border)=>{
   const paper=color('--ui-paper'),accent=color('--ui-accent'),outline=color('--ui-outline');
   const outerRadius=radius+border;
   const outerWidth=boardWidth+2*border,outerHeight=boardHeight+2*border;
   for(const spread of [12,8,4]){
    graphics.fillStyle(0x26384a,.04).fillRoundedRect(-border-spread,8-border-spread,
     outerWidth+2*spread,outerHeight+2*spread,outerRadius+spread);
   }
   graphics.fillStyle(outline).fillRoundedRect(-border,-border,outerWidth,outerHeight,outerRadius);
   graphics.fillStyle(paper).fillRoundedRect(0,0,boardWidth,boardHeight,radius);
   for(const {r,c,rect,fixed,selected,hovered,conflict,drop} of cells){
    const {left,top,width,height}=rect,corner=Math.min(radius,width/2,height/2);
    const corners={tl:r===0&&c===0?corner:0,tr:r===0&&c===size-1?corner:0,
     bl:r===size-1&&c===0?corner:0,br:r===size-1&&c===size-1?corner:0};
    const tint=selected ? .23 : fixed ? .13 : hovered ? .18 : 0;
    if(drop||conflict)graphics.fillStyle(drop?color('--ui-pale'):0xffdddd).fillRoundedRect(left,top,width,height,corners);
    else if(tint)graphics.fillStyle(accent,tint).fillRoundedRect(left,top,width,height,corners);
   }
   for(const {x,y,width,height,alpha} of lines)graphics.fillStyle(outline,alpha).fillRect(x,y,width,height);
   const outlineCell=(coordinates:[number,number],weight:number,color:number)=>{
    const {left,top,width,height}=geometry(...coordinates),inset=weight/2;
    graphics.lineStyle(weight,color).strokeRect(left+inset,top+inset,width-weight,height-weight);
   };
   if(selectedCell)outlineCell(selectedCell,3,accent);
   if(hintCell)outlineCell(hintCell,2+3*pulse,0xf0bf37);
   if(dropCell){const [row,column]=dropCell.split('-').map(Number);outlineCell([row,column],3,accent)}
   },!!hintCell);
  };
  paint();
  return ()=>{cancelled=true;removePaint?.()};
 },[runtime,element,geometry,size,notice,grid,puzzle,selectedCell,hintCell,hoveredCell,conflicts,blocked,theme,dropCell]);
 const imageOptions=pictures&&learning.mode!=='math';
 const faces=useMemo(()=>selected.map(word=>({
  text:readingFace(word.label,learning,word),
  image:imageOptions?word.variants?.[0]:undefined
 })),[selected,learning,imageOptions]);
 useLayoutEffect(()=>{
  if(!element||!geometry)return;
  const labels:Parameters<NonNullable<typeof runtime.placeBoardLabels>>[1]=[];
  const artwork:Parameters<NonNullable<typeof runtime.placeBoardArtwork>>[1]=[];
  grid.forEach((row,r)=>row.forEach((value,c)=>{
   const face=faces[value-1];
   if(!face)return;
   const rect=geometry(r,c),text=face.text.text;
   const color=conflicts.includes(`${r}-${c}`)?'#9c1d1d':undefined;
   if(!face.image){
    labels.push({...rect,text,color});
    return;
   }
   const artworkHeight=pictureLabels?rect.height*.75:rect.height;
   artwork.push({left:rect.left+rect.width*.05,top:rect.top+artworkHeight*.05,
    width:rect.width*.9,height:artworkHeight*.9,image:face.image,fallback:text});
   if(pictureLabels)labels.push({...rect,top:rect.top+artworkHeight,height:rect.height-artworkHeight,text,color});
  }));
  const removeLabels=labels.length?runtime.placeBoardLabels?.(element,labels):undefined;
  const removeArtwork=artwork.length?runtime.placeBoardArtwork?.(element,artwork):undefined;
  return ()=>{removeArtwork?.();removeLabels?.()};
 },[runtime,element,geometry,grid,faces,conflicts,theme,notice,pictureLabels]);
 const [palette,setPalette]=useState<HTMLDivElement|null>(null);
 const [noticeElement,setNoticeElement]=useState<HTMLParagraphElement|null>(null);
 useLayoutEffect(()=>{
  if(!noticeElement)return;
  return runtime.placeBoardNotice?.(noticeElement,notice);
 },[runtime,noticeElement,notice,theme]);
 useLayoutEffect(()=>{
  if(!palette)return;
  return runtime.placePalette?.(palette,[
   ...faces.map(face=>({text:face.text.text,image:face.image})),
   {text:'Очистить',action:true},
   {text:'',action:true,icon:iconSource('Check')}
  ]);
 },[runtime,palette,faces,theme,blocked,notice]);
 const drag=useCardDrag(blocked);
 function place(index:number,cell=selectedCell){
  if(!puzzle||!cell||blocked)return;
  const [row,column]=cell;setSelectedCell(cell);if(puzzle.grid[row][column])return;
  const value=index+1;
  if(!canPlaceSudoku(grid,size,row,column,value)){
   playGameSound('wrong');setConflicts([`${row}-${column}`]);setNotice('Этот элемент уже есть в строке, столбце или блоке. Попробуй другой.');return;
  }
  const next=grid.map(line=>[...line]);next[row][column]=value;setGrid(next);setConflicts([]);setHintCell(null);
  if(isSudokuComplete(next,puzzle.solution)){playGameSound('win');setComplete(true);setPaused(true);setNotice('');}
  else {playGameSound('match');setNotice('')}
 }
 function clearCell(){
  if(!puzzle||!selectedCell||blocked)return;const [row,column]=selectedCell;if(puzzle.grid[row][column])return;
  const next=grid.map(line=>[...line]);next[row][column]=0;setGrid(next);setConflicts([]);setHintCell(null);
 }
 function hint(){
  const move=findSudokuLastGap(grid,size);
  if(!move){setNotice('Проверь заполненные клетки: в них может быть ошибка.');return;}
  setSelectedCell([move.row,move.column]);setHintCell([move.row,move.column]);setNotice(`Подсказка: в ${move.unit} осталась одна пустая клетка.`);
 }
 function check(){
  if(!puzzle||blocked)return;
  const wrong:string[]=[];grid.forEach((row,r)=>row.forEach((value,c)=>{if(value&&value!==puzzle.solution[r][c])wrong.push(`${r}-${c}`)}));
  if(wrong.length)limits.mistake(1,JSON.stringify(grid));
  setConflicts(wrong);setNotice(wrong.length?'Отметил клетки, которые нужно проверить.':'Все заполненные клетки верны — продолжай!');
 }
 const availableManual=activeManual||[];
 return <div className={`app v-root v-game-screen ${started?'game-active':''}`} {...themeAttributes(theme)} style={visualThemeVars(theme,import.meta.env.BASE_URL)}>
  {!started?<SettingsFrame port={{route:'sudoku',game:'memory',words:library,learning,filters,quantity:size,selection:selected,
    seconds:limits.configuration.seconds,setSeconds:limits.configuration.setSeconds,timed:limits.configuration.timed,lives:limits.configuration.withLives,lifeCount:limits.configuration.lifeCount,
    setMaterialLevel:n=>setLearning(l=>({...l,materialDifficulty:n})),
    setGameProfile:(r,m)=>{
     setLearning(l=>({...l,gameDifficulty:r.level,gameDifficultyResolved:r.resolvedLevel}));
     if(!m?.quantity)setSize(([3,4,4,6,9] as const)[r.resolvedLevel-1]);
     setDifficulty(r.resolvedLevel<3?'easy':r.resolvedLevel===3?'medium':'hard');
    }
   }}><SettingsWindow game="Судоку" layout={{
  materialLearning:learning,
  clearTask:()=>{setLearning(initialLearning);setFilters(defaultFilters);setManual(null)},
  sample:<SudokuSample size={size} onSizeChange={setSize} options={learning.mode!=='math'?formatViews(formatChoices,pictures?'image':'word',id=>{setPictures(id==='image');setManual(null)}):fixedFormatViews('number',selected.length===size)} boardChoices={Object.entries(difficulties).map(([v,label])=>viewOption(label,difficulty===v,()=>setDifficulty(v as SudokuDifficulty)))} caption={pictureLabels} toggle={pictures?()=>setPictureLabels(v=>!v):undefined} words={selected} mode={pictures?"pictures":"words"}/>,
   taskSearch:{accept: acceptsSudoku, words: library, onPick: preset=>{setLearning(preset.learning);setFilters({...preset.filters||defaultFilters});setManual(null);setCandidateKey(k=>k+1)}},
   contentAs:'main',contentClassName:'sudoku-setup settings',
   material:<section className="v-settings-section settings-block" data-setup-section="material"><h2>Учебный материал</h2><MaterialSettings required words={library} f={filters} setF={part=>setFilters(value=>({...value,...part}))} l={learning} setL={next=>{setLearning(next);setManual(null)}} textDisplayProvided/></section>,
   task:<><section className="v-settings-section settings-block" data-setup-section="rules"><h2>Размер и сложность</h2><p className="v-help-copy">Выберите размер и сложность на поле предпросмотра.</p></section></>,
   rules:<><p className="sudoku-rules-copy">Каждый выбранный элемент встречается в каждой строке и каждом столбце один раз. В полях от 4 × 4 есть и отдельные блоки.</p>{limits.settings}</>,
   appearance:<section className="v-settings-section settings-block" data-setup-section="appearance"><h2>Оформление</h2><ThemePicker theme={theme} setTheme={setTheme}/></section>,
   footer:launchDisabled => <><SetupPreview restore={restore} actions={<><WordPicker words={candidates} selected={availableManual} max={size} onConfirm={ids=>{setManual({source:candidates,ids});setShuffleKey(k=>k+1)}}/><IconButton className="icon-button" label="Перемешать элементы" icon="Shuffle" onClick={()=>{setManual(null);setShuffleKey(k=>k+1)}}/></>} message={errorMessage(libraryError,library.length,selected.length,size,pictures,learning.mode)}><MaterialSummary onRemove={learning.mode==='math'||learning.mode==='exercise'?undefined:i=>omit(selected[i].label)} items={selected.map(word=>word.label).map(label=>({label}))}/></SetupPreview><button className="v-control-button v-button v-button--primary primary" data-size="launch" disabled={launchDisabled || selected.length!==size} onClick={begin}>Начать судоку</button></>
  }}/></SettingsFrame>:<main className="sudoku-play-area"><GameToolbar task="Судоку · найди место для элемента" pause={<IconButton size="toolbar" className="icon-button toolbar-pause" label={paused?'Продолжить':'Пауза'} icon={paused?'Play':'Pause'} onClick={()=>setPaused(value=>!value)}/>} tip="Заполни клетки без повторений в строках, столбцах и блоках." help={!paused&&!complete&&!limits.lost?{...limits.help,peek:{label:"Подсказка: найти клетку с одним пропуском",show:hint}}:undefined} status={<>{limits.status}<RoundProgress value={filled} total={size*size}/></>}/><div className="v-live-stage stage sudoku-stage" data-phaser-background={!!backdrop||undefined} aria-label="Игровое поле судоку"><PlayScene runtime={runtime} backdrop={backdrop}><div className="sudoku-play-content"><p ref={setNoticeElement} className="sudoku-notice" role="status">{notice}</p><div ref={setElement} className="sudoku-grid" role="grid" aria-label={`Судоку ${size} на ${size}`}>
   {geometry&&grid.flatMap((row,r)=>row.map((value,c)=>{const fixed=!!puzzle?.grid[r][c],key=`${r}-${c}`,chosen=selectedCell?.[0]===r&&selectedCell?.[1]===c,face=faces[value-1];return <button type="button" role="gridcell" style={geometry(r,c)} {...(face&&!face.image?materialFaceAttributes(displayDescriptor(face.text)):undefined)} data-sudoku-target={fixed?undefined:key} key={key} aria-label={`Строка ${r+1}, столбец ${c+1}${value?`, ${selected[value-1]?.label||''}`:', пустая'}`} aria-selected={chosen} className={`sudoku-cell${fixed?' is-given':''}${chosen?' is-selected':''}${hintCell?.[0]===r&&hintCell?.[1]===c?' is-hinted':''}${conflicts.includes(key)?' has-conflict':''}`} onPointerEnter={event=>{if(event.pointerType==='mouse'&&!fixed)setHoveredCell(key)}} onPointerLeave={()=>setHoveredCell(null)} onClick={()=>{setSelectedCell([r,c]);setConflicts([])}} disabled={fixed||blocked}>
    <span className="sudoku-cell-sr">{value?selected[value-1]?.label:'Пусто'}</span>
   </button>}))}
  </div><div ref={setPalette} className="sudoku-palette" role="group" aria-label="Выбери элемент для клетки">{selected.map((word,index)=><button type="button" key={word.id} className="sudoku-choice" data-palette-card {...(!faces[index]?.image&&faces[index]?materialFaceAttributes(displayDescriptor(faces[index].text)):undefined)} onPointerDown={event=>drag.begin(event,'[data-sudoku-target]',target=>{
   const [r,c]=target.dataset.sudokuTarget!.split('-').map(Number);runtime.dispatch?.(()=>place(index,[r,c]));
  },runtime.beginCardDrag,target=>setDropCell(target?.dataset.sudokuTarget??null))} draggable={false} onClick={()=>{if(!drag.suppressClick()){if(selectedCell)runtime.dispatch?.(()=>place(index));else setNotice('Выбери клетку или перетащи в неё элемент.')}}} disabled={blocked} aria-label={`Вставить ${word.label}`}>{!faces[index]?.image&&<span className="sudoku-symbol-text" aria-hidden="true">{faces[index]?.text.text}</span>}</button>)}<button type="button" className="sudoku-clear" data-palette-action onClick={clearCell} disabled={!selectedCell||blocked} aria-label="Очистить клетку"><span aria-hidden="true">Очистить</span></button><AnswerButton answer="positive" className="sudoku-check" data-palette-action label="Проверить заполненные клетки" onClick={check} disabled={blocked}/></div></div></PlayScene>{(paused||complete||limits.lost)&&<GameDialog title={limits.lost||(complete?'Судоку готово!':'Небольшая пауза')} description={limits.lost?'Попробуй ещё раз.':complete?'Все элементы расставлены верно. Отличная работа!':'Поле подождёт, пока ты отдыхаешь.'} stars={complete?3:undefined} onSettings={reset} onNew={fresh} onRepeat={complete||limits.lost?begin:undefined} onContinue={!complete&&!limits.lost?()=>setPaused(false):undefined}/>}</div></main>}
 </div>;
}
function errorMessage(error:string,librarySize:number,selected:number,required:number,pictures:boolean,mode:Learning['mode']){
 if(error)return error;
 if(!librarySize)return 'Загружаем учебный материал…';
 if(pictures&&mode!=='math'&&selected<required)return 'Для этого размера поля выбери набор с достаточным количеством картинок.';
 if(selected<required)return `Для поля нужно ${required} разных элементов. Измени тему или размер.`;
 return undefined;
}
