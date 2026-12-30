import {singleTarget} from '../learning.ts';
import {usePlayLayout,usePlayScene} from '../phaser/PlayScene.tsx';
import {conveyorTrackLayout} from '../phaser/boardGeometry.ts';
import {useSetting} from '../gamePreferences.tsx';
import {useMaterialOmissions} from '../design-system/useMaterialOmissions.ts';
import {eligibleMaterial,manualMaterial} from '../material-eligibility.ts';
import {validDistractor} from '../task-material-policy.ts';
import { playGameSound, useGameSoundOutcome, setGameSound, resetSoundCombo } from "../design-system/game-audio.ts";
import { useGameViewport, enterGameViewport } from "../design-system/useGameViewport.ts";
import { useGameLimits } from "../design-system/GameLimits.tsx";
import { MOTION } from "../design-system/motion.ts";
import { compatibleSinglePresentation, contentKinds, generateCombinations, materialCandidates, speechReadingReason, type ReadingUnitMode } from "../reading.ts";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLibrary } from "../useLibrary.ts";
import {useLearningJob} from "../design-system/useMaterialJob.ts";
import { useTheme } from "../design-system/useTheme.ts";
import { defaultFilters } from "../model.ts";
import {effectiveMathSettings} from '../math-material.ts';
import { groups, initialLearning, learningPool, balancedPick } from "../learning.ts";
import { arithmeticDeck, compositionDeck, corruptWord, conveyorConditions, materialConveyorDeck, conveyorErrorCount, validConveyorNegative, startConveyor, stepConveyor, answerConveyor, conveyorTarget, type ConveyorCard, type ConveyorState, type ConveyorLevel } from "../conveyor.ts";

