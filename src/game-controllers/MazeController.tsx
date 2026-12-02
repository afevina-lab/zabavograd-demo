import {useEffect,useMemo,useRef,useState} from 'react';
import {useLibrary} from '../useLibrary.ts';
import {useTheme} from '../design-system/useTheme.ts';
import {useGameLimits} from '../design-system/GameLimits.tsx';
import {useRoundPlan} from '../design-system/useRoundPlan.tsx';
import {enterGameViewport,useGameViewport} from '../design-system/useGameViewport.ts';
import {playGameSound,setGameSound,useGameSoundOutcome} from '../design-system/game-audio.ts';
import {MOTION} from '../design-system/motion.ts';
import {defaultFilters} from '../model.ts';
import {initialLearning,learningPool} from '../learning.ts';
import {defaultPresentation,pickUniqueMaterial,pickDistractors,partitionDifferentiation,validDistractor} from '../task-material-policy.ts';
import {arithmeticDeck,validConveyorNegative,type ConveyorCard} from '../conveyor.ts';
import {createMaze,initialMaze,fixedMazeDimensions,moveMaze,type MazeBoard,type MazeProgress,type MazeMode,type MazeGrid,type MazeArrowPresentation,type MazeDirectionDisplay} from '../maze.ts';
type Round={board:MazeBoard<ConveyorCard>;target?:string};
export function useMazeController(){
 const {words,error}=useLibrary(),[theme,setTheme]=useTheme(),[learning,setLearning]=useState(initialLearning),[filters,setFilters]=useState(defaultFilters);
 const [grid,setGrid]=useState<MazeGrid>('7x4'),[result,setResult]=useState(false),[launchError,setLaunchError]=useState('');
 const [mode,setMode]=useState<MazeMode>('rule'),[arrowPresentation,setArrowPresentation]=useState<MazeArrowPresentation>('sequential'),[directionDisplay,setDirectionDisplay]=useState<MazeDirectionDisplay>('arrows'),[trackRoute,setTrackRoute]=useState(true),[materialOverride,setMaterialOverride]=useState<string|null>(null),[sound,setSound]=useState(true),[shuffleKey,setShuffleKey]=useState(0);
 const material=materialOverride??defaultPresentation(learning),setMaterial=(v:string)=>setMaterialOverride(v);
 const [board,setBoard]=useState<MazeBoard<ConveyorCard>|null>(null),[target,setTarget]=useState<string>(),[progress,setProgress]=useState<MazeProgress>(initialMaze),[paused,setPaused]=useState(false),[feedback,setFeedback]=useState<{target:number;correct:boolean}|null>(null);
 const lastRoute=useRef<number[]>([]),current=useRef(progress),locked=useRef(false);current.current=progress;
 const roundPlan=useRoundPlan<Round>('maze'),limits=useGameLimits(!!board&&!progress.finished,paused||!!feedback);
 const dimensions=useMemo(()=>fixedMazeDimensions(grid),[grid]),level=dimensions.columns*dimensions.rows<=15?1:dimensions.columns*dimensions.rows<=25?2:dimensions.columns*dimensions.rows<=35?3:4;
 const touch=typeof window!=='undefined'&&(window.matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0);
 const effectiveMode=learning.mode==='structure'?'arrows':mode;
 const pools=useMemo<{yes:ConveyorCard[];no:ConveyorCard[];error?:string}>(()=>{try{
  if(learning.mode==='math'){const m=learning.math;const cards=arithmeticDeck(200,m?.target||10,true,Math.random,{add:m?.add!==false,subtract:!!m?.subtract,multiply:!!m?.multiply,divide:!!m?.divide,includeZero:m?.includeZero!==false});return {yes:cards.filter(c=>c.expected),no:cards.filter(c=>!c.expected)}}
  const suitable=learningPool(words,filters,learning).filter(w=>material!=='pictures'||learning.mode==='exercise'||w.variants?.length);
  const card=(w:typeof words[number],expected:boolean):ConveyorCard=>({id:w.id,text:w.label,word:w,expected});
  if(learning.mode==='exercise')return {yes:suitable.filter(w=>effectiveMode==='arrows'?w.exercise?.expected!==false:w.exercise?.expected===true).map(w=>card(w,true)),no:suitable.filter(w=>w.exercise?.expected===false).map(w=>card(w,false))};
  if(effectiveMode==='arrows'||learning.mode==='differentiation')return {yes:suitable.map(w=>card(w,true)),no:[]};
  const ids=new Set(suitable.map(w=>w.id)),labels=new Set(suitable.map(w=>w.label.toLocaleLowerCase('ru')));
  const universe=learningPool(words,filters,initialLearning).filter(w=>(material!=='pictures'||w.variants?.length)&&(!['automation','search'].includes(learning.mode)||learning.searchTarget==='letter'||!!w.phonemes));
  const negative=universe.filter(w=>!ids.has(w.id)&&!labels.has(w.label.toLocaleLowerCase('ru'))&&validConveyorNegative(w,learning)&&validDistractor(w,learning)&&(learning.mode!=='lexical'||w.categories?.length));
  return {yes:suitable.map(w=>card(w,true)),no:negative.map(w=>card(w,false))};
 }catch(e){return {yes:[],no:[],error:e instanceof Error?e.message:'Не удалось подобрать материал.'}}
 },[words,filters,learning,material,effectiveMode]);
 const targets=useMemo(()=>effectiveMode==='rule'&&learning.mode==='differentiation'&&learning.sounds.length>1?learning.sounds.filter(s=>{const p=partitionDifferentiation(pools.yes.flatMap(c=>c.word?[c.word]:[]),learning,s);return p.yes.length&&p.no.length}):[],[pools,learning,effectiveMode]);
 const makeRound=(previous:number[],roundTarget?:string,used=new Set<string>()):Round=>{
  if(pools.error)throw Error(pools.error);
  const partition=roundTarget?partitionDifferentiation(pools.yes.flatMap(c=>c.word?[c.word]:[]),learning,roundTarget):null;
  const card=(w:typeof words[number],expected:boolean):ConveyorCard=>({id:w.id,text:w.label,word:w,expected});
  const yes=partition?partition.yes.map(w=>card(w,true)):pools.yes,no=partition?partition.no.map(w=>card(w,false)):pools.no;
  const select=(pool:ConveyorCard[],n:number,correct:boolean)=>{
   if(!n)return [];
   if(!correct&&!roundTarget&&['lexical','automation','search'].includes(learning.mode)){
    const candidates=pool.flatMap(c=>c.word?[c.word]:[]),fresh=candidates.filter(w=>!used.has(w.id));
    const picked=pickDistractors(fresh.length>=n?fresh:candidates,n,learning);
    return picked.map(w=>card(w,false));
   }
   const fresh=pool.filter(c=>!used.has(c.id)),key=(c:ConveyorCard)=>c.text.toLocaleLowerCase('ru');
   return pickUniqueMaterial(fresh.length>=n?fresh:pool,n,key,Math.random,c=>c.word?.weight||1);
  };
  const b=createMaze(dimensions,yes,no,effectiveMode,level,Math.random,arrowPresentation,previous,select);
  b.cells.slice(1).forEach(c=>used.add(c.item.id));return {board:b,target:roundTarget};
 };
 const preparation=useMemo(()=>{try{if(effectiveMode==='rule'&&learning.mode==='differentiation'&&!targets.length)throw Error('Недостаточно материала для противопоставления выбранных звуков.');return {round:makeRound(lastRoute.current,targets.length?targets[shuffleKey%targets.length]:undefined),error:''}}catch(e){return {round:null,error:e instanceof Error?e.message:'Не удалось подготовить поле.'}}},[pools,dimensions,effectiveMode,level,arrowPresentation,shuffleKey,targets,learning]);
 const materialPreview=useMemo(()=>[...new Map((preparation.round?.board.cells.slice(1)||[]).map(({item})=>[item.id,item])).values()],[preparation.round]);
 const loadRound=(round:Round)=>{lastRoute.current=round.board.path;setTarget(round.target);setLaunchError('');limits.reset();setResult(false);setBoard(round.board);current.current=initialMaze();setProgress(current.current);setPaused(false);setFeedback(null);locked.current=false};
 const start=()=>{if(!preparation.round&&!board)return;try{
  const rounds:Round[]=[],used=new Set<string>();let previous=lastRoute.current;
  for(let i=0;i<roundPlan.rounds;i++){const r=i===0&&!board&&preparation.round?preparation.round:makeRound(previous,targets.length?targets[(shuffleKey+i)%targets.length]:undefined,used);rounds.push(r);previous=r.board.path;r.board.cells.slice(1).forEach(c=>used.add(c.item.id))}
  enterGameViewport();roundPlan.request(rounds,first=>loadRound(first[0]),{maxRounds:rounds.length});
 }catch(e){setLaunchError(e instanceof Error?e.message:'Не удалось подготовить маршрут.');setBoard(null);setResult(false)}};
 const choose=(cell:number)=>{if(!board||paused||limits.lost||current.current.finished||locked.current)return;const next=moveMaze(board,current.current,cell,effectiveMode);current.current=next.state;setProgress(next.state);setFeedback({target:cell,correct:next.correct});locked.current=true;if(!next.correct)limits.mistake(1,'maze:'+next.state.errors);playGameSound(next.correct?'match':'wrong',theme,sound)};
 useEffect(()=>{if(!feedback||paused)return;const timer=setTimeout(()=>{setFeedback(null);locked.current=false},MOTION.mazeFeedbackMs);return()=>clearTimeout(timer)},[feedback,paused]);
 useEffect(()=>{if(!board||!progress.finished||paused||result)return;const timer=setTimeout(()=>{const next=roundPlan.advance(limits.stars(board.path.length,board.path.length+progress.errors));if(next?.[0])loadRound(next[0]);else setResult(true)},MOTION.mazeArrivalMs);return()=>clearTimeout(timer)},[board,progress.finished,paused,result]);
 useEffect(()=>setGameSound(sound),[sound]);useGameSoundOutcome(limits.lost?'lose':result?'win':null);
 useEffect(()=>{const hide=()=>{if(document.hidden)setPaused(true)};document.addEventListener('visibilitychange',hide);return()=>document.removeEventListener('visibilitychange',hide)},[]);
 useGameViewport(!!board);
 const settings=()=>{setLaunchError('');setShuffleKey(n=>n+1);setBoard(null);setResult(false);setFeedback(null);locked.current=false;setPaused(false);setProgress(initialMaze())};
 return {words,error,theme,setTheme,learning,setLearning,filters,setFilters,mode:effectiveMode,setMode,grid,setGrid,arrowPresentation,setArrowPresentation,directionDisplay,setDirectionDisplay,trackRoute,setTrackRoute,dimensions,touch,launchError,result,material,setMaterial,setMaterialOverride,sound,setSound,shuffleKey,setShuffleKey,board,target,progress,paused,setPaused,feedback,limits,roundPlan,pools,materialPreview,preparation,start,choose,settings};
}
