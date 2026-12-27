import assert from 'node:assert/strict';
import {createGameSetup} from './browser-game-setup.mjs';
export async function verifyMaze(api,{mode='rule',level=3}={}){
 const {evaluate,until}=api;
 const timed=mode==='rule';
 await createGameSetup(api)('maze',{mazeMode:mode,mazeLevel:level,timed});
 await until("document.querySelectorAll('[data-maze-cell]').length>0");
 const count=await evaluate("document.querySelectorAll('[data-maze-cell]').length"),ranges=[[12,12],[16,16],[24,24],[25,25],[45,45]];
 assert(count>=ranges[level-1][0]&&count<=ranges[level-1][1],'Maze cell count must match selected difficulty');
 const shortSide=await evaluate("Math.min(new Set([...document.querySelectorAll('[data-maze-cell]')].map(e=>e.getBoundingClientRect().top)).size,new Set([...document.querySelectorAll('[data-maze-cell]')].map(e=>e.getBoundingClientRect().left)).size)");assert(shortSide>=(level===1?3:4),'Maze short side does not match difficulty');
 assert(await evaluate("document.documentElement.scrollWidth<=innerWidth+2"),'Maze overflows viewport');
 assert(await evaluate("[...document.querySelectorAll('[data-maze-cell]')].every(e=>e.offsetWidth>=44)"),'Maze cells must remain usable');
 const timer="Number(document.querySelector('.toolbar-timer')?.dateTime.match(/^PT(\\d+)S$/)?.[1])";
 await evaluate("document.querySelector('button[aria-label=Пауза]').click()");await until("!!document.querySelector('.overlay button[aria-label=Продолжить]')");
 const remaining=timed?await evaluate(timer):undefined;
 if(timed){
  assert(remaining>0,'Expected a running maze countdown before pause');
  await new Promise(resolve=>setTimeout(resolve,1150));
  assert.equal(await evaluate(timer),remaining,'Maze countdown must stop during pause');
 }
 await evaluate("document.querySelector('.overlay button[aria-label=Продолжить]').click()");await until("!document.querySelector('.overlay')");
 if(timed)await until(timer+'<'+remaining);
 const commands=mode==='arrows'?await evaluate("[...document.querySelectorAll('[data-command-target]')].map(e=>Number(e.dataset.commandTarget))"):[];
 if(mode==='arrows'){assert(commands.length>0,'Arrow route must be displayed');assert.equal(commands.at(-1),count-1,'Route must finish at opposite corner');}
 const cells=await evaluate("(()=>{const grid=document.querySelector('.v-maze-grid').getBoundingClientRect();return [...document.querySelectorAll('[data-maze-cell]')].map(e=>{const b=e.getBoundingClientRect();return {i:Number(e.dataset.mazeCell),r:Number(e.dataset.mazeRow),c:Number(e.dataset.mazeColumn),label:e.getAttribute('aria-label')?.split(': ').slice(1).join(': '),aligned:Math.abs(b.left-grid.left-Number(e.dataset.mazeColumn)*(b.width+2))<2&&Math.abs(b.top-grid.top-Number(e.dataset.mazeRow)*(b.height+2))<2&&b.right<=grid.right+2&&b.bottom<=grid.bottom+2}})})()");
 assert(cells.every(cell=>cell.aligned),'Rendered maze cells must match their logical positions and stay inside the field');
 const geometry=()=>evaluate("(()=>{const r=document.querySelector('.v-maze-grid').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()");
 const before=await geometry();
 const assertStable=async()=>{const after=await geometry();assert(after.every((v,i)=>Math.abs(v-before[i])<2),'Maze grid moved after an answer '+JSON.stringify({before,after}));};
 const targetForMistake=mode==='rule'?count-1:cells.find(x=>x.i!==0&&x.i!==commands[0])?.i;
 assert.notEqual(targetForMistake,undefined,'An incorrect choice must be available');
 await evaluate(`(()=>{
  document.querySelector('[data-maze-cell="${targetForMistake}"]').click();
  if(${timed})document.querySelector('button[aria-label=Пауза]').click();
 })()`);
 assert(await evaluate("!!document.querySelector('[data-maze-cell][data-feedback=wrong]')"),'Wrong cell needs animation feedback');
 assert.equal(await evaluate("document.querySelectorAll('[data-visited=true]').length"),1,'Wrong cell moved traveller');
 if(timed){
  const resume="document.querySelector('.overlay button[aria-label=Продолжить]')";
  await until('!!'+resume);
  await new Promise(resolve=>setTimeout(resolve,750));
  assert(await evaluate("!!document.querySelector('[data-feedback=wrong]')"),'Pause must preserve the maze feedback phase');
  await evaluate(resume+'.click()');
 }
 await until("!document.querySelector('[data-feedback=wrong]')");
 if(mode==='arrows'){
  for(const [i,target]of commands.entries()){
   await evaluate(`document.querySelector('[data-maze-cell="${target}"]').click()`);
   if(i===0)await assertStable();if(i===0)assert(await evaluate("document.querySelectorAll('[data-visited=true]').length>=2"),'Correct cell must turn green');
   await until("!document.querySelector('[data-feedback=correct]')");
  }
 }else{
  const good=new Set(await evaluate("(async()=>{const rows=await(await fetch(new URL('library.json',location.href))).json();return rows.filter(w=>w.categories?.some(c=>c.split('/').includes('Грибы'))).map(w=>w.label)})()"));
  const route=await (async()=>{const queue=[[0]],seen=new Set([0]);while(queue.length){const path=queue.shift(),at=cells.find(x=>x.i===path.at(-1));if(path.at(-1)===count-1)return path;for(const cell of cells)if(!seen.has(cell.i)&&good.has(cell.label)&&Math.abs(cell.r-at.r)+Math.abs(cell.c-at.c)===1){seen.add(cell.i);queue.push([...path,cell.i])}}throw Error('No rule route')})();
  for(const [i,target]of route.entries()){
   if(!i)continue;await evaluate(`document.querySelector('[data-maze-cell="${target}"]').click()`);
   if(i===1)await assertStable();if(i===1)assert(await evaluate("document.querySelectorAll('[data-visited=true]').length>=2"),'Correct cell must turn green');
   await until("!document.querySelector('[data-feedback=correct]')");
  }
 }
 assert(await evaluate("!!document.querySelector('.v-maze-arrival')&&!document.querySelector('.overlay.result')"),'Arrival must precede the result dialog');
 const hasResult="document.body.textContent.includes('Добрались до цели!')";
 if(timed){
  // Let most of the arrival animation run before pausing. Resuming must
  // finish the remaining time rather than start another full delay.
  const arrival="document.querySelector('.v-maze-arrival')";
  await until(arrival+".getAnimations().some(animation=>animation.currentTime>=1200)");
  await evaluate("document.querySelector('button[aria-label=Пауза]').click()");
  const resume="document.querySelector('.overlay button[aria-label=Продолжить]')";
  await until('!!'+resume);
  const position=arrival+".getAnimations()[0]?.currentTime";
  const pausedPosition=await until(`(()=>{
   const animation=${arrival}.getAnimations()[0];
   // Chromium can report "paused" while the pause task is still pending.
   return animation?.playState==='paused'&&!animation.pending?animation.currentTime:null;
  })()`);
  await new Promise(resolve=>setTimeout(resolve,2300));
  assert.equal(await evaluate(position),pausedPosition,'Arrival animation must stay paused');
  assert(!await evaluate(hasResult),'The result must wait while arrival is paused');
  await evaluate(resume+'.click()');
  await until(hasResult,2000);
 }else await until(hasResult);
 if(mode==='rule'){
  await evaluate("document.querySelector('.overlay button[aria-label=Настройки]').click()");
  await until("!!document.querySelector('.v-settings-footer')");
  await until("!![...document.querySelectorAll('.v-settings-footer button')].find(e=>e.textContent.startsWith('Начать')&&!e.disabled)");
  assert(await evaluate("!document.querySelector('.v-task-catalog')"),'Returning to settings must restore the task editor');
  await evaluate("[...document.querySelectorAll('.v-settings-footer button')].find(e=>e.textContent.startsWith('Начать')&&!e.disabled).click()");
  await until("document.querySelectorAll('[data-maze-cell]').length==="+count);
 }
 return {mode,level,cells:count,completed:true,wrongFeedback:true,pauseResume:true,arrivalBeforeResult:true};
}