export function useConveyorController(){
const {words:allWords,error}=useLibrary(true),[theme,setTheme]=useTheme();
const [learning,setLearning]=useSetting('learning',initialLearning),[filters,setFilters]=useSetting('filters',defaultFilters);
const {words,omit,restore}=useMaterialOmissions(allWords,learning);
const [task,setTask]=useSetting('task','naming');
const [mathKind,setMathKind]=useSetting<'examples'|'composition'>('mathKind','examples'),[add,setAdd]=useSetting('add',true),[subtract,setSubtract]=useSetting('subtract',true),[multiply,setMultiply]=useSetting('multiply',false),[divide,setDivide]=useSetting('divide',false),[includeZero,setIncludeZero]=useSetting('includeZero',true);
const [sound,setSound]=useSetting('sound',true),[captions,setCaptions]=useSetting('captions',false);
const [slow,setSlow]=useState(false),[stopCenter,setStopCenter]=useState(true);
const [requestedMaterial,setMaterial]=useSetting('material','pictures'),[requestedCondition,setCondition]=useSetting('condition','none'),[level,setLevel]=useSetting<ConveyorLevel>('level','easy');
const [readingUnit,setReadingUnit]=useSetting<ReadingUnitMode>('readingUnit','basic');
const speechUnit=learning.mode==='reading'&&(readingUnit==='phrase'||readingUnit==='sentence')?readingUnit:undefined;
const readingUnitReason=learning.mode==='reading'?speechReadingReason(learning):undefined;
const speechBlocked=!!speechUnit&&!!readingUnitReason;
const condition=speechUnit?'none':requestedCondition;
const material=learning.mode==='math'?'math':speechUnit||condition==='correct'?'words':compatibleSinglePresentation(requestedMaterial==='math'?'pictures':requestedMaterial,learning,'words');
const [count,setCount]=useSetting('count',12),[max,setMax]=useSetting('max',10);
const [deck,setDeck]=useState<ConveyorCard[]>([]),[state,setState]=useState<ConveyorState|null>(null),[paused,setPaused]=useState(false),[message,setMessage]=useState('');
const pausedRef=useRef(false);
const changePaused=(next:boolean|((current:boolean)=>boolean))=>{const value=typeof next==='function'?next(pausedRef.current):next;pausedRef.current=value;runtime.paused=value;runtime.setPaused?.(value);setPaused(value);};
const limits=useGameLimits(!!state&&!state.finished,paused,'scene');
const [shuffleKey,setShuffleKey]=useState(0),[manualIds,setManualIds]=useState<string[]|null>(null);
const latest=useRef(state);
latest.current=state;
const syllableMode=['automation','differentiation','reading'].includes(learning.mode)&&contentKinds(learning).some(k=>k!=='words');
const {automatic,manual:manualResults,universe:lexicalUniverse,poolBusy,poolError}=useLearningJob(words,{
 kind:'learning',filters,learning,includeUniverse:condition==='material'&&material!=='math',
 speechReading:speechUnit?{kind:speechUnit,seed:shuffleKey}:undefined
},'conveyor',!speechBlocked);
const universe=useMemo(()=>{
  // The entire condition universe is classified: excluded sounds can be
  // intentionally shown as NO answers only in the condition-checking mode.
  const lexical=lexicalUniverse;
  const combinations=learning.mode==='reading'?materialCandidates([],learning):syllableMode?generateCombinations({...learning,mode:'differentiation',sounds:Object.values(groups).flat(),targetSlots:undefined}):[];
  return [...lexical,...combinations].filter(w=>w.weight>0&&(learning.mode==='exercise'||material!=='pictures'||w.variants?.length));
 },[lexicalUniverse,learning,syllableMode,material]);
const manualSuitable=useMemo(()=>manualResults.filter(w=>(learning.mode==='exercise'||material!=='pictures'||w.variants?.length)&&(condition!=='material'||learning.mode!=='differentiation'||singleTarget(w,learning.sounds))),[manualResults,learning,material,condition]);
const suitable=useMemo(()=>automatic.filter(w=>(learning.mode==='exercise'||material!=='pictures'||w.variants?.length)&&(condition!=='material'||learning.mode!=='differentiation'||singleTarget(w,learning.sounds))),[automatic,learning,material,condition]);
const suitableIds=useMemo(()=>new Set(suitable.map(w=>w.id)),[suitable]);
const classifiedUniverse=useMemo(()=>condition==='material'&&['automation','differentiation','search'].includes(learning.mode)?universe.filter(w=>learning.searchTarget==='letter'||Boolean(w.phonemes)):condition==='material'&&learning.mode==='structure'?universe.filter(w=>w.type!==null):condition==='material'&&learning.mode==='lexical'?universe.filter(w=>w.categories?.length):universe,[condition,learning,universe]);
const positives=useMemo(()=>learning.mode==='exercise'?suitable:condition==='material'?suitable.filter(w=>classifiedUniverse.some(c=>c.id===w.id)):condition==='correct'?suitable.filter(w=>/^[а-яё]{2,}$/i.test(w.label)):suitable,[condition,classifiedUniverse,suitableIds,suitable]);
const manualNegatives=useMemo(()=>condition==='material'?classifiedUniverse.filter(w=>!manualSuitable.some(v=>v.id===w.id)&&validConveyorNegative(w,learning)&&validDistractor(w,learning)).map(manualMaterial):[],[condition,classifiedUniverse,manualSuitable,learning]);
const negatives=useMemo(()=>manualNegatives.map(w=>eligibleMaterial(w,learning)).filter((w):w is typeof words[number]=>!!w),[manualNegatives,learning]);
const legal=learning.mode==='structure'&&condition==='material'?false:learning.mode==='exercise'?true:material==='math'?condition==='none'||condition==='math':condition==='none'||condition==='material'||material==='words'&&condition==='correct';
function prepare(count:number){try{if(!legal)throw Error('Выберите совместимое задание.');const selectedPositive=manualIds?manualSuitable.filter(w=>manualIds.includes(w.id)):positives;const selectedNegative=manualIds?manualNegatives.filter(w=>manualIds.includes(w.id)):negatives;
   const selectionLearning={...learning,...(speechUnit?{contentKinds:['words' as const]}:{}),...(manualIds?{selectionMode:'approved' as const}:{})};
   let next:ConveyorCard[]=[];
   if(learning.mode==='exercise'){
    const yes=selectedPositive.filter(w=>w.exercise?.expected===true),no=selectedPositive.filter(w=>w.exercise?.expected===false);
    if(!yes.length||!no.length)throw Error('Недостаточно материала для правильных и неправильных ответов. Измените условие или сложность.');
    const flags=conveyorConditions(count,true),badCount=flags.filter(v=>!v).length;
    // Keep at most 40% incorrect answers; only repeat after distinct cards are exhausted.
    const choose=(pool:typeof selectedPositive,n:number)=>{
     const out:typeof selectedPositive=[];
     while(out.length<n)out.push(...balancedPick(pool,Math.min(pool.length,n-out.length),selectionLearning));
     return out;
    };
    const good=choose(yes,count-badCount),bad=choose(no,badCount);let gi=0,bi=0;
    next=flags.map((expected,i)=>{const w=expected?good[gi++]:bad[bi++];return {id:w.id+':'+i,text:w.label,word:w,expected};});
   }
   else if(material==='math'){const m=effectiveMathSettings(learning.math,learning.materialDifficulty??6);if(m.kind==='examples'&&!m.add&&!m.subtract&&!m.multiply&&!m.divide)throw Error('Выберите хотя бы одно арифметическое действие.');next=m.kind==='composition'?compositionDeck(count,m.target,m.includeZero):arithmeticDeck(count,m.target,condition==='math',Math.random,m,learning);}
   else if(condition==='material'){
    next=materialConveyorDeck(selectedPositive,selectedNegative,count,selectionLearning);
   }else{
    if(selectedPositive.length<count)throw Error('Недостаточно подходящих карточек. Уменьшите количество или измените условие.');
    const items=balancedPick(selectedPositive,count,selectionLearning);
    const flags=conveyorConditions(count,condition==='correct');
    const known=new Set(words.map(w=>w.label.toLocaleLowerCase('ru')));
    next=items.map((word,i)=>{
     const bad=condition==='correct'&&!flags[i]?corruptWord(word.label,conveyorErrorCount(word.label),'mixed',known):null;
     return {id:'word-'+i,text:bad||word.label,word,original:word.label,expected:!bad};
    });
   }
   return {deck:next,error:''};
  }catch(e){return {deck:[],error:e instanceof Error?e.message:'Не удалось подобрать карточки.'}}
 }
const speechError=speechBlocked?readingUnitReason:poolError;
const preparation=useMemo(()=>{
 if(speechUnit&&(poolBusy||speechError))return {deck:[],error:speechError||'Подбираем материал…'};
 const cardCount=speechUnit&&positives.length?Math.min(count,positives.length):count;
 return prepare(cardCount);
},[legal,material,condition,count,max,learning,positives,negatives,manualSuitable,manualNegatives,words,shuffleKey,manualIds,mathKind,add,subtract,multiply,divide,includeZero,speechUnit,poolBusy,speechError]);
useEffect(()=>{if(speechUnit&&positives.length&&count>positives.length)setCount(positives.length)},[speechUnit,positives.length,count]);
useEffect(()=>setGameSound(sound),[sound]);
useGameSoundOutcome(limits.lost?'lose':state?.finished?(limits.stars(state.correct,deck.length)>0?'win':'lose'):null);
const countedMisses=useRef(0);
useEffect(()=>{const count=state?.missed||0;if(count>countedMisses.current&&(learning.mode==='exercise'||condition!=='none'))limits.mistake(count-countedMisses.current,'missed:'+count);countedMisses.current=count},[state?.missed]);
function loadRound(next:ConveyorCard[]){countedMisses.current=0;resetSoundCombo();enterGameViewport();limits.reset();setSlow(false);setDeck(next);const initial=startConveyor(next);latest.current=initial;setState(initial);changePaused(false);setMessage('');}
const quantity=state?{value:deck.length,min:Math.max(1,state.next),max:Math.max(30,deck.length),change:(n:number)=>{
 if(n<=deck.length){setDeck(deck.slice(0,n));setCount(n);return}
 const options=prepare(n).deck;
 const seen=new Set(deck.map(c=>c.text));
 const extras=options.filter(c=>!seen.has(c.text)).slice(0,n-deck.length);
 const next=[...deck,...extras.map((c,i)=>({...c,id:'extra-'+(deck.length+i)}))];
 setDeck(next);setCount(next.length);
}}:undefined;
function start(){if(preparation.error)return;loadRound(preparation.deck);}
const runtime=usePlayScene('conveyor',ms=>{
 if(!trackLayout||!state||state.finished||pausedRef.current||limits.lost)return;
 limits.advance(ms);
 setState(s=>!pausedRef.current&&s?stepConveyor(s,deck,level,ms/(slow?2000:1000),learning.mode==='exercise'||condition!=='none',stopCenter):s);
});
const {setElement:trackRef,geometry:trackLayout}=usePlayLayout(runtime,conveyorTrackLayout);
useEffect(()=>{const handler=()=>{if(document.hidden)changePaused(true)};document.addEventListener('visibilitychange',handler);return()=>document.removeEventListener('visibilitychange',handler)},[]);
function answer(yes:boolean){const current=latest.current;if(!trackLayout||!current||paused||current.finished||limits.lost)return;const active=conveyorTarget(current);if(!active)return;const conditional=learning.mode==='exercise'||condition!=='none';const correct=conditional?yes===active.card.expected:yes;if(!correct)limits.mistake(1,'answer:'+active.card.id);const next=answerConveyor(current,yes,conditional,MOTION.conveyorFeedbackMs/1000);latest.current=next;setState(next);playGameSound(correct?'match':'wrong',theme,sound);}
useEffect(()=>{const handler=(e:KeyboardEvent)=>{if((e.target as HTMLElement).closest('input,select,textarea,button')||e.repeat)return;if(e.key==='ArrowRight'){e.preventDefault();answer(true)}if(e.key==='ArrowLeft'){e.preventDefault();answer(false)}};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)});
const active=state&&trackLayout?conveyorTarget(state):undefined;
useGameViewport(!!state);
return {poolBusy,poolError:speechError,speechUnit,readingUnit,readingUnitReason,setReadingUnit,automatic,manualResults,runtime,trackRef,trackLayout,quantity,omit,restore,words,error,theme,setTheme,learning,setLearning,filters,setFilters,task,setTask,mathKind,setMathKind,add,setAdd,subtract,setSubtract,multiply,setMultiply,divide,setDivide,includeZero,setIncludeZero,sound,setSound,captions,setCaptions,material,setMaterial,condition,setCondition,level,setLevel,slow,setSlow,stopCenter,setStopCenter,count,setCount,max,setMax,deck,setDeck,state,setState,paused,setPaused:changePaused,message,setMessage,limits,shuffleKey,setShuffleKey,manualIds,setManualIds,latest,syllableMode,universe,suitable,suitableIds,classifiedUniverse,positives,negatives,manualSuitable,manualNegatives,legal,preparation,loadRound,start,answer:(yes:boolean)=>runtime.dispatch?.(()=>answer(yes)),active};
}

