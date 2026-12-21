import type {TaskPreset} from '../task-presets.ts';
import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import type {Filters,Word} from '../material-types.ts';
import type {Learning} from '../learning.ts';
import type {Mechanic} from '../exercise-types.ts';
import {materialFallbackKey} from '../material-selection.ts';
import type {MaterialDifficulty} from '../material-difficulty-profile.ts';
import {gameRecommendations,recommendedSeconds,resolveGameDifficulty,type Difficulty,type ResolvedDifficulty} from './difficulty.ts';
export type AlbumPort={conveyorCheck?:string;odd?:{figures:boolean;contrast:boolean;rules:{id:string;label:string}[];pairs:string[];sound:string;sounds:string[];select:(s:string)=>void};arrowRoute?:boolean;standalone?:boolean;route?:'sudoku'|import('./sceneTasks.ts').SceneGame;game:Mechanic;words:Word[];learning:Learning;filters:Filters;quantity:number;availablePairs?:number;selection?:Word[];materialBusy?:boolean;materialError?:string;manualSelection?:boolean;preview?:boolean;seconds:number;timed:boolean;lives:boolean;lifeCount:number;setSeconds:(n:number)=>void;setMaterialLevel:(n:MaterialDifficulty)=>void;setGameProfile:(p:ReturnType<typeof gameRecommendations>,manual?:{quantity:boolean;speed:boolean})=>void};
const initial=()=>({material:6 as MaterialDifficulty,play:null as Difficulty|null,playResolved:null as ResolvedDifficulty|null});
const selected=new Map<string,ReturnType<typeof initial>>();
type AddCondition=(preset:TaskPreset)=>void;
export const ConditionContext=createContext<{
 host:HTMLDivElement|null;target?:ReactNode;exclusions?:ReactNode;
 suggestions:{id:string;title:string}[];
 open:(apply:AddCondition,branch?:string)=>void
}|null>(null);
const Context=createContext<(AlbumPort&{material:MaterialDifficulty;materialFallback:boolean;play:Difficulty|null;chooseMaterial:(n:MaterialDifficulty)=>void;choosePlay:(n:Difficulty)=>void;taskSelected:()=>void;markManualGame:(field:'quantity'|'speed')=>void})|null>(null);
export const useSettingsAlbum=()=>useContext(Context);
export function SettingsAlbumProvider({port,children}:{port:AlbumPort;children:ReactNode}){
 const [levels,setLevels]=useState(()=>{const previous=selected.get(port.route??port.game),play=port.learning.gameDifficulty??previous?.play??(port.game==='maze'?3:null);return {material:port.learning.materialDifficulty??previous?.material??6,play,playResolved:play===null?null:play===6?(port.learning.gameDifficultyResolved??(previous?.play===6?previous.playResolved:null)??resolveGameDifficulty(6)):play};});
 const manualGame=useRef({quantity:false,speed:false});
 const previousWords=useRef(port.words.length),previousBusy=useRef(!!port.materialBusy);
 const timer=useRef<{last:number|null;manual:boolean}>({last:null,manual:false});
 const [taskRevision,setTaskRevision]=useState(0),previousTask=useRef(0);
 useEffect(()=>{if(previousTask.current===taskRevision)return;previousTask.current=taskRevision;if(levels.material)port.setMaterialLevel(levels.material);if(levels.play)port.setGameProfile(gameRecommendations(port.game,levels.play,levels.playResolved??resolveGameDifficulty(levels.play)),manualGame.current);},[taskRevision]);
 useEffect(()=>{selected.set(port.route??port.game,levels)},[port.game,port.route,levels]);
 useEffect(()=>{const arrived=!previousWords.current&&port.words.length>0,finished=previousBusy.current&&!port.materialBusy;previousWords.current=port.words.length;previousBusy.current=!!port.materialBusy;if((arrived||finished)&&!port.materialBusy&&!port.materialError&&taskRevision&&levels.play)port.setGameProfile(gameRecommendations(port.game,levels.play,levels.playResolved??resolveGameDifficulty(levels.play)),manualGame.current)},[port.words.length,port.materialBusy]);
 // Cached selections can change capacity without a busy-to-ready transition.
 useEffect(()=>{
  if(port.availablePairs===undefined||port.availablePairs<3||port.quantity<=port.availablePairs)return;
  if(port.materialBusy||port.materialError||port.manualSelection||manualGame.current.quantity)return;
  if(port.learning.mode!=='lexical'||port.learning.selectionMode==='approved'||!taskRevision||!levels.play)return;
  port.setGameProfile(gameRecommendations(port.game,levels.play,levels.playResolved??resolveGameDifficulty(levels.play)),manualGame.current);
 },[port.availablePairs,port.quantity,port.materialBusy,port.materialError,port.manualSelection,port.learning.mode,port.learning.selectionMode,taskRevision,levels.play,levels.playResolved]);
 const actualLevel=port.learning.materialDifficulty??6;
 const fallbackKey=materialFallbackKey(port.selection||[],actualLevel,port.manualSelection||port.learning.selectionMode==='approved');
 const [materialFallback,setMaterialFallback]=useState(false);
 useEffect(()=>{setMaterialFallback(Boolean(fallbackKey));if(!fallbackKey)return;const timeout=window.setTimeout(()=>setMaterialFallback(false),3500);return()=>window.clearTimeout(timeout);},[actualLevel,fallbackKey]);
 const estimate=levels.material&&(levels.play||port.game==='maze')?recommendedSeconds(port.game,port.quantity,levels.material,levels.playResolved||3,port.preview):null;
 useEffect(()=>{
  if(estimate===null)return;
  if(timer.current.last!==null&&port.seconds!==timer.current.last){timer.current.manual=true;return;}
  if(!timer.current.manual&&port.seconds!==estimate){timer.current.last=estimate;port.setSeconds(estimate);}
 },[estimate,port.seconds]);
 return <Context.Provider value={{...port,...levels,material:actualLevel,materialFallback:materialFallback&&!!fallbackKey,taskSelected:()=>setTaskRevision(n=>n+1),markManualGame:field=>{manualGame.current[field]=true},chooseMaterial:n=>{setLevels(v=>({...v,material:n}));port.setMaterialLevel(n)},choosePlay:n=>{const resolved=resolveGameDifficulty(n);setLevels(v=>({...v,play:n,playResolved:resolved}));port.setGameProfile(gameRecommendations(port.game,n,resolved),manualGame.current)}}}>{children}</Context.Provider>;
}

export const SavedPickerContext=createContext<{available:(yes:boolean)=>void;open:boolean;finish:(title?:string)=>void}|null>(null);
