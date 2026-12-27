import {matchingDerivedFormat,derivedGroupFormats} from '../derived-formats.ts';
import {compatibleReadingDisplay,includesReading,includesSyllables} from '../reading.ts';
import {usePlayScene} from '../phaser/PlayScene.tsx';
import {useSetting} from '../gamePreferences.tsx';
import {useMaterialOmissions} from '../design-system/useMaterialOmissions.ts';
import {eligibleMaterial,manualMaterial} from '../material-eligibility.ts';
import { useRoundPlan } from "../design-system/useRoundPlan.tsx";
import { playGameSound, useGameSoundOutcome, resetSoundCombo } from "../design-system/game-audio.ts";
import { useGameViewport, enterGameViewport } from "../design-system/useGameViewport.ts";
import { useGameLimits } from "../design-system/GameLimits.tsx";
import { usePreparedMaterial } from "../design-system/usePreparedMaterial.tsx";
import {attachMaterialProfile} from '../material-difficulty-profile.ts';
import { initialLearning, learningPool, balancedPick } from "../learning.ts";
import { defaultFilters } from "../model.ts";
import { useCardDrag } from "../design-system/useCardDrag.tsx";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLibrary, useFamilies } from "../useLibrary.ts";
import {useLearningJob} from "../design-system/useMaterialJob.ts";
import { familyGroups, visualGroups, preparedVisualGroups, validateGroups, checkMatching, shuffled, type MatchGroup, type MatchElement } from "../matching.ts";
import { useTheme } from "../design-system/useTheme.ts";

