import {SettingsAlbumProvider,type AlbumPort} from './SettingsAlbumContext.tsx';
import {lazy,Suspense} from 'react';
import type {useMemoryController} from '../game-controllers/MemoryController.tsx';
const Memory=lazy(()=>import('./MemorySettings.tsx'));
import type {useSortingController} from '../game-controllers/SortingController.tsx';
const Sorting=lazy(()=>import('./SortingSettings.tsx'));
import type {useMatchingController} from '../game-controllers/MatchingController.tsx';
const Matching=lazy(()=>import('./MatchingSettings.tsx'));
import type {useConveyorController} from '../game-controllers/ConveyorController.tsx';
const Conveyor=lazy(()=>import('./ConveyorSettings.tsx'));
import type {useTransformationsController} from '../game-controllers/TransformationsController.tsx';
const Transformations=lazy(()=>import('./TransformationsSettings.tsx'));
import type {useMazeController} from '../game-controllers/MazeController.tsx';
const Maze=lazy(()=>import('./MazeSettings.tsx'));
export type Props={game:'maze';context:ReturnType<typeof useMazeController>}|{game:'memory';context:ReturnType<typeof useMemoryController>}|{game:'sorting';context:ReturnType<typeof useSortingController>}|{game:'matching';context:ReturnType<typeof useMatchingController>}|{game:'conveyor';context:ReturnType<typeof useConveyorController>}|{game:'transformations';context:ReturnType<typeof useTransformationsController>};
function SelectedSettings(props:Props){switch(props.game){case 'maze':return <Maze context={props.context}/>;case 'memory':return <Memory context={props.context}/>;
case 'sorting':return <Sorting context={props.context}/>;
case 'matching':return <Matching context={props.context}/>;
case 'conveyor':return <Conveyor context={props.context}/>;
case 'transformations':return <Transformations context={props.context}/>;}}
/** Load only the requested settings; session state stays in the controller. */
export function SettingsFrame({port,children}:{port:AlbumPort;children:import("react").ReactNode}){return <SettingsAlbumProvider port={port}>{children}</SettingsAlbumProvider>}
export function GameSettings(props:Props){return <SettingsFrame port={albumPort(props)}><Suspense fallback={<div role="status" className="v-settings-loading">Загружаем настройки…</div>}><SelectedSettings {...props}/></Suspense></SettingsFrame>}

