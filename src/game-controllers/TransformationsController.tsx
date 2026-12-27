import {usePlayScene,useSceneDeadline} from '../phaser/PlayScene.tsx';
import {speechReadingReason,type ReadingUnitMode} from '../reading.ts';
import {useSetting} from '../gamePreferences.tsx';
import {useMaterialOmissions} from '../design-system/useMaterialOmissions.ts';
import {matchesMaterial} from '../learning.ts';
import {combineMaterial,formMaterial} from '../material-eligibility.ts';
import {transformationAnswer} from '../transformations.ts';
import { playGameSound, useGameSoundOutcome, resetSoundCombo } from "../design-system/game-audio.ts";
import { useGameViewport, enterGameViewport } from "../design-system/useGameViewport.ts";
import { useGameLimits } from "../design-system/GameLimits.tsx";
import { availableMaterial, canSelectAutomatically } from "../material-policy.ts";
import { initialLearning, learningPool, balancedPick } from "../learning.ts";
import { defaultFilters } from "../model.ts";
import { useLibrary } from "../useLibrary.ts";
import {useLearningJob} from "../design-system/useMaterialJob.ts";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "../design-system/useTheme.ts";
import { MOTION } from "../design-system/motion.ts";
import type { Word } from "../model.ts";
import { compatibleTransformationMode, type TransformationMode, type TransformationPhase } from "../transformations.ts";

export function useTransformationsController(){
const[theme,setTheme]=useTheme(),[requestedMode,setMode]=useSetting<TransformationMode>('mode','reading'),[phase,setPhase]=useState<TransformationPhase>('question');
const {words:library,error}=useLibrary(true);
const allWords=useMemo(()=>availableMaterial(library,false,false),[library]);
const [paused,setPaused]=useState(false),[completed,setCompleted]=useState(false);
const errors=useRef(new Set<number>());
const[index,setIndex]=useState(0),[started,setStarted]=useState(false);
const limits=useGameLimits(started&&!completed,paused,'scene');
const [learning,setLearning]=useSetting('learning',initialLearning),[filters,setFilters]=useSetting('filters',defaultFilters),[count,setCount]=useSetting('count',10);
const [readingUnit,setReadingUnit]=useSetting<ReadingUnitMode>('readingUnit','basic');
const speechUnit=learning.mode==='reading'&&(readingUnit==='phrase'||readingUnit==='sentence')?readingUnit:undefined;
const readingUnitReason=learning.mode==='reading'?speechReadingReason(learning):undefined;
const speechBlocked=!!speechUnit&&!!readingUnitReason;
const mode=compatibleTransformationMode(requestedMode,learning);
const {words,omit,restore}=useMaterialOmissions(allWords,learning);
const [manual,setManual]=useState<{source:Word[];ids:string[]}|null>(null),[random,setRandom]=useSetting('random',true),[session,setSession]=useState<Word[]>([]);
const [shuffleKey,setShuffleKey]=useState(0);
const {manual:candidates,automatic:automaticCandidates,poolBusy,poolError}=useLearningJob(library,{
 kind:'learning',filters,learning,transformation:mode,speechReading:speechUnit?{kind:speechUnit,seed:shuffleKey}:undefined
},'transformations',!speechBlocked);
useEffect(()=>{if(!poolBusy&&candidates.length&&learning.mode==='exercise'){setCount(learning.exercise?.task==='speech-count'?5:Math.min(10,candidates.length));setManual(null)}},[learning.mode,learning.exercise?.task,learning.exercise?.sourceId,poolBusy]);
const pool=useMemo(()=>{
 if(manual?.source===candidates)return candidates.filter(w=>manual.ids.includes(w.id));
 if(learning.exercise?.task==='speech-count'){
  const sources=[...new Map(automaticCandidates.map(w=>[w.exercise!.sourceId,w])).values()];
  const chosen=balancedPick(sources,Math.min(1,sources.length),learning)[0]?.exercise?.sourceId;
  return automaticCandidates.filter(w=>w.exercise?.sourceId===chosen).slice(0,count);
 }
 return balancedPick(automaticCandidates,Math.min(count,automaticCandidates.length),speechUnit?{...learning,contentKinds:['words']}:learning);
},[manual,candidates,automaticCandidates,count,shuffleKey,learning,speechUnit]);
useEffect(()=>{if(pool.length&&count>pool.length)setCount(pool.length)},[pool.length,count]);
const activeWords=started?session:pool;
const word=activeWords[index];
useGameSoundOutcome(limits.lost?'lose':completed?'win':null);
function reset(){setPhase('question');setStarted(false);setCompleted(false);setPaused(false)}
function loadRound(next:Word[]){errors.current.clear();enterGameViewport();resetSoundCombo();limits.reset();setPaused(false);setSession(next);setIndex(0);setPhase('question');setCompleted(false);setStarted(true)}
function start(){const next=[...pool];if(learning.exercise?.task==='speech-count')next.sort((a,b)=>(a.exercise?.prompt.kind==='quantity'?a.exercise.prompt.count:0)-(b.exercise?.prompt.kind==='quantity'?b.exercise.prompt.count:0));if(random&&learning.exercise?.task!=='speech-count')for(let i=next.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[next[i],next[j]]=[next[j],next[i]]}loadRound(next);}
function reveal(){if(phase!=='question'||paused||limits.lost)return;playGameSound('match');setPhase('transforming')}
const advance=useSceneDeadline(started&&!completed&&!limits.lost&&phase!=='question'?index+':'+phase:null,paused,phase==='answer'?MOTION.transformationAnswerMs:MOTION.matchMs,()=>{if(phase==='transforming')setPhase('answer');else if(index+1>=activeWords.length){setCompleted(true);setPaused(true)}else{setIndex(i=>i+1);setPhase('question')}});
const runtime=usePlayScene('transformations',ms=>{
 limits.advance(ms);
 advance(ms);
});
useGameViewport(started);
return {poolBusy,poolError:speechBlocked?readingUnitReason:poolError,readingUnitReason,readingUnit,setReadingUnit,speechUnit,runtime,automaticCandidates,omit,restore,theme,setTheme,mode,setMode,phase,setPhase,library,error,words,paused,setPaused,completed,setCompleted,errors,index,setIndex,started,setStarted,limits,learning,setLearning,filters,setFilters,count,setCount,manual,setManual,random,setRandom,session,setSession,candidates,shuffleKey,setShuffleKey,pool,activeWords,word,reset,loadRound,start,reveal:()=>runtime.dispatch?.(reveal)};
}