export function useMatchingController(){
const roundPlan=useRoundPlan<MatchGroup>('matching');
const {words:allWords,error}=useLibrary(true);
const [learning,setLearning]=useSetting('learning',{...initialLearning,mode:'lexical' as typeof initialLearning.mode}),[filters,setFilters]=useSetting('filters',defaultFilters);
const {words,omit,restore}=useMaterialOmissions(allWords,learning);
const {families,error:familyError}=useFamilies(learning.mode==='lexical'&&!!learning.categoryPaths?.length);
const [theme,setTheme]=useTheme(),[requestedMode,setMode]=useSetting('mode','family'),[requestedSize,setSize]=useSetting('size',2),[count,setCount]=useSetting('count',4);
const [manual,setManual]=useState<string[][]>([Array(2).fill('')]),[session,setSession]=useState<MatchGroup[]>([]),[bank,setBank]=useState<MatchElement[]>([]);
const [placements,setPlacements]=useState<Record<string,string[]>>({}),[selected,setSelected]=useState<string|null>(null),[message,setMessage]=useState(''),[paused,setPaused]=useState(false);
const [checkMode,setCheckMode]=useSetting('checkMode','instant'),[verdict,setVerdict]=useState<Record<string,boolean>>({}),[finished,setFinished]=useState(false),[captions,setCaptions]=useSetting('captions',false);
const errorIds=useRef(new Set<string>());
const limits=useGameLimits(session.length>0&&!finished,paused,'scene');
const drag=useCardDrag(paused||finished||!!limits.lost);
const [requestedDisplayMode,setDisplayMode]=useSetting('displayMode','image-image');
const groupDialog=useRef<HTMLDialogElement>(null);
const {automatic,manual:manualAvailable,poolBusy,poolError}=useLearningJob(words,{kind:'learning',filters,learning},'matching');
const mode=includesReading(learning)||includesSyllables(learning)?'reading':requestedMode;
const available=mode==='manual'?manualAvailable:automatic;
const kind=(learning.mode==='math'||learning.mode==='exercise')?null:matchingDerivedFormat(mode);
const size=kind==='noise'||mode==='reading'||learning.mode==='math'||learning.mode==='exercise'?2:kind?Math.min(3,Math.max(2,requestedSize)):requestedSize;
const displayMode=kind?'image-image':compatibleReadingDisplay(requestedDisplayMode,learning);
const captionMode=!kind&&(displayMode==='word-image'||displayMode==='image-word');
const visualWords=useMemo(()=>available.filter(w=>w.variants?.length),[available]);
const manualVisualWords=useMemo(()=>manualAvailable.filter(w=>w.variants?.length),[manualAvailable]);
const prepared=usePreparedMaterial(manualVisualWords,kind,count*roundPlan.rounds,visualWords,kind?derivedGroupFormats(kind,size)[1]:undefined);
const busy=prepared.busy;
const [shuffleKey,setShuffleKey]=useState(0),[chosenGroups,setChosenGroups]=useState<{source:MatchGroup[];ids:string[]}|null>(null);
const familyCandidates=useMemo(()=>families.length&&learning.mode==='lexical'&&learning.categoryPaths?.length?familyGroups(words.map(w=>eligibleMaterial(w,learning)).filter((w):w is typeof words[number]=>!!w),families,'Животный мир',size).filter(g=>g.elements.slice(0,-1).some(e=>available.some(w=>w.id===e.word.id))):[],[words,families,learning,available,size]);
const familyAvailable=familyCandidates.length>0;
useEffect(()=>{if(!poolBusy&&learning.mode==='exercise'){setMode('reading');setDisplayMode('word-word');setSize(2);setCount(Math.max(1,Math.min(learning.exercise?.task==='riddles'?(window.innerWidth<650?2:4):20,available.length)))}},[learning.mode,learning.exercise?.task,available.length,poolBusy]);
const candidates=useMemo<MatchGroup[]>(()=>learning.mode==='math'||learning.mode==='exercise'?available.map(w=>({id:w.id,elements:[{id:w.id+':0',word:w,appearance:'word' as const},{id:w.id+':1',word:{...w,label:w.answer!,exercise:w.exercise?{...w.exercise,side:'response' as const}:undefined},appearance:'word' as const}]})):mode==='family'?familyCandidates:mode==='manual'?manual.map((row,i)=>({id:'manual-'+i,elements:row.flatMap((id,j)=>{const w=available.find(w=>w.id===id);return w?[{id:'manual-'+i+':'+j,word:w,appearance:'original' as const}]:[]})})):mode==='reading'?available.map(w=>({id:w.id,elements:[{id:w.id+':0',word:w,appearance:'word'},{id:w.id+':1',word:w,appearance:'original'}]})):visualGroups(visualWords,'',kind||'outline',size),[mode,familyCandidates,manual,available,visualWords,kind,learning.mode,size]);
const manualCandidates=useMemo<MatchGroup[]>(()=>learning.mode==='math'||learning.mode==='exercise'?manualAvailable.map(w=>({id:w.id,elements:[{id:w.id+':0',word:w,appearance:'word' as const},{id:w.id+':1',word:{...w,label:w.answer!,exercise:w.exercise?{...w.exercise,side:'response' as const}:undefined},appearance:'word' as const}]})):mode==='family'?familyGroups(words.map(manualMaterial),families,'Животный мир',size).filter(g=>g.elements.slice(0,-1).some(e=>manualAvailable.some(w=>w.id===e.word.id))):mode==='manual'?manual.map((row,i)=>({id:'manual-'+i,elements:row.flatMap((id,j)=>{const w=manualAvailable.find(w=>w.id===id);return w?[{id:'manual-'+i+':'+j,word:w,appearance:'original' as const}]:[]})})):mode==='reading'?manualAvailable.map(w=>({id:w.id,elements:[{id:w.id+':0',word:w,appearance:'word'},{id:w.id+':1',word:w,appearance:'original'}]})):visualGroups(manualAvailable.filter(w=>w.variants?.length),'',kind||'outline',size),[mode,manual,manualAvailable,words,families,kind,learning.mode,size]);
const displayCandidates=useMemo(()=>candidates.filter(g=>!(displayMode==='word-word'&&g.elements.length>1&&g.elements[0].word.label.trim().toLocaleLowerCase()===g.elements[1].word.label.trim().toLocaleLowerCase()&&learning.mode!=='exercise')).filter(g=>g.elements.every((e,i)=>(learning.mode==='math'||learning.mode==='exercise'||displayMode==='word-word'||(displayMode==='word-image'&&i===0)||(displayMode==='image-word'&&i>0))||!!e.word.variants?.length)).map(g=>({...g,elements:g.elements.map((e,i)=>({...e,appearance:displayMode==='word-word'||(displayMode==='word-image'&&i===0)||(displayMode==='image-word'&&i>0)?'word' as const:kind?e.appearance:'original' as const}))})),[candidates,displayMode,learning.mode]);
const manualDisplayCandidates=useMemo(()=>manualCandidates.filter(g=>g.elements.every((e,i)=>(learning.mode==='math'||learning.mode==='exercise'||displayMode==='word-word'||(displayMode==='word-image'&&i===0)||(displayMode==='image-word'&&i>0))||!!e.word.variants?.length)).map(g=>({...g,elements:g.elements.map((e,i)=>({...e,appearance:displayMode==='word-word'||(displayMode==='word-image'&&i===0)||(displayMode==='image-word'&&i>0)?'word' as const:kind?e.appearance:'original' as const}))})),[manualCandidates,displayMode,learning.mode,kind]);
const selectedGroups=useMemo(()=>chosenGroups?.source===manualCandidates?manualDisplayCandidates.filter(g=>chosenGroups.ids.includes(g.id)):(learning.mode==='reading'||displayCandidates.some(g=>g.elements[0].word.selectionProfile))?balancedPick(displayCandidates.map(g=>{const members=g.elements.map(e=>e.word);const hardest=members.reduce((a,b)=>(b.selectionProfile?.band??0)>(a.selectionProfile?.band??0)?b:a);return {...hardest,id:g.id};}),Math.min(count*roundPlan.rounds,displayCandidates.length),learning).map(w=>displayCandidates.find(g=>g.id===w.id)!):shuffled(displayCandidates).slice(0,count*roundPlan.rounds),[displayCandidates,manualDisplayCandidates,candidates,manualCandidates,chosenGroups,count,roundPlan.rounds,shuffleKey,learning]);
const groups=kind?preparedVisualGroups(prepared.words,kind,size):selectedGroups;
const maxCount=Math.min(20,kind?visualWords.length:displayCandidates.length);
const setupError=validateGroups(groups,learning.mode==='math'?2:size)||(groups.length!==count*roundPlan.rounds&&(learning.mode==='math'||mode!=='manual')?'Недостаточно полных групп: уменьшите количество или измените материал.':'')||(learning.mode!=='math'&&mode==='manual'&&manual.some(row=>new Set(row).size!==row.length)?'Внутри одной группы выберите разные слова.':'');
const placed=new Set(Object.values(placements).flat()),remaining=bank.filter(e=>!placed.has(e.id)),complete=remaining.length===0;
useGameSoundOutcome(limits.lost?'lose':finished&&roundPlan.isLast?(Object.values(checkMatching(session,placements)).filter(Boolean).length>=bank.length*.3?'win':'lose'):null);
function loadRound(next:MatchGroup[]){errorIds.current.clear();resetSoundCombo();enterGameViewport();limits.reset();setSession(next);setBank(shuffled(next.flatMap(g=>g.elements.slice(1))));setPlacements({});setVerdict({});setSelected(null);setFinished(false);setPaused(false);setMessage('');}
function start(){if(setupError||prepared.busy)return;roundPlan.request(groups,loadRound,{text:displayMode==='word-word',groupSize:size,maxRounds:Math.floor(groups.length/count)});}
useEffect(()=>{if(!finished||limits.lost)return;const next=roundPlan.advance(limits.stars(bank.length-errorIds.current.size,bank.length));if(next)loadRound(next)},[finished]);
const unused=displayCandidates.filter(g=>!session.some(x=>x.id===g.id||x.elements.some(e=>g.elements.some(v=>v.id===e.id))));
const locked=session.filter(g=>placements[g.id]?.length||g.elements.some(e=>placed.has(e.id)));
const quantity=roundPlan.count===1&&!kind&&mode!=='manual'?{
 value:session.length,min:Math.max(2,locked.length),max:Math.min(maxCount,session.length+unused.length),
 change:(n:number)=>{
  const keep=session.filter(g=>!locked.includes(g)).slice(0,n-locked.length);
  const added=unused.slice(0,Math.max(0,n-session.length));
  const next=[...session.filter(g=>locked.includes(g)||keep.includes(g)),...added];
  const ids=new Set(next.flatMap(g=>g.elements.map(e=>e.id)));
  setBank([...bank.filter(e=>ids.has(e.id)),...added.flatMap(g=>g.elements.slice(1))]);
  setSelected(null);setSession(next);setCount(n);roundPlan.updateCurrent(next);
 }
}:undefined;
const runtime=usePlayScene('matching',limits.advance);
function place(id:string,groupId:string){
 if(paused||finished||limits.lost)return;
 const existing=placements[groupId]||[],g=session.find(g=>g.id===groupId);
 if(!g||existing.length>=g.elements.length-1||placed.has(id))return;
 const next={...placements,[groupId]:[...existing,id]},v=checkMatching(session,next);
 if(checkMode==='instant'&&!v[id]){playGameSound('wrong');errorIds.current.add(id);limits.mistake(1,'placement:'+id+':'+groupId);setMessage('Попробуй другую группу.');setVerdict({[id]:false});setSelected(null);return;}
 if(checkMode==='instant')playGameSound('match');setPlacements(next);setVerdict({});setMessage('');setSelected(null);
 if(checkMode==='instant'&&Object.values(next).flat().length===bank.length){setFinished(true);setMessage('Все элементы на своих местах!');}
 }
function check(){
 if(!complete||paused||finished||limits.lost||Object.keys(verdict).length)return;const v=checkMatching(session,placements);setVerdict(v);
 const correct=Object.values(v).filter(Boolean).length;playGameSound(correct===bank.length?'match':'wrong');for(const [id,ok]of Object.entries(v))if(!ok){errorIds.current.add(id);limits.mistake(1,'placement:'+id+':'+Object.keys(placements).find(g=>placements[g].includes(id)));}setMessage('Верно: '+correct+' из '+bank.length+'.');
 if(checkMode==='finish'||correct===bank.length)setFinished(true);
 }
function retry(){setPlacements(p=>Object.fromEntries(Object.entries(p).map(([id,ids])=>[id,ids.filter(id=>verdict[id])])));setVerdict({});setMessage('Исправьте оставшиеся соответствия.');}
function remove(id:string){if(paused||finished||limits.lost)return;setPlacements(p=>Object.fromEntries(Object.entries(p).map(([g,ids])=>[g,ids.filter(x=>x!==id)])));setVerdict({});setSelected(null);}
function resize(n:number){setSize(n);setManual(rows=>rows.map(row=>Array.from({length:n},(_,i)=>row[i]||'')));if(n>3)setMode('manual');}
useGameViewport(session.length>0);
return {poolBusy,poolError,runtime,quantity,omit,restore,errorIds,roundPlan,words,error,families,familyError,learning,setLearning,filters,setFilters,theme,setTheme,mode,setMode,size,setSize,count,setCount,manual,setManual,session,setSession,bank,setBank,placements,setPlacements,selected,setSelected,message,setMessage,paused,setPaused,checkMode,setCheckMode,verdict,setVerdict,finished,setFinished,captions,setCaptions,limits,drag,displayMode,setDisplayMode,groupDialog,available,manualCandidates,manualDisplayCandidates,kind,captionMode,visualWords,manualVisualWords,prepared,busy,shuffleKey,setShuffleKey,chosenGroups,setChosenGroups,familyCandidates,familyAvailable,candidates,displayCandidates,selectedGroups,groups,maxCount,setupError,placed,remaining,complete,loadRound,start,place:(id:string,target:string)=>runtime.dispatch?.(()=>place(id,target)),check,retry,remove,resize};
}

