import {setDifficulty,initialSettings} from './browser-game-setup.mjs';
import assert from 'node:assert/strict';
async function drag(api,from,to){
 const point=selector=>api.evaluate("(()=>{const b=document.querySelector("+JSON.stringify(selector)+").getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()");
 const a=await point(from),b=await point(to);
 const mouse=(type,pos,buttons)=>api.cmd('Input.dispatchMouseEvent',{type,...pos,buttons,button:'left',clickCount:1});
 await mouse('mousePressed',a,1);
 for(let i=1;i<=8;i++)await mouse('mouseMoved',{x:a.x+(b.x-a.x)*i/8,y:a.y+(b.y-a.y)*i/8},1);
 await mouse('mouseReleased',b,0);
}
export async function verifyWordGames(api){
 const {cmd,evaluate,until,screenshot,origin}=api;
 for(const game of ['eye','domino','odd','sudoku']){
  console.log('Checking shared setup and scene',game);
  await cmd('Page.navigate',{url:origin+'?game='+game});
  await initialSettings(api);
  assert.equal(await evaluate("document.querySelector('.v-settings').dataset.settingsGame"),game);
  if(game!=='sudoku')await setDifficulty(api,'Сложность игры',2);
  await evaluate("document.querySelector('.v-task-search input').focus()");
  await cmd('Input.insertText',{text:'Овощи'});
  const suggestion="[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent==='Овощи')";
  await until("!!("+suggestion+")");await evaluate(suggestion+".click()");
  const play="document.querySelector('.v-settings-footer [data-size=launch]:enabled')";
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
   assert.ok(words.length>=6&&words.length<=16);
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
}
