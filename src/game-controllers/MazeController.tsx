import {useEffect,useMemo,useRef,useState} from 'react';
import {useLibrary} from '../useLibrary.ts';
import {useTheme} from '../design-system/useTheme.ts';
import {useGameLimits} from '../design-system/GameLimits.tsx';
import {enterGameViewport,useGameViewport} from '../design-system/useGameViewport.ts';
import {playGameSound,setGameSound,useGameSoundOutcome} from '../design-system/game-audio.ts';
import {MOTION} from '../design-system/motion.ts';
import {defaultFilters} from '../model.ts';
import {contentKinds} from '../reading.ts';
import {initialLearning,learningPool} from '../learning.ts';
import {arithmeticDeck,validConveyorNegative,type ConveyorCard} from '../conveyor.ts';
import {createMaze,initialMaze,mazeDimensions,moveMaze,type MazeBoard,type MazeProgress,type MazeMode,type MazeLayout,type MazeArrowPresentation,type MazeDirectionDisplay,mazeRuleCardCounts,mazeCellCount} from '../maze.ts';
export function useMazeController(){
 const {words,error}=useLibrary(),[theme,setTheme]=useTheme(),[learning,setLearning]=useState(initialLearning),[filters,setFilters]=useState(defaultFilters);
 const [layout,setLayout]=useState<MazeLayout>('auto'),[result,setResult]=useState(false);
 const [mode,setMode]=useState<MazeMode>('rule'),[level,setLevelState]=useState(1),[arrowPresentation,setArrowPresentation]=useState<MazeArrowPresentation>('sequential'),[directionDisplay,setDirectionDisplay]=useState<MazeDirectionDisplay>('arrows'),[material,setMaterial]=useState('pictures'),[sound,setSound]=useState(true),[shuffleKey,setShuffleKey]=useState(0);
 const [viewport,setViewport]=useState(()=>({width:typeof window==='undefined'?1200:window.innerWidth,height:typeof window==='undefined'?800:window.innerHeight}));
 useEffect(()=>{const update=()=>setViewport({width:window.innerWidth,height:window.innerHeight});window.addEventListener('resize',update);return()=>window.removeEventListener('resize',update)},[]);
 const setLevel=(n:number)=>{const value=Math.max(1,Math.min(5,Math.round(n)));setLevelState(value)};
 const [board,setBoard]=useState<MazeBoard<ConveyorCard>|null>(null),[progress,setProgress]=useState<MazeProgress>(initialMaze),[paused,setPaused]=useState(false),[feedback,setFeedback]=useState<{target:number;correct:boolean}|null>(null);
 const current=useRef(progress),locked=useRef(false);current.current=progress;
 const limits=useGameLimits(!!board&&!progress.finished,paused||!!feedback);
 const vertical=layout==='vertical'||layout==='auto'&&viewport.height>viewport.width;
 const dimensions=useMemo(()=>mazeDimensions(level,viewport.width,viewport.height,layout),[level,viewport.width,viewport.height,layout]);
 const displayDimensions=vertical?{columns:dimensions.rows,rows:dimensions.columns}:{columns:dimensions.columns,rows:dimensions.rows};
 const pools=useMemo<{yes:ConveyorCard[];no:ConveyorCard[];error?:string}>(()=>{try{
  if(learning.mode==='math'){const m=learning.math;const cards=arithmeticDeck(72,m?.target||10,true,Math.random,{add:m?.add!==false,subtract:!!m?.subtract,multiply:!!m?.multiply,divide:!!m?.divide,includeZero:m?.includeZero!==false});return {yes:cards.filter(c=>c.expected),no:cards.filter(c=>!c.expected)}}
  const suitable=learningPool(words,filters,learning).filter(w=>material!=='pictures'||learning.mode==='exercise'||w.variants?.length);
  const card=(w:typeof words[number],expected:boolean):ConveyorCard=>({id:w.id,text:w.label,word:w,expected});
  if(learning.mode==='exercise')return {yes:suitable.filter(w=>w.exercise?.expected===true).map(w=>card(w,true)),no:suitable.filter(w=>w.exercise?.expected===false).map(w=>card(w,false))};
  const ids=new Set(suitable.map(w=>w.id)),labels=new Set(suitable.map(w=>w.label.toLocaleLowerCase('ru')));
  const universe=learningPool(words,filters,initialLearning).filter(w=>(material!=='pictures'||w.variants?.length)&&(!['automation','differentiation','search'].includes(learning.mode)||learning.searchTarget==='letter'||!!w.phonemes));
  const negative=universe.filter(w=>!ids.has(w.id)&&!labels.has(w.label.toLocaleLowerCase('ru'))&&validConveyorNegative(w,learning)&&(learning.mode!=='lexical'||w.categories?.length)&&(learning.mode!=='structure'||w.type!==null));
  return {yes:suitable.map(w=>card(w,true)),no:negative.map(w=>card(w,false))};
 }catch(e){return {yes:[],no:[],error:e instanceof Error?e.message:'Не удалось подобрать материал.'}}
 },[words,filters,learning,material]);
 const materialSelection=useMemo(()=>{const signature=[...pools.yes,...pools.no].map(x=>x.id).sort().join('|');let seed=shuffleKey+1;for(const ch of signature)seed=(seed*31+ch.charCodeAt(0))>>>0;const take=(pool:ConveyorCard[],limit:number,offset:number)=>{const a=[...pool].sort((x,y)=>x.id.localeCompare(y.id));let s=(seed+offset)>>>0;const rng=()=>((s=(s*1664525+1013904223)>>>0)/4294967296);for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,Math.min(limit,a.length))};const counts=mazeRuleCardCounts(dimensions,!vertical);return {yes:take(pools.yes,counts.correct,0),no:take(pools.no,Math.max(1,counts.incorrect),7919)}},[pools,dimensions,vertical,shuffleKey]);
 const materialPreview=useMemo(()=>[...new Map([...materialSelection.yes,...materialSelection.no].map(x=>[x.id,x])).values()],[materialSelection]);
 const preparation=useMemo(()=>{try{if(pools.error)throw Error(pools.error);const positive=mode==='arrows'?[...materialSelection.yes,...materialSelection.no]:materialSelection.yes;return {board:createMaze(dimensions,positive,materialSelection.no,mode,level,Math.random,arrowPresentation,!vertical),error:''}}catch(e){return {board:null,error:e instanceof Error?e.message:'Не удалось подготовить поле.'}}},[pools.error,materialSelection,dimensions,mode,level,arrowPresentation,vertical]);
 const start=()=>{if(!preparation.board)return;enterGameViewport(false);limits.reset();setResult(false);setBoard(preparation.board);current.current=initialMaze();setProgress(current.current);setPaused(false);setFeedback(null);locked.current=false};
 const choose=(target:number)=>{if(!board||paused||limits.lost||current.current.finished||locked.current)return;const next=moveMaze(board,current.current,target,mode);current.current=next.state;setProgress(next.state);setFeedback({target,correct:next.correct});locked.current=true;if(!next.correct)limits.mistake(1,'maze:'+next.state.errors);playGameSound(next.correct?'match':'wrong',theme,sound)};
 useEffect(()=>{if(!feedback||paused)return;const timer=setTimeout(()=>{setFeedback(null);locked.current=false},MOTION.mazeFeedbackMs);return()=>clearTimeout(timer)},[feedback,paused]);
 useEffect(()=>{if(learning.mode==='math'||learning.mode==='reading'||contentKinds(learning).some(k=>k!=='words'))setMaterial('words')},[learning]);
 useEffect(()=>{if(!progress.finished||paused)return;const timer=setTimeout(()=>setResult(true),MOTION.mazeArrivalMs);return()=>clearTimeout(timer)},[progress.finished,paused]);
 useEffect(()=>setGameSound(sound),[sound]);
 useGameSoundOutcome(limits.lost?'lose':result?'win':null);
 useEffect(()=>{const hide=()=>{if(document.hidden)setPaused(true)};document.addEventListener('visibilitychange',hide);return()=>document.removeEventListener('visibilitychange',hide)},[]);
 useGameViewport(!!board);
 const settings=()=>{setBoard(null);setResult(false);setFeedback(null);locked.current=false;setPaused(false)};
 return {words,error,theme,setTheme,learning,setLearning,filters,setFilters,mode,setMode,level,setLevel,displayDimensions,arrowPresentation,setArrowPresentation,directionDisplay,setDirectionDisplay,dimensions,layout,setLayout,result,material,setMaterial,sound,setSound,shuffleKey,setShuffleKey,board,progress,paused,setPaused,feedback,limits,pools,materialPreview,preparation,start,choose,settings};
}
