import {paletteSelector,type PaletteFace,type PalettePanel,type PlayRuntime} from './PlayScene.tsx';

/** DOM anchors expose accessible hit targets and measured slots. All paint is
 * installed by the shared scene palette, including replacements after a move. */
export function mountScenePalette(runtime:PlayRuntime,getBoard:()=>HTMLElement|null|undefined,describe:(slot:HTMLElement)=>PaletteFace,panels:(board:HTMLElement)=>PalettePanel[]=()=>[]){
 let board:HTMLElement|null|undefined,cleanup:(()=>void)|undefined,observer:MutationObserver|undefined,frame=0,cancelled=false;
 const install=()=>{
  if(cancelled)return;
  board=getBoard();
  if(!board||!runtime.placePalette){frame=requestAnimationFrame(install);return}
  observer?.disconnect();
  cleanup?.();
  board.dataset.phaserOwned='true';
  const slots=Array.from(board.querySelectorAll<HTMLElement>(paletteSelector));
  cleanup=runtime.placePalette(board,slots.map(describe),panels(board));
  const mounted=board;
  observer=new MutationObserver(()=>{
   const current=Array.from(mounted.querySelectorAll<HTMLElement>(paletteSelector));
   if(current.length!==slots.length||current.some((slot,i)=>slot!==slots[i]))install();
  });
  observer.observe(mounted,{childList:true,subtree:true});
 };
 install();
 return ()=>{cancelled=true;cancelAnimationFrame(frame);observer?.disconnect();if(board)delete board.dataset.phaserOwned;cleanup?.()};
}
