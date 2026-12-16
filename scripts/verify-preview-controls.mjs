import assert from 'node:assert/strict';
import {runBrowserProbe} from './browser-probe.mjs';
import {createGameSetup} from './browser-game-setup.mjs';
await runBrowserProbe({},async api=>{
 const {cmd,evaluate,until,screenshot}=api;
 await createGameSetup({...api,themeIndex:1})('memory',{previewOnly:true});
 const menu='.v-face-menu:popover-open';
 const face=n=>'.v-sample .v-card-surface:nth-child('+n+') .v-face-trigger';
 const geometry=()=>evaluate("(()=>{const e=document.querySelector('.v-sample-stage');return [document.querySelector('.v-sample-editor').open,e.offsetTop,e.offsetHeight]})()");
 const point=selector=>evaluate("(()=>{const r=document.querySelector("+JSON.stringify(selector)+").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
 async function move(selector){await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',...await point(selector)})}
 async function hit(selector,touch=false){
  const p=await point(selector);
  if(touch){
   await cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});
   await cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else for(const type of ['mouseMoved','mousePressed','mouseReleased'])await cmd('Input.dispatchMouseEvent',{type,...p,button:'left',clickCount:1});
 }
 const before=await geometry();
 assert.equal(before[0],false);
 await hit(face(2));
 await until("!!document.querySelector('.v-face-menu:popover-open')");
 assert.deepEqual(await geometry(),before);
 await cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
 await cmd('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
 await until("!document.querySelector('.v-face-menu:popover-open')");
 assert.deepEqual(await geometry(),before);
 for(const [n,opt] of [[1,2],[2,3],[3,3]]){
  await move(face(n));
  await until("document.querySelectorAll('.v-face-menu:popover-open').length===1 && document.querySelectorAll('.v-face-trigger')["+(n-1)+"].getAttribute('aria-expanded')==='true'");
  assert.deepEqual(await geometry(),before);
  await screenshot('hover'+n);
  await hit(menu+' button:nth-of-type('+opt+')');
  await until("!document.querySelector('.v-face-menu:popover-open')");
  assert.deepEqual(await geometry(),before);
 }
 await until("!!document.querySelector('.v-sample-back .v-back-shape > svg') && !!document.querySelector('.v-sample-caption[aria-pressed=true]')");
 const words=()=>evaluate("Array.from(document.querySelectorAll('.v-word-chip'),e=>e.innerText)");
 const removed=(await words())[0];
 await move('.v-word-chip');
 await until("getComputedStyle(document.querySelector('.v-chip-remove')).opacity==='1'");
 await screenshot('delete-hover');
 await hit('.v-chip-remove');
 await until("!!document.querySelector('.v-word-chip')&&!Array.from(document.querySelectorAll('.v-word-chip'),e=>e.innerText).includes("+JSON.stringify(removed)+")");
 await screenshot('removed-real');
 await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await cmd('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 await evaluate("document.querySelector('.v-sample-stage').scrollIntoView({block:'center'})");
 await hit(face(3),true);
 await until("!!document.querySelector('.v-face-menu:popover-open')");
 await screenshot('mobile-popup',{quietMs:300});
 const gap=await evaluate("(()=>{const a=document.querySelector('.v-sample-back').getBoundingClientRect(),b=document.querySelector('.v-face-menu:popover-open').getBoundingClientRect();return Math.min(Math.abs(a.top-b.bottom),Math.abs(a.bottom-b.top))})()");
 assert(gap<24,'Mobile popup detached from preview: '+gap);
 await hit(menu+' button:nth-of-type(2)',true);
 await until("!!document.querySelector('.v-sample-back > svg.v-card-skin.v-back-color')");
 assert.equal((await geometry())[0],false);
 await evaluate("document.querySelector('[data-size=launch]').click()");
 await until("!!document.querySelector('.v-flip-back > svg.v-card-skin.v-back-color')");
 assert(!await evaluate("Array.from(document.querySelectorAll('.v-flip-front img'),e=>e.alt).includes("+JSON.stringify(removed)+")"));
 // The stressed vowel stays fixed when changing the paired material by touch.
 await createGameSetup({...api,themeIndex:4})('memory',{previewOnly:true});
 await evaluate("document.querySelector('input[aria-label=\"Поиск задачи\"]').focus()");
 await cmd('Input.insertText',{text:'Ударный гласный'});
 await until("[...document.querySelectorAll('.v-task-suggestions button')].some(e=>e.innerText.includes('Ударный гласный'))");
 await evaluate("[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.innerText.includes('Ударный гласный')).click()");
 await until("document.querySelectorAll('.v-sample-face [data-task=stressed-vowel]').length===2");
 await evaluate("document.querySelector('.v-sample-stage').scrollIntoView({block:'center'})");
 await hit(face(2),true);
 await until("!!document.querySelector('.v-face-menu:popover-open')");
 assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('.v-face-menu:popover-open button'),b=>b.textContent)"),['Слово','Картинка']);
 await hit(menu+' button:first-of-type',true);
 await until("!!document.querySelector('.v-sample-face:nth-child(2) .exercise-face')?.textContent");
 assert.match(await evaluate("document.querySelector('.v-sample-face .exercise-face').textContent"),/^\[.\]$/u);
 console.log('Preview controls passed');
});
