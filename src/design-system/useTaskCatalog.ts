import {useEffect,useState} from 'react';
import type {Mechanic} from '../exercise-types.ts';
import {cachedTaskCatalog,loadTaskCatalog,type TaskCatalog} from './catalog-client.ts';
export function useTaskCatalog(game:Mechanic){
 const [result,setResult]=useState<{game:Mechanic;data?:TaskCatalog;error?:string}>(()=>({game,data:cachedTaskCatalog(game)}));
 useEffect(()=>{let active=true;loadTaskCatalog(game).then(data=>{if(active)setResult({game,data})},()=>{if(active)setResult({game,error:'Не удалось загрузить учебные задачи. Обновите страницу.'})});return()=>{active=false}},[game]);
 return result.game===game?result:{game,data:cachedTaskCatalog(game)};
}
