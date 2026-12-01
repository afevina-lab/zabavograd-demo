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
export function GameSettings(props:Props){return <SettingsAlbumProvider port={albumPort(props)}><Suspense fallback={<div role="status" className="v-settings-loading">Загружаем настройки…</div>}><SelectedSettings {...props}/></Suspense></SettingsAlbumProvider>}

function albumPort(p:Props):AlbumPort{
 switch(p.game){
 case 'maze':{const c=p.context,o=c.limits.configuration;return {game:p.game,words:c.words,filters:c.filters,learning:c.learning,quantity:c.dimensions.columns*c.dimensions.rows,seconds:o.seconds,timed:o.timed,lives:o.withLives,lifeCount:o.lifeCount,setSeconds:o.setSeconds,setMaterialLevel:n=>c.setLearning(l=>({...l,materialDifficulty:n})),setGameProfile:r=>{c.setLevel(r.level);c.setLearning(l=>({...l,gameDifficulty:r.level}))}};}
 case 'memory':{const c=p.context;return {game:p.game,words:c.words,filters:c.filters,learning:c.learning,quantity:c.pairs,preview:c.preview,seconds:c.seconds,timed:c.timed,lives:c.withLives,lifeCount:c.lifeCount,setSeconds:c.setSeconds,setMaterialLevel:n=>c.setLearning(l=>({...l,materialDifficulty:n})),setGameProfile:(r,m)=>{c.setLearning(l=>({...l,gameDifficulty:r.level}));if(!m?.quantity)c.setPairs(Math.max(3,Math.min(r.quantity,Math.floor(c.rawPool.length/c.rounds))))}};}
 case 'sorting':{const c=p.context;return {game:p.game,words:c.words,filters:c.groups[0].filters,learning:c.groups[0]?.learning||{mode:'any',sounds:[],rules:{},preferShared:false},quantity:c.groups.reduce((n,g)=>n+g.count,0),seconds:c.seconds,timed:c.timed,lives:c.withLives,lifeCount:c.lifeCount,setSeconds:c.setSeconds,setMaterialLevel:n=>c.setGroups(gs=>gs.map(g=>({...g,learning:{...g.learning,materialDifficulty:n}}))),setGameProfile:(r,m)=>{if(!m?.quantity)c.setGroups(gs=>gs.map((g,i)=>({...g,count:Math.max(2,Math.min(r.quantity,c.pools[i]?.length||2))})))}};}
 case 'matching':{const c=p.context,o=c.limits.configuration;return {game:p.game,words:c.words,filters:c.filters,learning:c.learning,quantity:c.count,seconds:o.seconds,timed:o.timed,lives:o.withLives,lifeCount:o.lifeCount,setSeconds:o.setSeconds,setMaterialLevel:n=>c.setLearning(l=>({...l,materialDifficulty:n})),setGameProfile:(r,m)=>{if(!m?.quantity)c.setCount(Math.max(1,Math.min(r.quantity,c.maxCount)))}};}
 case 'conveyor':{const c=p.context,o=c.limits.configuration;return {game:p.game,words:c.words,filters:c.filters,learning:c.learning,quantity:c.count,seconds:o.seconds,timed:o.timed,lives:o.withLives,lifeCount:o.lifeCount,setSeconds:o.setSeconds,setMaterialLevel:n=>c.setLearning(l=>({...l,materialDifficulty:n})),setGameProfile:(r,m)=>{if(!m?.quantity)c.setCount(c.material==='math'?r.quantity:Math.max(1,Math.min(r.quantity,c.positives.length)));if(!m?.speed)c.setLevel(r.speed)}};}
 case 'transformations':{const c=p.context,o=c.limits.configuration;return {game:p.game,words:c.library,filters:c.filters,learning:c.learning,quantity:c.count,seconds:o.seconds,timed:o.timed,lives:o.withLives,lifeCount:o.lifeCount,setSeconds:o.setSeconds,setMaterialLevel:n=>c.setLearning(l=>({...l,materialDifficulty:n})),setGameProfile:(r,m)=>{if(!m?.quantity)c.setCount(c.learning.exercise?.task==='speech-count'?5:Math.max(1,Math.min(20,r.quantity,c.candidates.length)))}};}
 }
}
