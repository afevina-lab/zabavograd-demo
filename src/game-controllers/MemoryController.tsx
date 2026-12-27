import {memoryDerivedFormat} from '../derived-formats.ts';
import {usePlayLayout,usePlayScene,useSceneDeadline} from '../phaser/PlayScene.tsx';
import {useSetting} from '../gamePreferences.tsx';
import {useMaterialOmissions} from '../design-system/useMaterialOmissions.ts';
import { usePairFeedback } from "../design-system/usePairFeedback.ts";
import { useRoundPlan } from "../design-system/useRoundPlan.tsx";
import { playGameSound, useGameSoundOutcome, setGameSound } from "../design-system/game-audio.ts";
import { useGameViewport, enterGameViewport } from "../design-system/useGameViewport.ts";
import { automaticLives,memoryStars,memoryOpeningLimit,manualLives, type LifeMode } from "../life-policy.ts";
import { usePreparedMaterial } from "../design-system/usePreparedMaterial.tsx";
import { memorySceneLayout } from "../visual/games/geometry.ts";
import { useLibrary } from "../useLibrary.ts";
import {useLearningJob} from "../design-system/useMaterialJob.ts";
import { hasMaterial, distinctCaptions } from "../material-policy.ts";
import { compatibleMemoryMode } from "../reading.ts";
import { useCallback,useEffect,useMemo,useRef,useState } from "react";
import { defaultFilters, newRound, tick, removeLife, type Word, type Round, type Filters, type MemoryMode } from "../model.ts";
import { useTheme, readPreferences } from "../design-system/useTheme.ts";
import { MOTION } from "../design-system/motion.ts";
import { initialLearning, learningPool, balancedPick } from "../learning.ts";
const readPrefs=readPreferences;
const prefs=readPrefs();
const formatTime=(n:number)=>`${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`;
export function useMemoryController(){
const [lifeCount,setLifeCount]=useSetting('lifeCount',5);
const [lifeMode,setLifeMode]=useSetting<LifeMode>('lifeMode','mistakes');
const stageRef=useRef<HTMLDivElement>(null);
const cameraRef=useRef<HTMLDivElement>(null);
const [backStyle,setBackStyle]=useSetting<'numbers'|'colors'|'shapes'>('backStyle','numbers');
const [wordOnLeft,setWordOnLeft]=useSetting('wordOnLeft',true);
const [requestedMode,setMode]=useSetting<MemoryMode>('requestedMode','image-image'),[captions,setCaptions]=useSetting('captions',false);
const [learning,setLearning]=useSetting('learning',initialLearning),[settingsOpen,setSettingsOpen]=useState(true);
const mode=compatibleMemoryMode(requestedMode,learning);
const derivedKind=memoryDerivedFormat(mode);
const gameRoot=useRef<HTMLDivElement>(null);
const [deal,setDeal]=useState(0);
const [soundOn,setSoundOn]=useSetting('soundOn',true);
const roundPlan=useRoundPlan<Word>('memory');
const {rounds,setRounds}=roundPlan;
const sessionStats=useRef({matched:0,turns:0,elapsed:0,excess:0,manual:0});
function playSound(name:string){playGameSound(name,theme,soundOn)}
function nextRound(){const next=roundPlan.advance(memoryStars(round?.matched.length||0,round?round.deck.length/2:0,round?.excess,round?.manualPenalties));if(!next)return;if(round){sessionStats.current.matched+=round.matched.length;sessionStats.current.turns+=round.turns;sessionStats.current.elapsed+=round.elapsed;sessionStats.current.excess+=round.excess||0;sessionStats.current.manual+=round.manualPenalties||0;}playSound('deal');setPaused(false);undo.current=null;setMessage('');setRound(newRound(next,preview,timed?seconds:null,withLives?lifeCount:null,mode,{openingLimit:memoryOpeningLimit(next.length,learning.gameDifficulty,preview,learning.materialDifficulty,mode),automaticLives:automaticLives(lifeMode)}));setPreviewLeft(20);setDeal(n=>n+1);}
const {words:allWords,error:loadError}=useLibrary(true);
const {words,omit,restore}=useMaterialOmissions(allWords,learning);
const [filters,setFilters]=useSetting<Filters>('filters',defaultFilters),[pairs,setPairs]=useSetting<number>('pairs',6);
const [theme,setTheme]=useTheme();
const [preview,setPreview]=useSetting('preview',false),[timed,setTimed]=useSetting('timed',false),[seconds,setSeconds]=useSetting('seconds',120),[withLives,setWithLives]=useSetting('withLives',false);
useEffect(()=>setGameSound(soundOn),[soundOn]);
const [selectionOverride,setSelectionOverride]=useState<{pool:Word[];pairs:number;rounds:number;words:Word[];manual:boolean}|null>(null),[round,setRound]=useState<Round|null>(null),[paused,setPaused]=useState(false),[previewLeft,setPreviewLeft]=useState(20);
const [showPicker,setShowPicker]=useState(false),[chosen,setChosen]=useState<string[]>([]),[search,setSearch]=useState(''),[message,setMessage]=useState('');
useGameSoundOutcome(round?.phase==='lost'?'lose':round?.phase==='won'&&roundPlan.isLast?'win':null);
const [pairAnimating,setPairAnimating]=useState(false);
const [peek,setPeek]=useState<{key:string;open:string[];deal:number}|null>(null);
const activePeek=round?.phase==='playing'&&peek?.deal===deal&&peek.open===round.open?peek:null;
const peekKey=paused?null:activePeek?.key;
function showPeek(){
 if(!round||round.phase!=='playing'||paused||pairAnimating||round.open.length>=2)return;
 const first=round.deck.find(card=>card.key===round.open[0]);
 const options=round.deck.filter(card=>!round.matched.includes(card.word.id)&&(!first||card.word.id===first.word.id&&card.key!==first.key));
 const card=options[Math.floor(Math.random()*options.length)];
 if(card)setPeek({key:card.key,open:round.open,deal});
}
const matchedKey=round?.matched.join('|')??'';
const undo=useRef<{lives:number;manualPenalties:number}|null>(null);
const pausedRef=useRef(paused);
pausedRef.current=paused;
const {automatic,manual:manualResults,poolBusy,poolError}=useLearningJob(words,{kind:'learning',filters,learning},'memory');
const rawPool=useMemo(()=>(mode==='image-image'?automatic:distinctCaptions(automatic)).filter(w=>hasMaterial(w,mode!=='word-word')),[automatic,mode]);
const rawManualPool=useMemo(()=>(mode==='image-image'?manualResults:distinctCaptions(manualResults)).filter(w=>hasMaterial(w,mode!=='word-word')),[manualResults,mode]);
useEffect(()=>{if(!poolBusy&&rawPool.length&&learning.mode==='exercise')setPairs(p=>Math.max(3,Math.min(p,Math.floor(rawPool.length/rounds))))},[learning.mode,learning.exercise?.task,rawPool.length,rounds,poolBusy]);
const prepared=usePreparedMaterial(rawManualPool,derivedKind,pairs*rounds,rawPool);
const manualPool=derivedKind?rawManualPool:prepared.words;
const pool=useMemo(()=>derivedKind?prepared.words.filter(w=>prepared.manual||rawPool.some(x=>x.id===w.id)):rawPool,[prepared.words,prepared.manual,rawPool,derivedKind]);
const automaticSelection=useMemo(()=>pool.length>=pairs*rounds?balancedPick(pool,pairs*rounds,learning):[],[pool,pairs,rounds,learning]);
const overrideCurrent=selectionOverride?.pool===pool&&selectionOverride.pairs===pairs&&selectionOverride.rounds===rounds;
const selection=overrideCurrent?selectionOverride!.words:automaticSelection;
const manual=Boolean(prepared.manual||overrideCurrent&&selectionOverride!.manual);
const cardCount=round?.deck.length||pairs*2;
const active=round?.phase==='playing'||round?.phase==='preview';
useEffect(()=>{try{localStorage.setItem('zabavograd.preferences',JSON.stringify({...readPrefs(),pairs,theme,preview}))}catch{}},[pairs,theme,preview]);
const roundTime=useRef({deal,phase:round?.phase,elapsed:0});
useEffect(()=>{if(round?.phase==='preview'&&previewLeft===0)setRound(s=>s?{...s,phase:'playing'}:s)},[previewLeft,round?.phase]);
const conceal=useSceneDeadline(round?.phase==='playing'&&round.open.length===2?round.open.join('|'):null,paused,MOTION.flipBackMs,()=>setRound(s=>s?{...s,open:[]}:s));
const runtime=usePlayScene('memory',ms=>{
 expirePeek(ms);
 conceal(ms);
 finishMatch(ms);
 const phase=round?.phase;
 if(roundTime.current.deal!==deal||roundTime.current.phase!==phase)roundTime.current={deal,phase,elapsed:0};
 if(!round||!active||settingsOpen||paused||pairAnimating||round.open.length===2)return;
 roundTime.current.elapsed+=ms;
 if(roundTime.current.elapsed<1000)return;
 roundTime.current.elapsed-=1000;
 if(phase==='preview')setPreviewLeft(n=>Math.max(0,n-1));
 else setRound(current=>current?tick(current):current);
});
const layout=useCallback((width:number,height:number)=>memorySceneLayout(cardCount,width,height),[cardCount]);
const {setElement:layoutRef,geometry:sceneLayout}=usePlayLayout(runtime,layout);
const activeMatch=pairAnimating?round?.matched.at(-1):undefined;
const advancePairFeedback=usePairFeedback(cameraRef,sceneLayout,round?.deck,activeMatch);
const finishMatch=useSceneDeadline(round&&pairAnimating?deal+':'+matchedKey:null,paused||settingsOpen,MOTION.matchMs,()=>{
 setPairAnimating(false);
 if(round?.phase==='won'&&!roundPlan.isLast)nextRound();
},advancePairFeedback);
const expirePeek=useSceneDeadline(activePeek,paused||settingsOpen,2000,()=>setPeek(null));
useEffect(()=>{function key(e:KeyboardEvent){const target=e.target as HTMLElement;if(target.matches('input,textarea,select')||target.isContentEditable||showPicker||settingsOpen||pausedRef.current||e.repeat)return;if(e.key==='F8'&&manualLives(lifeMode)){e.preventDefault();setRound(s=>{if(!s||s.phase!=='playing'||s.lives===null)return s;undo.current={lives:s.lives,manualPenalties:s.manualPenalties||0};return removeLife(s)});}if(e.key==='F9'){e.preventDefault();setRound(s=>{if(!s||undo.current===null||s.lives===null||s.phase==='won'||(s.phase==='lost'&&s.remaining===0))return s;const {lives,manualPenalties}=undo.current;undo.current=null;return {...s,lives,manualPenalties,phase:'playing'}});}}window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[showPicker,settingsOpen,lifeMode]);
const setFilter=(part:Partial<Filters>)=>setFilters(f=>({...f,...part}));
function launchMemory(first:Word[]){setPairAnimating(false);enterGameViewport();sessionStats.current={matched:0,turns:0,elapsed:0,excess:0,manual:0};playSound('deal');setSettingsOpen(false);setDeal(n=>n+1);setRound(newRound(first,preview,timed?seconds:null,withLives?lifeCount:null,mode,{openingLimit:memoryOpeningLimit(first.length,learning.gameDifficulty,preview,learning.materialDifficulty,mode),automaticLives:automaticLives(lifeMode)}));setPreviewLeft(20);setPaused(false);undo.current=null;setMessage('');}
function start(chosenWords:Word[]=selection){const permittedIds=new Set((manual?manualPool:pool).map(w=>w.id));if(chosenWords.length!==pairs*rounds||chosenWords.some(w=>!permittedIds.has(w.id))){setMessage('Недостаточно подходящего материала.');return;}roundPlan.request(chosenWords,first=>{setSelectionOverride({pool,pairs,rounds,words:chosenWords,manual});launchMemory(first)},{text:mode==='word-word',maxRounds:Math.max(1,Math.floor(chosenWords.length/3))});}
function fresh(){
 const source=derivedKind||pool.length>=selection.length?pool:manualPool;
 const unused=source.filter(w=>!selection.some(old=>old.id===w.id));
 const next=balancedPick(unused.length>=selection.length?unused:source,selection.length,learning);
 if(next.length===selection.length)start(next);
 else roundPlan.repeat(launchMemory);
}
function shuffle(){if(derivedKind){prepared.shuffle();return;}if(pool.length<pairs*rounds)return;setSelectionOverride({pool,pairs,rounds,words:balancedPick(pool,pairs*rounds,learning),manual:false});}
function openPicker(){setChosen(selection.map(w=>w.id));setSearch('');setShowPicker(true);}
useGameViewport(!!round&&!settingsOpen);
return {activeMatch,peekKey,showPeek,automatic,poolBusy,poolError,runtime,layoutRef,sceneLayout,backStyle,setBackStyle,wordOnLeft,setWordOnLeft,omit,restore,readPrefs,prefs,formatTime,lifeCount,setLifeCount,lifeMode,setLifeMode,stageRef,cameraRef,requestedMode,setMode,captions,setCaptions,learning,setLearning,settingsOpen,setSettingsOpen,mode,derivedKind,gameRoot,deal,setDeal,soundOn,setSoundOn,roundPlan,rounds,setRounds,sessionStats,playSound,nextRound,words,loadError,filters,setFilters,pairs,setPairs,theme,setTheme,preview,setPreview,timed,setTimed,seconds,setSeconds,withLives,setWithLives,selectionOverride,setSelectionOverride,round,setRound,paused,setPaused,previewLeft,setPreviewLeft,showPicker,setShowPicker,chosen,setChosen,search,setSearch,message,setMessage,pairAnimating,setPairAnimating,matchedKey,undo,pausedRef,rawPool,rawManualPool,prepared,manualPool,pool,automaticSelection,overrideCurrent,selection,manual,active,setFilter,launchMemory,fresh,start,shuffle,openPicker};
}

