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
type Props={game:'memory';context:ReturnType<typeof useMemoryController>}|{game:'sorting';context:ReturnType<typeof useSortingController>}|{game:'matching';context:ReturnType<typeof useMatchingController>}|{game:'conveyor';context:ReturnType<typeof useConveyorController>}|{game:'transformations';context:ReturnType<typeof useTransformationsController>};
function SelectedSettings(props:Props){switch(props.game){case 'memory':return <Memory context={props.context}/>;
case 'sorting':return <Sorting context={props.context}/>;
case 'matching':return <Matching context={props.context}/>;
case 'conveyor':return <Conveyor context={props.context}/>;
case 'transformations':return <Transformations context={props.context}/>;}}
/** Load only the requested settings; session state stays in the controller. */
export function GameSettings(props:Props){return <Suspense fallback={<div role="status" className="v-settings-loading">Загружаем настройки…</div>}><SelectedSettings {...props}/></Suspense>}
