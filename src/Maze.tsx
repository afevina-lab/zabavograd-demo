import {RoundProgress} from './visual/compositions/RoundStatus.tsx';
import {useCallback,useEffect,useState,type CSSProperties} from 'react';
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
 const {setElement,geometry}=usePlayLayout(c.runtime,layout);
 const actors=MAZE_ACTORS[c.theme],traveller=c.words.find(w=>w.label===actors[0]&&w.variants?.length),goal=c.words.find(w=>w.label===actors[1]&&w.variants?.length);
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
   <div className="v-maze-map" data-vertical={vertical} data-arrival={progress.finished||undefined} style={{'--maze-columns':columns,'--maze-rows':rows} as CSSProperties}>
    <div ref={setElement} className="v-maze-grid" aria-label="Клетки лабиринта">{geometry&&board.cells.map(({item},i)=>{const box=geometry[i],atFinish=i===finish&&progress.current===finish;return <CardButton framed={false} key={i} className="v-maze-cell" data-maze-cell={i} data-maze-start={i===0?0:undefined} data-maze-goal={atFinish?i:undefined} data-maze-row={box.row} data-maze-column={box.column} style={box.style} data-visited={progress.visited.includes(i)||undefined} feedback={feedback?.target===i?(feedback.correct?'correct':'wrong'):'idle'} aria-label={i===0?'Старт':atFinish?'Финиш':`Строка ${box.row+1}, столбец ${box.column+1}: ${item.text}`} disabled={blocked||i===0||atFinish||progress.visited.includes(i)} onClick={()=>c.choose(i)}>{i===0||atFinish?<>{progress.current===i&&actor(traveller,actors[0])}<small>{i===0?'Старт':'Финиш'}</small></>:item.word?.exercise?<ExerciseFace word={item.word}/>:c.material!=='words'&&item.word?.variants?.[0]?<CardArtwork image={item.word.variants[0]} label={item.text}/>:<FitCopy game>{readingLabel(item.text,c.learning)}</FitCopy>}</CardButton>})}
     {geometry&&progress.current>0&&progress.current<finish&&!progress.finished&&<div className="v-maze-traveller" aria-label={actors[0]} style={geometry[progress.current].style}>{actor(traveller,actors[0])}</div>}
    </div>
   </div>
   {c.mode==='arrows'&&<ol className="v-maze-commands" aria-label="Маршрут по стрелкам">{board.commands.map((command,i)=><li key={i} data-command-target={command.target} aria-current={c.trackRoute&&i===progress.command?'step':undefined} data-completed={c.trackRoute&&i<progress.command||undefined}><span>{mazeDirectionLabel(mazeDirection(command.direction,vertical),c.directionDisplay)}</span>{c.arrowPresentation!=='sequential'&&<b>{command.steps}</b>}</li>)}</ol>}
   {progress.finished?<div className="v-maze-arrival" style={{animationPlayState:paused?'paused':'running'}} aria-label={`${actors[0]} добрался до цели: ${actors[1]}`}><div>{actor(traveller,actors[0])}</div><div>{actor(goal,actors[1])}</div></div>:null}
   <span role="status" style={{position:'absolute',width:1,height:1,overflow:'hidden',clipPath:'inset(50%)',whiteSpace:'nowrap'}}>{feedback?(feedback.correct?'Верно!':'Попробуй ещё раз.'):''}</span>
  </GameStage></section>}</main></GameScreen>;
}
