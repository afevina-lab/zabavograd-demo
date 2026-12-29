import childrenRoom from './children-room.mjs?v=20261128-animation';
import {attachGameScene} from './game-adapter.mjs?v=20261128-animation';
import {compile} from './engine.mjs?v=20261128-animation';
export const LOCATIONS={'children-room':childrenRoom};
function location(id){
  const scene=LOCATIONS[id];
  if(!scene)throw Error('Неизвестная локация: '+id);
  return scene;
}
export function compileLocation(id,width,height,options){
  return compile(location(id),width,height,options);
}
export function mountLocation(element,id,{base='/',reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches}={}) {
  const scene=location(id);
  return attachGameScene(element,scene,{assetURL:p=>base.replace(/\/?$/,'/')+p,reducedMotion,autoplay:true});
}
