import {setDifficulty,initialSettings} from './browser-game-setup.mjs';
import assert from 'node:assert/strict';
async function drag(api,from,to){
 await api.evaluate('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))');
 const point=selector=>api.evaluate("(()=>{const b=document.querySelector("+JSON.stringify(selector)+").getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()");
 const a=await point(from),b=await point(to);
 const hit=p=>api.evaluate("(()=>{const e=document.elementFromPoint("+p.x+","+p.y+");return [e?.tagName,e?.className?.toString(),e?.closest('button')?.className,e?.closest('[data-sudoku-target]')?.dataset.sudokuTarget]})()");
 console.log('Drag start, end',a,await hit(a),b,await hit(b));
 const mouse=(type,pos,buttons)=>api.cmd('Input.dispatchMouseEvent',{type,...pos,buttons,button:'left',clickCount:1});
 await mouse('mousePressed',a,1);
 for(let i=1;i<=8;i++)await mouse('mouseMoved',{x:a.x+(b.x-a.x)*i/8,y:a.y+(b.y-a.y)*i/8},1);
 console.log('Drag target',await hit(b),await api.evaluate("document.querySelector('[data-card-dragging]')?.className"));
 await mouse('mouseReleased',b,0);
}
async function chooseSample(api,label){
 const {cmd,evaluate,until}=api;
 const trigger="document.querySelector('.scene-sample .v-face-trigger')";
 await until('!!'+trigger);
 const point=await evaluate("(()=>{const e="+trigger+";e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
 await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',x:2,y:2});
 await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',...point});
 const choice="[...document.querySelectorAll('.scene-sample .v-face-menu:popover-open button')].find(e=>e.textContent==="+JSON.stringify(label)+")";
 await until('!!('+choice+')');
 await evaluate(choice+'.click()');
 await until("!document.querySelector('.scene-sample .v-face-menu:popover-open')");
}
export async function verifyWordGames(api){
 const {cmd,evaluate,until,screenshot,origin}=api;
 for(const game of ['eye','domino','odd','sudoku']){
  console.log('Checking shared setup and scene',game);
  await cmd('Page.navigate',{url:origin+'?game='+game});
  await initialSettings(api);
  assert.equal(await evaluate("document.querySelector('.v-settings').dataset.settingsGame"),game);
  await setDifficulty(api,'Сложность игры',2);
  await evaluate("document.querySelector('.v-task-search input').focus()");
  await cmd('Input.insertText',{text:'Овощи'});
  const suggestion="[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent==='Овощи')";
  await until("!!("+suggestion+")");await evaluate(suggestion+".click()");
  const play="document.querySelector('.v-settings-footer [data-size=launch]:enabled')";
  await until('!!'+play);
  if(game==='sudoku'){
   await evaluate("document.querySelector('.v-board-picker button').scrollIntoView({block:'center',behavior:'instant'})");
   const click=async expression=>{
    const point=await evaluate("(()=>{const b=("+expression+").getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()");
    for(const type of ['mousePressed','mouseReleased'])await cmd('Input.dispatchMouseEvent',{type,...point,button:'left',clickCount:1});
   };
   await click("document.querySelector('.v-board-picker .v-face-trigger')");
   await until("!!document.querySelector('.v-board-picker .v-face-menu:popover-open')");
   await click("[...document.querySelectorAll('.v-board-picker button')].find(e=>e.textContent==='3 × 3')");
   await until("document.querySelectorAll('.v-cell-grid>div').length===9");
  }
  if(game==='eye'){
   await chooseSample(api,'3 на карте');
   await until("document.querySelectorAll('.scene-sample .eye-item').length===6");
   await chooseSample(api,'Слова');
   await until("document.querySelectorAll('.scene-sample .eye-item .v-game-copy').length===6");
   await chooseSample(api,'Картинки');
   await until("document.querySelectorAll('.scene-sample .eye-item :is(.v-bounded-artwork,.v-artwork)').length===6");
  }else if(game==='domino'){
   await chooseSample(api,'Точки');
   await until("document.querySelectorAll('.bone-sample .bone i').length===9");
   await chooseSample(api,'Картинки');
   await until("document.querySelectorAll('.bone-sample :is(.v-bounded-artwork,.v-artwork)').length===4");
  }
  await until('!!'+play);
  await screenshot('setup-'+game);
  await evaluate(play+'.click()');
  if(game==='sudoku'){
   await until("!!document.querySelector('[data-play-scene=sudoku] .sudoku-choice')");
   const empty='.sudoku-cell[data-sudoku-target]';
   await drag(api,'.sudoku-choice',empty);
   await until("!!document.querySelector('.sudoku-cell.is-selected')");
   await screenshot(game);continue;
  }
  if(game==='domino'){
   await until("document.querySelectorAll('.domino-hand button').length===7");
   await drag(api,'.domino-hand button','.domino-first');
   await until("document.querySelectorAll('.domino-line .bone').length===2");
   assert.equal(await evaluate("document.querySelectorAll('.domino-end').length"),2);
   await screenshot(game);continue;
  }
  await until("document.querySelector('.word-board canvas')?.width>100&&!!document.querySelector('.word-board button')");
  await new Promise(resolve=>setTimeout(resolve,550));
  await screenshot(game);
  const words=await evaluate("[...document.querySelectorAll('.word-board button')].map(b=>b.ariaLabel)");
  if(game==='eye'){
   assert.equal(await evaluate("document.querySelectorAll('.eye-sheet').length"),2);
   assert.equal(await evaluate("document.querySelectorAll('.eye-item .v-card-skin').length"),0);
   assert.equal(words.length,6);
   assert.equal(await evaluate("getComputedStyle(document.querySelector('.eye-sheet')).borderRadius"),'50%');
   assert.equal(new Set(words).size,words.length-1);
   const correct=words.findIndex((w,i)=>words.indexOf(w)!==i);
   await evaluate("document.querySelector('.v-quick-hint').click()");
   assert.equal(await evaluate("document.querySelectorAll('.v-quick-panel:popover-open input[type=range]').length"),3);
   await evaluate("document.querySelector('.v-quick-panel:popover-open').hidePopover()");
   await evaluate("document.querySelectorAll('.word-board button')["+correct+"].click()");
   await until("document.querySelector('.v-toolbar-counters').textContent.includes('1 /')",4000);
   await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
   await new Promise(resolve=>setTimeout(resolve,550));
   await screenshot('eye-mobile');
   await cmd('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  }else assert.equal(words.length,4);
  await cmd('Page.reload');
  await until("!!document.querySelector('dialog[open] [data-restore-reset]')");
 }
 // Long riddles and their answer must stay on the same row, inside the preview.
 await cmd('Page.navigate',{url:origin+'?game=matching'});
 await initialSettings(api);
 await setDifficulty(api,'Сложность игры',2);
 await evaluate("document.querySelector('.v-task-search input').focus()");
 await cmd('Input.insertText',{text:'Загадки'});
 const riddle="[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent==='Загадки')";
 await until('!!('+riddle+')');
 await evaluate(riddle+'.click()');
 await until("!!document.querySelector('.v-sample[data-exercise=riddles] .v-game-copy-text')&&!!document.querySelector('.v-settings-footer [data-size=launch]:enabled')");
 await evaluate('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))');
 assert(await evaluate(`(()=>{
  const sample=document.querySelector('.v-sample[data-exercise=riddles]');
  const frame=sample.getBoundingClientRect();
  const [a,b]=[...sample.querySelectorAll('.v-sample-face')].map(e=>e.getBoundingClientRect());
  return b.left>a.right&&a.top>=frame.top-1&&b.bottom<=frame.bottom+1&&Math.abs(a.top+a.height/2-b.top-b.height/2)<3;
 })()`),'Riddle and answer must fit together');
 await screenshot('riddle-preview');
 await evaluate("document.querySelector('.v-settings-footer [data-size=launch]').click()");
 await until("!!document.querySelector('.v-matching-group .v-card-slot')");
 assert(await evaluate("Number(getComputedStyle(document.querySelector('.v-matching-group .v-card-slot')).opacity)>.8"));
 await screenshot('riddle-round');
}
