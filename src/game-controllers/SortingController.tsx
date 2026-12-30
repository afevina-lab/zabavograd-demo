import {requiresTextMaterial} from '../reading.ts';
import {usePlayLayout,usePlayScene,useSceneRoundClock} from '../phaser/PlayScene.tsx';
import {useSetting} from '../gamePreferences.tsx';
import {useMaterialOmissions} from '../design-system/useMaterialOmissions.ts';
import {materialDisplayAspectRatio} from '../visual/games/geometry.ts';
import {resolveExerciseFace} from '../settings/format-registry.ts';
import {sortingBankLayout} from "../phaser/boardGeometry.ts";
import { shuffled } from "../matching.ts";
import { useRoundPlan } from "../design-system/useRoundPlan.tsx";
import { playGameSound, useGameSoundOutcome, setGameSound } from "../design-system/game-audio.ts";
import { useGameViewport, enterGameViewport } from "../design-system/useGameViewport.ts";
import { recordErrors,automaticLives, manualLives, spendLives, type LifeMode } from "../life-policy.ts";
import { useCardDrag } from "../design-system/useCardDrag.tsx";
import { useLibrary } from "../useLibrary.ts";
import {useMaterialJob} from "../design-system/useMaterialJob.ts";
import { useTheme } from "../design-system/useTheme.ts";
import { MOTION } from "../design-system/motion.ts";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { defaultFilters } from "../model.ts";
import { type Learning } from "../learning.ts";
import { starsForScore, newGroup, sortingPools, makeSorting, type SortItem } from "../sorting.ts";
type Exclusion={learning:Learning;filters:typeof defaultFilters};
const emptyPools:import('../material-types.ts').Word[][]=[];
export function useSortingController(){
const roundPlan=useRoundPlan<SortItem>('sorting');
const {words:allWords,error:loadError}=useLibrary(true);
const [actionError,setError]=useState('');
const error=loadError||actionError;
const [groups,setGroups]=useSetting('groups',[newGroup(0),newGroup(1)]),[exclusions,setExclusions]=useSetting<Exclusion[]>('exclusions',[]);
const {words,omit,restore}=useMaterialOmissions(allWords,groups);
const [theme,setTheme]=useTheme();
const [categoryStep,setCategoryStep]=useState<number|null>(null);
const [requestedPictures,setPictures]=useSetting('pictures',true),[checkingMode,setCheckingMode]=useSetting('checkingMode','instant'),[display,setDisplay]=useSetting('display','row');
const pictures=requestedPictures&&!groups.some(g=>g.learning.mode==='math'||requiresTextMaterial(g.learning));
const [lifeCount,setLifeCount]=useSetting('lifeCount',5);
const [timed,setTimed]=useSetting('timed',false),[seconds,setSeconds]=useSetting('seconds',120),[configuredLives,setWithLives]=useSetting('configuredLives',false),[free,setFree]=useState(false),[lives,setLives]=useState(5);
const [items,setItems]=useState<SortItem[]>([]),[placements,setPlacements]=useState<Record<string,number>>({}),[selected,setSelected]=useState<string|null>(null),[wrong,setWrong]=useState<string[]>([]);
const [running,setRunning]=useState(false),[paused,setPaused]=useState(false),[result,setResult]=useState(''),[sound,setSound]=useSetting('sound',true);
const [lifeMode,setLifeMode]=useSetting<LifeMode>('lifeMode','mistakes');
const instant=checkingMode==='instant';
const [captions,setCaptions]=useSetting('captions',false);
const [previewOverride,setPreviewOverride]=useState<{source:{items:SortItem[];error:string};items:SortItem[];manual?:boolean}|null>(null),[picker,setPicker]=useState(false),[chosen,setChosen]=useState<string[]>([]),[search,setSearch]=useState(''),[editName,setEditName]=useState<number|null>(null);
const [checking,setChecking]=useState(false),[verdict,setVerdict]=useState<Record<string,boolean>>({}),[stars,setStars]=useState(0),[score,setScore]=useState('');
const drag=useCardDrag(paused||!!result||checking);
const checkTimer=useRef<(()=>void)|undefined>(undefined),wrongTimer=useRef<(()=>void)|undefined>(undefined);
function cancelFeedback(){
 checkTimer.current?.();checkTimer.current=undefined;
 wrongTimer.current?.();wrongTimer.current=undefined;
}
useEffect(()=>cancelFeedback,[running]);
const root=useRef<HTMLDivElement>(null),undo=useRef<number|null>(null);
useEffect(()=>setGameSound(sound),[sound]);
const withLives=configuredLives&&(!running||!free);
const clock=useSceneRoundClock(running&&!result&&!paused&&!checking,timed,seconds);
const {remaining}=clock;
function changePaused(value:boolean){clock.setActive(running&&!result&&!checking&&!value);setPaused(value)}
useGameSoundOutcome(result&&(roundPlan.isLast||withLives&&lives===0||timed&&remaining===0)?(stars>0?'win':'lose'):null);
useEffect(()=>{if(running&&!result&&((timed&&remaining===0)||(withLives&&lives===0))){cancelFeedback();setChecking(false);setStars(starsForScore(items.filter(i=>i.accepted.includes(placements[i.word.id])&&!errorIds.current.has(i.word.id)).length,items.length));setResult(timed&&remaining===0?'Время закончилось':'Жизни закончились')}},[remaining,lives,running,result,timed,withLives]);
useEffect(()=>{const handler=(e:KeyboardEvent)=>{if(!running||checking||paused||!withLives||e.repeat||(e.target as HTMLElement).closest('input,textarea,select,[contenteditable=true]'))return;if(e.key==='F8'&&manualLives(lifeMode)&&!result){e.preventDefault();undo.current=lives;setLives(Math.max(0,lives-.5));}if(e.key==='F9'&&undo.current!==null&&result!=='Все карточки на своих местах!'&&!(timed&&remaining===0)){e.preventDefault();setLives(undo.current);undo.current=null;setResult('');}};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)},[running,checking,paused,withLives,lives,result,timed,remaining,lifeMode]);
const seenErrors=useRef(new Set<string>()),errorIds=useRef(new Set<string>());
const {result:materialResult,busy:poolBusy,error:poolError}=useMaterialJob(words,{kind:'sorting',groups,exclusions,pictures},'sorting');
const pools=materialResult?.kind==='sorting'?materialResult.automatic:emptyPools;
const manualPools=materialResult?.kind==='sorting'?materialResult.manual:emptyPools;
const preparation=useMemo(()=>{if(poolBusy||poolError)return {items:[],error:poolError||'Подбираем материал…'};try{return {items:makeSorting(pools,groups.map(g=>g.count)),error:''}}catch(e){return {items:[],error:(e as Error).message}}},[pools,groups,poolBusy,poolError]);
const previewItems=previewOverride?.source===preparation?previewOverride.items:preparation.items;
const selectionError=previewOverride?.source===preparation?'':preparation.error;
const candidates=useMemo(()=>[...new Map(manualPools.flat().map(w=>[w.id,w])).values()],[manualPools]);
function applyManual(){
  try{const picked=makeSorting(manualPools.map(p=>p.filter(w=>chosen.includes(w.id))),groups.map(g=>g.count));setPreviewOverride({source:preparation,items:picked,manual:true});window.dispatchEvent(new CustomEvent('zg:manual-word-selection',{detail:{ids:chosen}}));setPicker(false);setError('');}catch(e){setError((e as Error).message)}
 }
