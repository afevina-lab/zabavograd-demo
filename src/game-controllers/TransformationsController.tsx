import { usePausableDeadline } from "../design-system/usePausableDeadline.ts";
import { playGameSound, useGameSoundOutcome, resetSoundCombo } from "../design-system/game-audio.ts";
import { useGameViewport, enterGameViewport } from "../design-system/useGameViewport.ts";
import { useGameLimits } from "../design-system/GameLimits.tsx";
import { availableMaterial, canSelectAutomatically } from "../material-policy.ts";
import { initialLearning, learningPool, balancedPick } from "../learning.ts";
import { defaultFilters } from "../model.ts";
import { useLibrary } from "../useLibrary.ts";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "../design-system/useTheme.ts";
import { MOTION } from "../design-system/motion.ts";
import type { Word } from "../model.ts";
import { transformationEligibility, type TransformationMode, type TransformationPhase } from "../transformations.ts";

export function useTransformationsController(){
const[theme,setTheme]=useTheme(),[mode,setMode]=useState<TransformationMode>('reading'),[phase,setPhase]=useState<TransformationPhase>('question');
const {words:library,error}=useLibrary();
const words=useMemo(()=>availableMaterial(library,false,false),[library]);
const [paused,setPaused]=useState(false),[completed,setCompleted]=useState(false);
const errors=useRef(new Set<number>());
const[index,setIndex]=useState(0),[started,setStarted]=useState(false);
const limits=useGameLimits(started,paused);
const [learning,setLearning]=useState(initialLearning),[filters,setFilters]=useState(defaultFilters),[count,setCount]=useState(10);
const [manual,setManual]=useState<{source:Word[];ids:string[]}|null>(null),[random,setRandom]=useState(true),[session,setSession]=useState<Word[]>([]);
const candidates=useMemo(()=>learningPool(words,filters,learning,false).filter(w=>learning.mode==='math'||learning.mode==='exercise'||transformationEligibility(w,mode,learning.mode)==='eligible'),[words,filters,learning,mode]);
useEffect(()=>{if(learning.mode==='exercise'){setCount(learning.exercise?.task==='speech-count'?5:Math.min(10,candidates.length));setManual(null)}},[learning.mode,learning.exercise?.task,learning.exercise?.sourceId]);
const [shuffleKey,setShuffleKey]=useState(0);
const pool=useMemo(()=>learning.exercise?.task==='speech-count'?candidates.slice(0,count):manual?.source===candidates?candidates.filter(w=>manual.ids.includes(w.id)):balancedPick(candidates.filter(canSelectAutomatically),Math.min(count,candidates.filter(canSelectAutomatically).length),learning),[manual,candidates,count,shuffleKey]);
const activeWords=started?session:pool;
const word=activeWords[index];
useGameSoundOutcome(limits.lost?'lose':completed?'win':null);
function reset(){setPhase('question');setStarted(false);setCompleted(false);setPaused(false)}
function loadRound(next:Word[]){errors.current.clear();enterGameViewport();resetSoundCombo();limits.reset();setPaused(false);setSession(next);setIndex(0);setPhase('question');setCompleted(false);setStarted(true)}
function start(){const next=[...pool];if(learning.exercise?.task==='speech-count')next.sort((a,b)=>(a.exercise?.prompt.kind==='quantity'?a.exercise.prompt.count:0)-(b.exercise?.prompt.kind==='quantity'?b.exercise.prompt.count:0));if(random&&learning.exercise?.task!=='speech-count')for(let i=next.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[next[i],next[j]]=[next[j],next[i]]}loadRound(next);}
function reveal(){if(phase!=='question'||paused||limits.lost)return;playGameSound('match');setPhase('transforming')}
usePausableDeadline(started&&!completed&&!limits.lost&&phase!=='question'?index+':'+phase:null,paused,phase==='answer'?MOTION.transformationAnswerMs:MOTION.matchMs,()=>{if(phase==='transforming')setPhase('answer');else if(index+1>=activeWords.length){setCompleted(true);setPaused(true)}else{setIndex(i=>i+1);setPhase('question')}});
useGameViewport(started);
return {theme,setTheme,mode,setMode,phase,setPhase,library,error,words,paused,setPaused,completed,setCompleted,errors,index,setIndex,started,setStarted,limits,learning,setLearning,filters,setFilters,count,setCount,manual,setManual,random,setRandom,session,setSession,candidates,shuffleKey,setShuffleKey,pool,activeWords,word,reset,loadRound,start,reveal};
}
