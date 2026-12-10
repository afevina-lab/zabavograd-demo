import type {Mechanic} from '../exercise-types.ts';
import type {TaskPreset} from '../task-presets.ts';
import type {CatalogNode} from '../settings/task-catalog.ts';
export type TaskCatalog={schema:1;game:Mechanic;revision:string;presets:TaskPreset[];tree:CatalogNode};
const loaded=new Map<Mechanic,TaskCatalog>(),pending=new Map<Mechanic,Promise<TaskCatalog>>();
export const cachedTaskCatalog=(game:Mechanic)=>loaded.get(game);
export function loadTaskCatalog(game:Mechanic):Promise<TaskCatalog>{
 const value=loaded.get(game);if(value)return Promise.resolve(value);
 const existing=pending.get(game);if(existing)return existing;
 const request=fetch(import.meta.env.BASE_URL+'task-catalogs/'+game+'.json',{cache:'no-cache'}).then(async response=>{
 if(!response.ok)throw Error('Не удалось загрузить учебные задачи: '+response.status);
 const data=await response.json() as TaskCatalog;
 if(data.schema!==1||data.game!==game||!Array.isArray(data.presets)||!Array.isArray(data.tree?.children))throw Error('Некорректный каталог задач');
 loaded.set(game,data);return data;
 }).finally(()=>pending.delete(game));pending.set(game,request);return request;
}
