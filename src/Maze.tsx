import {useEffect,useState,type CSSProperties} from 'react';
import {mazePosition,mazeDirection} from './maze.ts';
import {useMazeController} from './game-controllers/MazeController.tsx';
import {GameSettings} from './settings/GameSettings.tsx';
import {GameScreen,GameStage} from './design-system/GameShell.tsx';
import {GameToolbar} from './GameToolbar.tsx';
import {GameDialog} from './design-system/GameDialog.tsx';
import {IconButton,Button} from './visual/primitives/Buttons.tsx';
import {CardButton} from './visual/primitives/Card.tsx';
import {FitCopy} from './visual/primitives/FitCopy.tsx';
import {CardArtwork} from './CardArtwork.tsx';
import {ExerciseFace} from './ExerciseFace.tsx';
import {MAZE_ACTORS} from './design-system/themes.ts';
import {taskById} from './task-registry.ts';
import {readingLabel} from './reading.ts';
import {starsForScore} from './result-score.ts';
export function Maze(){
 const c=useMazeController(),{board,progress,paused,feedback}=c;
 const [portrait,setPortrait]=useState(()=>matchMedia('(orientation:portrait)').matches);
 useEffect(()=>{const media=matchMedia('(orientation:portrait)'),update=()=>setPortrait(media.matches);media.addEventListener('change',update);return()=>media.removeEventListener('change',update)},[]);
 const position=(index:number)=>mazePosition(index,board?.size||3,portrait);
 const edgePosition=(index:number)=>portrait?{gridRow:1,gridColumn:position(index).column+1}:{gridRow:position(index).row+1};
 const actors=MAZE_ACTORS[c.theme],traveller=c.words.find(w=>w.label===actors[0]&&w.variants?.length),goal=c.words.find(w=>w.label===actors[1]&&w.variants?.length);
 const actor=(word:typeof traveller,label:string)=>word?.variants?.[0]?<CardArtwork image={word.variants[0]} label={label}/>:<span>{label}</span>;
 const ruleLabel=c.learning.mode==='lexical'?[...new Set((c.learning.categoryPaths||[]).map(p=>p.split('/').at(-1)))].join(', '):c.learning.mode==='math'?'верные равенства':c.learning.mode==='exercise'?taskById(c.learning.exercise?.task||'')?.title:c.learning.sounds.length?'Звуки: '+c.learning.sounds.map(s=>s.toUpperCase()).join(', '):'выбранное условие';
 const blocked=paused||!!c.limits.lost||progress.finished||!!feedback;
 return <GameScreen theme={c.theme} active={!!board}><main>{!board?<GameSettings game="maze" context={c}/>:<section className="v-play-area play-area" aria-label="Лабиринт"><GameToolbar task={c.mode==='rule'?'Пройди по правилу: '+ruleLabel:'Пройди по стрелкам снизу'}
  pause={<IconButton size="toolbar" label={paused?'Продолжить':'Пауза'} icon={paused?'Play':'Pause'} onClick={()=>c.setPaused(v=>!v)}/>}
  sound={<IconButton size="toolbar" label={c.sound?'Выключить звук':'Включить звук'} icon={c.sound?'Sound':'SoundOff'} onClick={()=>c.setSound(v=>!v)}/>}
  fullscreen={<IconButton size="toolbar" label="Полный экран" icon="Sight" onClick={()=>{if(document.fullscreenElement)void document.exitFullscreen();else void document.documentElement.requestFullscreen().catch(()=>{})}}/>}
  status={<><span>{board.size} × {board.size}</span>{c.limits.status}</>}/>
  <GameStage theme={c.theme} className="maze-stage" celebrate={progress.finished} overlay={(paused||progress.finished||c.limits.lost)&&<GameDialog title={c.limits.lost||(progress.finished?'Добрались до цели!':'Пауза')} stars={progress.finished||c.limits.lost?starsForScore(new Set(progress.visited).size,(progress.finished?new Set(progress.visited).size:Math.max(board.path.length,new Set(progress.visited).size))+progress.errors):undefined} onContinue={paused&&!progress.finished&&!c.limits.lost?()=>c.setPaused(false):undefined} onRepeat={c.start} onSettings={c.settings}/>}>
   <div className="v-maze-map" data-portrait={portrait} style={{'--maze-size':board.size} as CSSProperties}>
    <div className="v-maze-edge" aria-label="Старт"><div className="v-maze-start" data-maze-start={board.path[0]} style={edgePosition(board.path[0])}>{progress.current<0?actor(traveller,actors[0]):<span aria-hidden="true">{mazeDirection('→',portrait)}</span>}</div></div>
    <div className="v-maze-grid" aria-label="Клетки лабиринта">{board.cells.map(({item},i)=><CardButton key={i} className="v-maze-cell" data-maze-cell={i} style={{gridRow:position(i).row+1,gridColumn:position(i).column+1}} data-visited={progress.visited.includes(i)||undefined} feedback={feedback?.target===i?(feedback.correct?'correct':'wrong'):'idle'} aria-label={`Строка ${position(i).row+1}, столбец ${position(i).column+1}: ${item.text}`} disabled={blocked} onClick={()=>c.choose(i)}>{item.word?.exercise?<ExerciseFace word={item.word}/>:c.material==='pictures'&&item.word?.variants?.[0]?<CardArtwork image={item.word.variants[0]} label={item.text}/>:<FitCopy game>{readingLabel(item.text,c.learning)}</FitCopy>}</CardButton>)}
     {progress.current>=0&&!progress.finished&&<div className="v-maze-traveller" aria-label={actors[0]} style={{left:`${position(progress.current).column/board.size*100}%`,top:`${position(progress.current).row/board.size*100}%`}}>{actor(traveller,actors[0])}</div>}
    </div>
    <div className="v-maze-edge"><Button tone="quiet" className="v-maze-goal" data-maze-goal={board.path.at(-1)} style={edgePosition(board.path.at(-1)!)} aria-label={`Цель: ${actors[1]}`} disabled={blocked} onClick={()=>c.choose(board.cells.length)}>{actor(goal,actors[1])}</Button></div>
   </div>
   {c.mode==='arrows'?<ol className="v-maze-commands" aria-label="Маршрут по стрелкам">{board.commands.map((command,i)=><li key={i} data-command-target={command.target} aria-current={i===progress.command?'step':undefined} data-completed={i<progress.command||undefined}><span>{mazeDirection(command.direction,portrait)}</span>{c.level>=3&&<b>{command.steps}</b>}</li>)}</ol>:<p className="v-maze-instruction">Нажимай на подходящую соседнюю клетку. По диагонали ходить нельзя.</p>}
   <p role="status" className="v-maze-status">{feedback?(feedback.correct?'Верно!':c.mode==='arrows'?'Посмотри на стрелку и попробуй ещё.':'Эта клетка не подходит. Попробуй другую.'):progress.current<0?'Начни с клетки напротив путешественника.':c.mode==='arrows'?'Нажми на клетку, куда приведёт следующая стрелка.':portrait?'Продолжай путь к цели снизу.':'Продолжай путь к цели справа.'}</p>
  </GameStage></section>}</main></GameScreen>;
}