function albumPort(p:Props):AlbumPort{
 switch(p.game){
 case 'maze':{const c=p.context,o=c.limits.configuration;return {game:p.game,arrowRoute:c.mode==='arrows',materialBusy:c.poolBusy,materialError:c.poolError,words:c.words,filters:c.filters,learning:c.learning,quantity:c.dimensions.columns*c.dimensions.rows,selection:c.materialPreview.flatMap(v=>v.word?[v.word]:v.selectionWord?[v.selectionWord]:[]),seconds:o.seconds,timed:o.timed,lives:o.withLives,lifeCount:o.lifeCount,setSeconds:o.setSeconds,setMaterialLevel:n=>c.setLearning(l=>({...l,materialDifficulty:n})),setGameProfile:(r,m)=>{c.setLearning(l=>({...l,gameDifficulty:r.level,gameDifficultyResolved:r.resolvedLevel}));if(!m?.quantity)c.setGrid((['4x3','5x3','6x4','8x5','9x5'] as const)[r.resolvedLevel-1])}};}
 case 'memory':{const c=p.context;return {game:p.game,materialBusy:c.poolBusy,materialError:c.poolError,words:c.words,filters:c.filters,learning:c.learning,quantity:c.pairs,availablePairs:Math.floor(c.rawPool.length/c.rounds),selection:c.selection,manualSelection:c.manual||c.prepared.manual,preview:c.preview,seconds:c.seconds,timed:c.timed,lives:c.withLives,lifeCount:c.lifeCount,setSeconds:c.setSeconds,setMaterialLevel:n=>c.setLearning(l=>({...l,materialDifficulty:n})),setGameProfile:(r,m)=>{c.setLearning(l=>({...l,gameDifficulty:r.level,gameDifficultyResolved:r.resolvedLevel}));if(!m?.quantity&&!c.poolBusy)c.setPairs(Math.max(3,Math.min(r.quantity,Math.floor(c.rawPool.length/c.rounds))))}};}
 case 'sorting':{const c=p.context;return {game:p.game,materialBusy:c.poolBusy,materialError:c.poolError,words:c.words,filters:c.groups[0].filters,learning:c.groups[0]?.learning||{mode:'any',sounds:[],rules:{},preferShared:false},quantity:c.groups.reduce((n,g)=>n+g.count,0),selection:c.previewItems.map(v=>v.word),manualSelection:c.previewOverride?.source===c.preparation&&c.previewOverride.manual,seconds:c.seconds,timed:c.timed,lives:c.withLives,lifeCount:c.lifeCount,setSeconds:c.setSeconds,setMaterialLevel:n=>c.setGroups(gs=>gs.map(g=>({...g,learning:{...g.learning,materialDifficulty:n}}))),setGameProfile:(r,m)=>{c.setGroups(gs=>gs.map((g,i)=>({...g,learning:{...g.learning,gameDifficulty:r.level,gameDifficultyResolved:r.resolvedLevel},count:m?.quantity||c.poolBusy?g.count:Math.max(2,Math.min(r.quantity,c.pools[i]?.length||2))})))}};}
 case 'matching':{const c=p.context,o=c.limits.configuration;return {game:p.game,materialBusy:c.poolBusy,materialError:c.poolError,words:c.words,filters:c.filters,learning:c.learning,quantity:c.count,selection:c.groups.flatMap(g=>g.elements.map(e=>e.word)),manualSelection:c.mode==='manual'||c.chosenGroups?.source===c.manualCandidates||c.prepared.manual,seconds:o.seconds,timed:o.timed,lives:o.withLives,lifeCount:o.lifeCount,setSeconds:o.setSeconds,setMaterialLevel:n=>c.setLearning(l=>({...l,materialDifficulty:n})),setGameProfile:(r,m)=>{c.setLearning(l=>({...l,gameDifficulty:r.level,gameDifficultyResolved:r.resolvedLevel}));if(!m?.quantity&&!c.poolBusy)c.setCount(Math.max(1,Math.min(r.quantity,c.maxCount)))}};}
 case 'conveyor':{const c=p.context,o=c.limits.configuration;return {game:p.game,conveyorCheck:c.condition,materialBusy:c.poolBusy,materialError:c.poolError,words:c.words,filters:c.filters,learning:c.learning,quantity:c.count,selection:c.preparation.deck.flatMap(v=>v.word?[v.word]:v.selectionWord?[v.selectionWord]:[]),manualSelection:!!c.manualIds,seconds:o.seconds,timed:o.timed,lives:o.withLives,lifeCount:o.lifeCount,setSeconds:o.setSeconds,setMaterialLevel:n=>c.setLearning(l=>({...l,materialDifficulty:n})),setGameProfile:(r,m)=>{c.setLearning(l=>({...l,gameDifficulty:r.level,gameDifficultyResolved:r.resolvedLevel}));if(!m?.quantity&&!c.poolBusy)c.setCount(c.material==='math'?r.quantity:Math.max(1,Math.min(r.quantity,c.positives.length)));if(!m?.speed)c.setLevel(r.speed)}};}
 case 'transformations':{const c=p.context,o=c.limits.configuration;return {game:p.game,materialBusy:c.poolBusy,materialError:c.poolError,words:c.library,filters:c.filters,learning:c.learning,quantity:c.count,selection:c.pool,manualSelection:c.manual?.source===c.candidates,seconds:o.seconds,timed:o.timed,lives:o.withLives,lifeCount:o.lifeCount,setSeconds:o.setSeconds,setMaterialLevel:n=>c.setLearning(l=>({...l,materialDifficulty:n})),setGameProfile:(r,m)=>{c.setLearning(l=>({...l,gameDifficulty:r.level,gameDifficultyResolved:r.resolvedLevel}));if(!m?.quantity&&!c.poolBusy)c.setCount(c.learning.exercise?.task==='speech-count'?5:Math.max(1,Math.min(20,r.quantity,c.candidates.length)))}};}
 }
}