function audio(name:string){playGameSound(name,theme,sound)}
function loadRound(next:SortItem[]){cancelFeedback();seenErrors.current.clear();errorIds.current.clear();clock.reset(seconds);enterGameViewport();setItems(shuffled(next));setStars(0);setScore('');setVerdict({});setChecking(false);setPlacements({});setSelected(null);setWrong([]);setResult('');changePaused(false);setFree(false);setLives(lifeCount);undo.current=null;setRunning(true);audio('deal')}
function fresh(){
 const next=preparation.error?previewItems:makeSorting(pools,groups.map(g=>g.count));
 roundPlan.request(next,loadRound,{text:!pictures,key:item=>String(item.accepted[0])});
}
function start(){if(preparation.error&&previewOverride?.source!==preparation)return;roundPlan.request(previewItems,loadRound,{text:!pictures,maxRounds:Math.max(1,Math.min(...groups.map(g=>g.count))),key:item=>String(item.accepted[0])});}
useEffect(()=>{if(!result||timed&&remaining===0||withLives&&lives===0)return;const next=roundPlan.advance(stars);if(next)loadRound(next);},[result]);
const runtime=usePlayScene('sorting',clock.advance);
runtime.skipCardLayoutMotion=drag.suppressClick;
useLayoutEffect(()=>{runtime.refreshCardLayout?.()});
const {setElement:layoutRef,geometry:fieldSize}=usePlayLayout(runtime,measureSortingField);
function place(id:string,g:number){if(paused||result||checking)return;const item=items.find(i=>i.word.id===id);if(!item)return;if(instant&&!item.accepted.includes(g)){errorIds.current.add(id);const fresh=recordErrors(seenErrors.current,[id+':'+g]);if(fresh&&withLives&&automaticLives(lifeMode)){undo.current=lives;setLives(spendLives(lives));}setWrong([id]);setSelected(null);audio('wrong');wrongTimer.current?.();wrongTimer.current=runtime.schedule?.(MOTION.sortRetryMs,()=>{wrongTimer.current=undefined;setWrong([])});return;}const next={...placements,[id]:g};setWrong(old=>old.filter(v=>v!==id));setPlacements(next);setSelected(null);audio(instant?'match':'click');if(instant&&items.every(i=>next[i.word.id]!==undefined)){setStars(starsForScore(items.length-errorIds.current.size,items.length));setResult('Все карточки на своих местах!');}}
function check(){
 const schedule=runtime.schedule;
 if(!schedule||checking||paused||result||items.some(i=>placements[i.word.id]===undefined))return;
  setChecking(true);setVerdict({});setSelected(null);
  const bad=items.filter(i=>!i.accepted.includes(placements[i.word.id]));bad.forEach(i=>errorIds.current.add(i.word.id));const fresh=recordErrors(seenErrors.current,bad.map(i=>i.word.id+':'+placements[i.word.id]));if(withLives&&automaticLives(lifeMode)&&fresh){undo.current=lives;setLives(spendLives(lives,fresh));}
  const ordered=groups.flatMap((_,g)=>items.filter(item=>placements[item.word.id]===g));
  let index=0;
  const reveal=()=>{
   checkTimer.current=undefined;
   if(index<ordered.length){const item=ordered[index++],ok=!bad.includes(item);setVerdict(v=>({...v,[item.word.id]:ok}));audio(ok?'match':'wrong');checkTimer.current=schedule(MOTION.sortVerdictMs,reveal);return;}

   if(checkingMode==='finish'||!bad.length){setChecking(false);setStars(starsForScore(items.length-errorIds.current.size,items.length));setScore('Верно: '+(items.length-bad.length)+' из '+items.length);setResult(bad.length?'Игра завершена':'Все карточки на своих местах!');}
   else{setWrong(bad.map(i=>i.word.id));checkTimer.current=schedule(MOTION.sortRetryMs,()=>{checkTimer.current=undefined;setPlacements(p=>Object.fromEntries(Object.entries(p).filter(([id])=>!bad.some(i=>i.word.id===id))));setWrong([]);setVerdict({});setChecking(false);});}
  };reveal();
 }
