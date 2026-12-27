import {requiresTextMaterial} from '../reading.ts';
import {mazeMode} from '../settings/compatibility.ts';
import {usePlayScene,useSceneDeadline} from '../phaser/PlayScene.tsx';
import {useSetting} from '../gamePreferences.tsx';
import {useMaterialOmissions} from '../design-system/useMaterialOmissions.ts';
import {useEffect,useMemo,useRef,useState} from 'react';
import {useLibrary} from '../useLibrary.ts';
import {useMaterialJob} from '../design-system/useMaterialJob.ts';
import {useTheme} from '../design-system/useTheme.ts';
import {useGameLimits} from '../design-system/GameLimits.tsx';
import {useRoundPlan} from '../design-system/useRoundPlan.tsx';
import {enterGameViewport,useGameViewport} from '../design-system/useGameViewport.ts';
import {playGameSound,setGameSound,useGameSoundOutcome} from '../design-system/game-audio.ts';
import {MOTION} from '../design-system/motion.ts';
import {defaultFilters} from '../model.ts';
import {initialLearning} from '../learning.ts';
import {defaultPresentation,pickUniqueMaterial,pickDistractors,partitionDifferentiation} from '../task-material-policy.ts';
import {effectiveMathSettings} from '../math-material.ts';
import {arithmeticDeck,type ConveyorCard} from '../conveyor.ts';
import {mazeWordPools} from '../maze-material.ts';
import {createMaze,initialMaze,fixedMazeDimensions,moveMaze,type MazeBoard,type MazeProgress,type MazeMode,type MazeGrid,type MazeArrowPresentation,type MazeDirectionDisplay} from '../maze.ts';
type Round={board:MazeBoard<ConveyorCard>;target?:string};
type MazeMaterial='pictures'|'words';
export function useMazeController(){
 const {words:allWords,error}=useLibrary(true),[theme,setTheme]=useTheme(),[learning,setLearning]=useSetting('learning',initialLearning),[filters,setFilters]=useSetting('filters',defaultFilters);
const {words,omit,restore}=useMaterialOmissions(allWords,learning);
 const [grid,setGrid]=useSetting<MazeGrid>('grid','6x4'),[result,setResult]=useState(false),[launchError,setLaunchError]=useState('');
 const [mode,setMode]=useSetting<MazeMode>('mode','rule'),[arrowPresentation,setArrowPresentation]=useSetting<MazeArrowPresentation>('arrowPresentation','sequential'),[directionDisplay,setDirectionDisplay]=useSetting<MazeDirectionDisplay>('directionDisplay','arrows'),[trackRoute,setTrackRoute]=useSetting('trackRoute',true),[materialOverride,setMaterialOverride]=useState<MazeMaterial|null>(null),[sound,setSound]=useSetting('sound',true),[shuffleKey,setShuffleKey]=useState(0);
 const material=requiresTextMaterial(learning)||learning.contentKinds?.some(k=>k!=='words')?'words':materialOverride??defaultPresentation(learning),setMaterial=(v:MazeMaterial)=>setMaterialOverride(v);
 const [board,setBoard]=useState<MazeBoard<ConveyorCard>|null>(null),[target,setTarget]=useState<string>(),[progress,setProgress]=useState<MazeProgress>(initialMaze),[paused,setPaused]=useState(false),[feedback,setFeedback]=useState<{target:number;correct:boolean}|null>(null);
 const lastRoute=useRef<number[]>([]),current=useRef(progress),locked=useRef(false);current.current=progress;
 const roundPlan=useRoundPlan<Round>('maze'),limits=useGameLimits(!!board&&!progress.finished,paused||!!feedback,'scene');
 const dimensions=useMemo(()=>fixedMazeDimensions(grid),[grid]),level=dimensions.columns*dimensions.rows<=12?1:dimensions.columns*dimensions.rows<=23?2:dimensions.columns*dimensions.rows<=32?3:dimensions.columns*dimensions.rows<=41?4:5;
 const touch=typeof window!=='undefined'&&(window.matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0);
 const effectiveMode=mazeMode(learning,mode);
 const {result:materialResult,busy:poolBusy,error:poolError}=useMaterialJob(words,{kind:'maze',filters,learning,material,mode:effectiveMode},'maze',learning.mode!=='math');
 const pools=useMemo<{yes:ConveyorCard[];no:ConveyorCard[];error?:string}>(()=>{try{
  if(learning.mode==='math'){const m=effectiveMathSettings(learning.math,learning.materialDifficulty??6);const cards=arithmeticDeck(200,m.target,true,Math.random,m,learning);return {yes:cards.filter(c=>c.expected),no:cards.filter(c=>!c.expected)}}
  if(materialResult?.kind==='maze')return {yes:materialResult.yes,no:materialResult.no};return {yes:[],no:[],error:poolError||'Подбираем материал…'};
 }catch(e){return {yes:[],no:[],error:e instanceof Error?e.message:'Не удалось подобрать материал.'}}
 },[learning,materialResult,poolError]);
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
   return pickUniqueMaterial(fresh.length>=n?fresh:pool,n,key,Math.random,c=>c.word?.weight||c.selectionWord?.weight||1,c=>c.word??c.selectionWord);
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
 const release=useSceneDeadline(feedback?'feedback':null,paused,MOTION.mazeFeedbackMs,()=>{setFeedback(null);locked.current=false});
 const runtime=usePlayScene('maze',ms=>{
  limits.advance(ms);
  release(ms);
 });
 useEffect(()=>{if(!board||!progress.finished||paused||result)return;const timer=setTimeout(()=>{const next=roundPlan.advance(limits.stars(board.path.length,board.path.length+progress.errors));if(next?.[0])loadRound(next[0]);else setResult(true)},MOTION.mazeArrivalMs);return()=>clearTimeout(timer)},[board,progress.finished,paused,result]);
 useEffect(()=>setGameSound(sound),[sound]);useGameSoundOutcome(limits.lost?'lose':result?'win':null);
 useEffect(()=>{const hide=()=>{if(document.hidden)setPaused(true)};document.addEventListener('visibilitychange',hide);return()=>document.removeEventListener('visibilitychange',hide)},[]);
 useGameViewport(!!board);
 const settings=()=>{setLaunchError('');setShuffleKey(n=>n+1);setBoard(null);setResult(false);setFeedback(null);locked.current=false;setPaused(false);setProgress(initialMaze())};
 return {poolBusy,poolError,runtime,repeat:()=>roundPlan.repeat(first=>loadRound(first[0])),omit,restore,words,error,theme,setTheme,learning,setLearning,filters,setFilters,mode:effectiveMode,setMode,grid,setGrid,arrowPresentation,setArrowPresentation,directionDisplay,setDirectionDisplay,trackRoute,setTrackRoute,dimensions,touch,launchError,result,material,setMaterial,setMaterialOverride,sound,setSound,shuffleKey,setShuffleKey,board,target,progress,paused,setPaused,feedback,limits,roundPlan,pools,materialPreview,preparation,start,choose:(index:number)=>runtime.dispatch?.(()=>choose(index)),settings};
}
