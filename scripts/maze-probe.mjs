import assert from 'node:assert/strict';
import {createGameSetup} from './browser-game-setup.mjs';
export async function verifyMaze(api,{mode='rule',level=3}={}){
 const {evaluate,until}=api;
 await createGameSetup(api)('maze',{mazeMode:mode,mazeLevel:level});
 await until("document.querySelectorAll('[data-maze-cell]').length>0");
 const count=await evaluate("document.querySelectorAll('[data-maze-cell]').length"),logicalColumns=[3,4,5,6,7][level-1];
 assert.equal(count,logicalColumns*[3,3,4,4,5][level-1]);
 assert(await evaluate("(()=>{const grid=document.querySelector('.v-maze-grid').getBoundingClientRect(),cells=[...document.querySelectorAll('[data-maze-cell]')],a=cells[0].getBoundingClientRect(),b=cells.at(-1).getBoundingClientRect();return Math.abs(a.top-grid.top)<2&&Math.abs(a.left-grid.left)<2&&Math.abs(b.bottom-grid.bottom)<2&&Math.abs(b.right-grid.right)<2})()"),'Start and Finish must occupy opposite grid corners');
 assert(await evaluate("document.documentElement.scrollWidth<=innerWidth+2"),'Maze overflows viewport');
 assert(await evaluate("[...document.querySelectorAll('[data-maze-cell]')].every(e=>e.offsetWidth>=44)"),'Maze cells must remain usable');
 await evaluate("document.querySelector('button[aria-label=Пауза]').click()");await until("!!document.querySelector('.overlay button[aria-label=Продолжить]')");
 await evaluate("document.querySelector('.overlay button[aria-label=Продолжить]').click()");await until("!document.querySelector('.overlay')");
 let route;
 if(mode==='arrows'){
  route=[0,...await evaluate("[...document.querySelectorAll('[data-command-target]')].map(e=>Number(e.dataset.commandTarget))"),count-1];
  assert.equal(await evaluate("document.querySelectorAll('.v-maze-commands b').length>0"),level>=3);
 }else{
  route=await evaluate(`(async()=>{const rows=await(await fetch(new URL('library.json',location.href))).json();const good=new Set(rows.filter(w=>w.categories?.some(c=>c.split('/').includes('Грибы'))).map(w=>w.label));const cells=[...document.querySelectorAll('[data-maze-cell]')],n=${logicalColumns},goal=cells.length-1;const queue=[[0]],seen=new Set([0]);while(queue.length){const path=queue.shift(),at=path.at(-1);if(at===goal)return [...path,goal];for(let b=0;b<cells.length;b++)if(!seen.has(b)&&Math.abs(b%n-at%n)+Math.abs(Math.floor(b/n)-Math.floor(at/n))===1&&good.has(cells[b].ariaLabel.split(': ').slice(1).join(': '))){seen.add(b);queue.push([...path,b])}}throw Error('No rule route')})()`);
 }
 const click=async target=>{await until("![...document.querySelectorAll('[data-maze-cell]')].some(e=>e.disabled)");await evaluate(`document.querySelector('[data-maze-cell="${target}"]').click()`)};
 await click(1);
 assert(await evaluate("!!document.querySelector('[data-maze-cell][data-feedback=wrong]')"),'Wrong cell needs animation feedback');
 assert.equal(await evaluate("document.querySelectorAll('[data-visited=true]').length"),1,'Wrong cell moved traveller');
 await until("!document.querySelector('[data-feedback=wrong]')");
 for(const [i,target]of route.entries()){
  await click(target);
  if(i===1){assert(await evaluate("document.querySelectorAll('[data-visited=true]').length>=2"),'Correct cell must turn green');if(api.screenshot)await api.screenshot('maze-'+mode+'-'+level);}
  if(i<route.length-1)await until("!document.querySelector('[data-maze-cell][data-feedback=correct]')");
 }
 assert(await evaluate("!!document.querySelector('.v-maze-arrival')&&!document.querySelector('.overlay.result')"),'Arrival must precede the result dialog');
 await until("document.body.textContent.includes('Добрались до цели!')");
 return {mode,level,cells:count,completed:true,wrongFeedback:true,pauseResume:true,arrivalBeforeResult:true};
}
