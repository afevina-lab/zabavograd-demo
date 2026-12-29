import {RoundProgress} from './visual/compositions/RoundStatus.tsx';
import {useCallback,useEffect,useLayoutEffect,useState,type CSSProperties} from 'react';
import {mazeCellBoxes,mazeDirection,mazeDirectionLabel} from './maze.ts';
import {usePlayLayout} from './phaser/PlayScene.tsx';
import {useMazeController} from './game-controllers/MazeController.tsx';
import {GameSettings} from './settings/GameSettings.tsx';
import {GameScreen,GameStage} from './design-system/GameShell.tsx';
import {GameToolbar} from './GameToolbar.tsx';
import {GameDialog} from './design-system/GameDialog.tsx';
import {IconButton} from './visual/primitives/Buttons.tsx';
import {CardButton} from './visual/primitives/Card.tsx';
import {FitCopy} from './visual/primitives/FitCopy.tsx';
import {CardArtwork} from './CardArtwork.tsx';
import {ExerciseFace} from './ExerciseFace.tsx';
import {MAZE_ACTORS} from './design-system/themes.ts';
import {exerciseRuleTitle} from './task-registry.ts';
import {contentKinds,readingOptions,readingLabel} from './reading.ts';
import {starsForScore} from './result-score.ts';
import {enterGameViewport} from './design-system/useGameViewport.ts';
export function Maze(){
 const c=useMazeController(),{board,progress,paused,feedback}=c;
 const [portrait,setPortrait]=useState(()=>matchMedia('(orientation:portrait)').matches);
 useEffect(()=>{const media=matchMedia('(orientation:portrait)'),update=()=>setPortrait(media.matches);media.addEventListener('change',update);return()=>media.removeEventListener('change',update)},[]);
 const vertical=portrait,dim=board||c.dimensions,columns=vertical?dim.rows:dim.columns,rows=vertical?dim.columns:dim.rows;
 const layout=useCallback((width:number,height:number)=>mazeCellBoxes(dim,vertical,width,height),[dim,vertical]);
 const {element,setElement,geometry}=usePlayLayout(c.runtime,layout);
 const [mapElement,setMapElement]=useState<HTMLDivElement|null>(null),[commandElement,setCommandElement]=useState<HTMLOListElement|null>(null);
 useLayoutEffect(()=>{
  if(!element||!geometry||!board)return;
  element.dataset.phaserOwned='true';
  const rectOf=(index:number)=>{const style=geometry[index].style as CSSProperties;return {left:Number(style.left)||0,top:Number(style.top)||0,width:Number(style.width)||0,height:Number(style.height)||0}};
  const labels:Parameters<NonNullable<typeof c.runtime.placeBoardLabels>>[1]=[];
  const artwork:Parameters<NonNullable<typeof c.runtime.placeBoardArtwork>>[1]=[];
  board.cells.forEach(({item},index)=>{
   const rect=rectOf(index),word=item.word;
   if(word?.variants?.[0])artwork.push({...rect,image:word.variants[0],fallback:item.text});
   else labels.push({...rect,text:item.text});
  });
  const travellerWord=c.words.find(word=>word.label===MAZE_ACTORS[c.theme][0]&&word.variants?.length);
  if(travellerWord?.variants?.[0]&&progress.current>0)artwork.push({...rectOf(progress.current),image:travellerWord.variants[0],fallback:MAZE_ACTORS[c.theme][0]});
  const removeLabels=labels.length?c.runtime.placeBoardLabels?.(element,labels):undefined;
  const removeArtwork=artwork.length?c.runtime.placeBoardArtwork?.(element,artwork):undefined;
  const removeBoard=c.runtime.paintBoard?.(element,(graphics,color,radius,pulse,border)=>{
   board.cells.forEach((cell,index)=>{
    const rect=rectOf(index),visited=progress.visited.includes(index),wrong=feedback?.target===index&&!feedback.correct,current=progress.current===index;
    const fill=wrong?color('--ui-required'):visited?color('--ui-positive-soft'):color('--ui-setup-paper');
    graphics.fillStyle(fill,wrong?.18:1).fillRoundedRect(rect.left,rect.top,rect.width,rect.height,radius);
    if(visited)graphics.lineStyle(Math.max(2,border+1),color('--ui-positive')).strokeRoundedRect(rect.left+2,rect.top+2,rect.width-4,rect.height-4,Math.max(2,radius-2));
    if(current)graphics.lineStyle(Math.max(2,border+1),color('--ui-accent')).strokeRoundedRect(rect.left+2,rect.top+2,rect.width-4,rect.height-4,Math.max(2,radius-2));
   });
  });
  return ()=>{element.dataset.phaserOwned='';removeBoard?.();removeArtwork?.();removeLabels?.()};
 },[c.runtime,element,geometry,board,c.words,c.theme,progress.current,progress.visited,feedback]);
 const actors=MAZE_ACTORS[c.theme],traveller=c.words.find(w=>w.label===actors[0]&&w.variants?.length),goal=c.words.find(w=>w.label===actors[1]&&w.variants?.length);
 useLayoutEffect(()=>{
  if(!commandElement||c.mode!=='arrows'||!board)return;
  commandElement.dataset.phaserOwned='true';
  const listRect=commandElement.getBoundingClientRect();
  const labels:Parameters<NonNullable<typeof c.runtime.placeBoardLabels>>[1]=[];
  board.commands.forEach((command,index)=>{
   const item=commandElement.children[index] as HTMLElement|undefined;if(!item)return;
   const rect=item.getBoundingClientRect();
   labels.push({left:rect.left-listRect.left,top:rect.top-listRect.top,width:rect.width,height:rect.height,text:mazeDirectionLabel(mazeDirection(command.direction,vertical),c.directionDisplay)+(c.arrowPresentation==='sequential'?'':String(command.steps))});
  });
  const removeLabels=c.runtime.placeBoardLabels?.(commandElement,labels);
  const removeBoard=c.runtime.paintBoard?.(commandElement,(graphics,color,radius,pulse,border)=>{
   board.commands.forEach((_,index)=>{
    const item=commandElement.children[index] as HTMLElement|undefined;if(!item)return;
    const rect=item.getBoundingClientRect();
    const current=c.trackRoute&&index===progress.command,complete=c.trackRoute&&index<progress.command;
    graphics.fillStyle(color(current?'--ui-setup-field':'--ui-setup-paper'),1).fillRoundedRect(rect.left-listRect.left,rect.top-listRect.top,rect.width,rect.height,radius);
    graphics.lineStyle(Math.max(1,border),color(current?'--ui-accent':complete?'--ui-positive':'--ui-inner-edge')).strokeRoundedRect(rect.left-listRect.left,rect.top-listRect.top,rect.width,rect.height,radius);
   });
  });
  return ()=>{commandElement.dataset.phaserOwned='';removeBoard?.();removeLabels?.()};
 },[c.runtime,commandElement,board,c.mode,c.directionDisplay,c.arrowPresentation,c.trackRoute,progress.command,vertical]);
 useLayoutEffect(()=>{
  if(!mapElement||!progress.finished||!traveller&&!goal)return;
  mapElement.dataset.phaserArrival='true';
  const width=mapElement.clientWidth,height=mapElement.clientHeight,size=Math.min(width*.34,height*.7),gap=Math.max(12,width*.08);
  const artwork:Parameters<NonNullable<typeof c.runtime.placeBoardArtwork>>[1]=[],labels:Parameters<NonNullable<typeof c.runtime.placeBoardLabels>>[1]=[];
  ([{word:traveller,label:actors[0]},{word:goal,label:actors[1]}] as const).forEach(({word,label},index)=>{
   const left=width/2+(index?-1:1)*(size+gap)/2-size/2,top=(height-size)/2;
   if(word?.variants?.[0])artwork.push({left,top,width:size,height:size,image:word.variants[0],fallback:label});else labels.push({left,top,width:size,height:size,text:label});
  });
  const removeArtwork=c.runtime.placeBoardArtwork?.(mapElement,artwork),removeLabels=labels.length?c.runtime.placeBoardLabels?.(mapElement,labels):undefined;
  return ()=>{mapElement.dataset.phaserArrival='';removeArtwork?.();removeLabels?.()};
 },[c.runtime,mapElement,progress.finished,traveller,goal,actors]);
 const actor=(word:typeof traveller,label:string)=>word?.variants?.[0]?<CardArtwork image={word.variants[0]} label={label}/>:<span>{label}</span>;
 const ruleLabel=c.target?'Найди звук '+c.target.toUpperCase():c.learning.mode==='lexical'?[...new Set((c.learning.categoryPaths||[]).map(p=>p.split('/').at(-1)))].join(', '):c.learning.mode==='reading'&&contentKinds(c.learning).length===1&&contentKinds(c.learning).includes('letters')?'буквы: '+(readingOptions(c.learning).required.length?readingOptions(c.learning).required:readingOptions(c.learning).available).map(s=>s.toUpperCase()).join(', '):c.learning.mode==='math'?'верные равенства':c.learning.mode==='exercise'?exerciseRuleTitle(c.learning.exercise):c.learning.sounds.length?'Звуки: '+c.learning.sounds.map(s=>s.toUpperCase()).join(', '):'выбранное условие';
 useEffect(()=>{if(!c.trackRoute)return;const active=document.querySelector<HTMLElement>('.v-maze-commands [aria-current=step]'),list=active?.parentElement;if(!active||!list)return;const a=active.getBoundingClientRect(),l=list.getBoundingClientRect();if(a.left<l.left)list.scrollLeft+=a.left-l.left;else if(a.right>l.right)list.scrollLeft+=a.right-l.right;if(a.top<l.top)list.scrollTop+=a.top-l.top;else if(a.bottom>l.bottom)list.scrollTop+=a.bottom-l.bottom},[progress.command,board,c.trackRoute]);
 const blocked=paused||!!c.limits.lost||progress.finished||!!feedback,finish=board?(board.path.at(-1)??0):-1;
 return <GameScreen theme={c.theme} active={!!board}><main>{!board?<GameSettings game="maze" context={c}/>:<section className="v-play-area play-area" aria-label="Лабиринт"><GameToolbar tip={c.mode==='rule'?'Посмотри на соседние клетки. Найди ту, которая подходит под правило «'+ruleLabel+'».':'Посмотри, куда указывает следующая стрелка. Сделай один шаг в эту сторону.'} help={c.limits.help} task={c.mode==='rule'?'Пройди по правилу: '+ruleLabel:'Пройди по стрелкам'}
  pause={<IconButton size="toolbar" label={paused?'Продолжить':'Пауза'} icon={paused?'Play':'Pause'} onClick={()=>c.setPaused(v=>!v)}/>}
  sound={<IconButton size="toolbar" label={c.sound?'Выключить звук':'Включить звук'} icon={c.sound?'Sound':'SoundOff'} onClick={()=>c.setSound(v=>!v)}/>}
  fullscreen={<IconButton size="toolbar" label="Полный экран" icon="Sight" onClick={()=>{if(document.fullscreenElement)void document.exitFullscreen();else if(c.touch)enterGameViewport();else void document.documentElement.requestFullscreen().catch(()=>{})}}/>}
  status={<><RoundProgress value={c.roundPlan.index+1} total={c.roundPlan.count} label="Раунд"/>{c.limits.status}</>}/>
  <GameStage runtime={c.runtime} theme={c.theme} className="maze-stage" data-command-position={c.mode==='rule'?'none':!vertical&&(columns===rows||columns===8&&rows===5)?'side':'below'} celebrate={c.result} overlay={(paused||c.result||c.limits.lost)&&<GameDialog title={c.limits.lost||(c.result?'Добрались до цели!':'Пауза')} stars={c.result?c.roundPlan.award:c.limits.lost?starsForScore(new Set(progress.visited).size,(progress.finished?new Set(progress.visited).size:Math.max(board.path.length,new Set(progress.visited).size))+progress.errors):undefined} onContinue={paused&&!c.result&&!c.limits.lost?()=>c.setPaused(false):undefined} onNew={c.start} onRepeat={c.repeat} onSettings={c.settings}/>}>
   <div ref={setMapElement} className="v-maze-map" data-vertical={vertical} data-arrival={progress.finished||undefined} style={{'--maze-columns':columns,'--maze-rows':rows} as CSSProperties}>
   <div ref={setElement} className="v-maze-grid" data-phaser-owned={geometry?'true':undefined} aria-label="Клетки лабиринта">{geometry&&board.cells.map(({item},i)=>{const box=geometry[i],atFinish=i===finish&&progress.current===finish;return <CardButton framed={false} key={i} className="v-maze-cell" data-maze-cell={i} data-maze-start={i===0?0:undefined} data-maze-goal={atFinish?i:undefined} data-maze-row={box.row} data-maze-column={box.column} style={box.style} data-visited={progress.visited.includes(i)||undefined} feedback={feedback?.target===i?(feedback.correct?'correct':'wrong'):'idle'} aria-label={i===0?'Старт':atFinish?'Финиш':`Строка ${box.row+1}, столбец ${box.column+1}: ${item.text}`} disabled={blocked||i===0||atFinish||progress.visited.includes(i)} onClick={()=>c.choose(i)}>{i===0||atFinish?<>{progress.current===i&&actor(traveller,actors[0])}<small>{i===0?'Старт':'Финиш'}</small></>:item.word?.exercise?<ExerciseFace word={item.word}/>:c.material!=='words'&&item.word?.variants?.[0]?<CardArtwork image={item.word.variants[0]} label={item.text}/>:<FitCopy game>{readingLabel(item.text,c.learning)}</FitCopy>}</CardButton>})}
     {geometry&&progress.current>0&&progress.current<finish&&!progress.finished&&<div className="v-maze-traveller" aria-label={actors[0]} style={geometry[progress.current].style}>{actor(traveller,actors[0])}</div>}
    </div>
   </div>
   {c.mode==='arrows'&&<ol ref={setCommandElement} className="v-maze-commands" aria-label="Маршрут по стрелкам">{board.commands.map((command,i)=><li key={i} data-command-target={command.target} aria-current={c.trackRoute&&i===progress.command?'step':undefined} data-completed={c.trackRoute&&i<progress.command||undefined}><span>{mazeDirectionLabel(mazeDirection(command.direction,vertical),c.directionDisplay)}</span>{c.arrowPresentation!=='sequential'&&<b>{command.steps}</b>}</li>)}</ol>}
   {progress.finished?<div className="v-maze-arrival" style={{animationPlayState:paused?'paused':'running'}} aria-label={`${actors[0]} добрался до цели: ${actors[1]}`}><div>{actor(traveller,actors[0])}</div><div>{actor(goal,actors[1])}</div></div>:null}
   <span role="status" style={{position:'absolute',width:1,height:1,overflow:'hidden',clipPath:'inset(50%)',whiteSpace:'nowrap'}}>{feedback?(feedback.correct?'Верно!':'Попробуй ещё раз.'):''}</span>
  </GameStage></section>}</main></GameScreen>;
}
