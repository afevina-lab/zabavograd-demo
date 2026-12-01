import assert from 'node:assert/strict';
import {createGameSetup} from './browser-game-setup.mjs';
export async function verifyMaze(api,{mode='rule',level=3}={}){
 const {evaluate,until}=api;
 await createGameSetup(api)('maze',{mazeMode:mode,mazeLevel:level});
 await until("document.querySelectorAll('[data-maze-cell]').length>0");
 assert(await evaluate("(()=>{const map=document.querySelector('.v-maze-map'),grid=document.querySelector('.v-maze-grid').getBoundingClientRect(),start=document.querySelector('[data-maze-start]').getBoundingClientRect(),goal=document.querySelector('[data-maze-goal]').getBoundingClientRect();return map.dataset.portrait==='true'?start.bottom<=grid.top+1&&goal.top>=grid.bottom-1:start.right<=grid.left+1&&goal.left>=grid.right-1})()"),'Traveller and goal must follow screen orientation');
 const size=await evaluate("Math.sqrt(document.querySelectorAll('[data-maze-cell]').length)");
 assert.equal(size,[3,3,4,5,6][level-1]);
 assert(await evaluate("document.documentElement.scrollWidth<=innerWidth+2"),'Maze overflows viewport');
 assert(await evaluate("[...document.querySelectorAll('[data-maze-cell]')].every(e=>e.offsetWidth>=44)"),'Maze cells must remain usable');
 await evaluate("document.querySelector('button[aria-label=Пауза]').click()");await until("!!document.querySelector('.overlay button[aria-label=Продолжить]')");
 await evaluate("document.querySelector('.overlay button[aria-label=Продолжить]').click()");await until("!document.querySelector('.overlay')");
 let route;
 if(mode==='arrows'){
  route=await evaluate("[...document.querySelectorAll('[data-command-target]')].map(e=>Number(e.dataset.commandTarget))");
  assert.equal(await evaluate("document.querySelectorAll('.v-maze-commands b').length>0"),level>=3);
 }else{
  route=await evaluate(`(async()=>{const rows=await(await fetch(new URL('library.json',location.href))).json();const good=new Set(rows.filter(w=>w.categories?.some(c=>c.split('/').includes('Грибы'))).map(w=>w.label));const cells=[...document.querySelectorAll('[data-maze-cell]')],n=Math.sqrt(cells.length),start=Number(document.querySelector('[data-maze-start]').dataset.mazeStart),goal=Number(document.querySelector('[data-maze-goal]').dataset.mazeGoal);const queue=[[start]],seen=new Set([start]);while(queue.length){const path=queue.shift(),at=path.at(-1);if(at===goal)return [...path,n*n];for(let b=0;b<n*n;b++)if(!seen.has(b)&&Math.abs(b%n-at%n)+Math.abs(Math.floor(b/n)-Math.floor(at/n))===1&&good.has(cells[b].ariaLabel.split(': ').slice(1).join(': '))){seen.add(b);queue.push([...path,b])}}throw Error('No rule route')})()`);
 }
 const click=async target=>{await until("![...document.querySelectorAll('[data-maze-cell]')].some(e=>e.disabled)");await evaluate(`document.querySelector('${target===size*size?'[data-maze-goal]':'[data-maze-cell="'+target+'"]'}').click()`)};
 await click((route[0]+1)%(size*size));
 assert(await evaluate("!!document.querySelector('[data-maze-cell][data-feedback=wrong]')"),'Wrong cell needs animation feedback');
 assert.equal(await evaluate("document.querySelectorAll('[data-visited=true]').length"),0,'Wrong cell moved traveller');
 await until("!document.querySelector('[data-feedback=wrong]')");
 for(const [i,target]of route.entries()){
  await click(target);
  if(i===0){assert(await evaluate("!!document.querySelector('[data-visited=true]')"),'Correct cell must turn green');if(api.screenshot)await api.screenshot('maze-'+mode+'-'+level);}
  if(target<size*size)await until("!document.querySelector('[data-maze-cell][data-feedback=correct]')");
 }
 await until("document.body.textContent.includes('Добрались до цели!')");
 return {mode,level,size,completed:true,wrongFeedback:true,pauseResume:true};
}