const additions=useMemo(()=>{
 if(!running||roundPlan.count!==1)return [];
 const seen=new Set(items.map(item=>item.word.id));
 const out:SortItem[]=[];
 for(let i=0;i<Math.max(...pools.map(p=>p.length));i++){
  for(const pool of pools){
   const word=pool[i];
   if(!word||seen.has(word.id))continue;
   seen.add(word.id);
   out.push({word,accepted:pools.flatMap((p,j)=>p.some(w=>w.id===word.id)?[j]:[])});
   if(out.length>=30)return out;
  }
 }
 return out;
},[running,items,pools,roundPlan.count]);
const quantity=roundPlan.count===1?{value:items.length,min:Math.max(groups.length,Object.keys(placements).length+1),max:Math.min(Math.max(30,items.length),items.length+additions.length),change:(n:number)=>{
 let free=n-Object.keys(placements).length;
 const next=[...items.filter(item=>placements[item.word.id]!==undefined||free-->0),...additions.slice(0,Math.max(0,n-items.length))];
 setItems(next);setSelected(null);roundPlan.updateCurrent(next);
}}:undefined;
const remainingItems=items.filter(i=>placements[i.word.id]===undefined);
const {width,height}=fieldSize??{width:1200,height:650};
const requestedCount=display==='all'||display==='row'?remainingItems.length:Math.min(remainingItems.length,Number(display)||0);
const materialAspect=items.reduce((ratio,item)=>Math.max(ratio,materialDisplayAspectRatio(resolveExerciseFace(item.word)?.display)),1);
const bankLayout=sortingBankLayout(requestedCount,width,height,display==='row',materialAspect);
const visible=remainingItems.slice(0,bankLayout.visibleCount);
useGameViewport(running);
return {poolBusy,poolError,runtime,quantity,fresh,omit,restore,roundPlan,words,loadError,actionError,setError,error,groups,setGroups,exclusions,setExclusions,theme,setTheme,categoryStep,setCategoryStep,pictures,setPictures,checkingMode,setCheckingMode,display,setDisplay,lifeCount,setLifeCount,timed,setTimed,seconds,setSeconds,configuredLives,free,setFree,withLives,setWithLives,remaining,lives,setLives,items,setItems,placements,setPlacements,selected,setSelected,wrong,setWrong,running,setRunning,paused,setPaused:changePaused,result,setResult,sound,setSound,lifeMode,setLifeMode,instant,captions,setCaptions,previewOverride,setPreviewOverride,picker,setPicker,chosen,setChosen,search,setSearch,editName,setEditName,checking,setChecking,verdict,setVerdict,stars,setStars,score,setScore,drag,root,undo,clock,pools,preparation,selectionError,previewItems,candidates,applyManual,audio,loadRound,start,place:(id:string,target:number)=>runtime.dispatch?.(()=>place(id,target)),check,remainingItems,layoutRef,visible,bankLayout,materialAspect};
}
const measureSortingField=(width:number,height:number)=>({width,height});

