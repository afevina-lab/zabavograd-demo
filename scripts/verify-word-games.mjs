import {runBrowserProbe} from './browser-probe.mjs';
import assert from 'node:assert/strict';
await runBrowserProbe({},async({cmd,evaluate,until,screenshot,origin})=>{
 for(const game of ['eye','domino','odd']){
  if(game==='domino')await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await cmd('Page.navigate',{url:origin+'?game='+game});
  const play="[...document.querySelectorAll('.word-setup button:enabled')].find(b=>b.textContent.includes('Начать игру'))";
  await until('!!'+play,10000);
  await evaluate(play+'.click()');
  if(game==='domino'){
   await until("document.querySelectorAll('.domino-hand button').length===7");
   await evaluate("document.querySelector('.domino-hand button').click()");
   await until("document.querySelectorAll('.domino-line .bone').length===2");
   await screenshot(game);
   continue;
  }
  await until("document.querySelector('.word-board canvas')?.width>100",5000);
  await new Promise(resolve=>setTimeout(resolve,500));
  await until("!!document.querySelector('.word-board button')");
  await screenshot(game);
  const words=await evaluate("[...document.querySelectorAll('.word-board button')].map(b=>b.textContent)");
  console.log(game,words);
  assert.equal(words.length,{eye:8,domino:3,odd:4}[game]);
  if(game==='eye'){
   const correct=words.findIndex((w,i)=>words.indexOf(w)!==i);
   assert.ok(correct>=4);
   await evaluate("document.querySelector('.v-quick-hint').click()");
   assert.equal(await evaluate("document.querySelectorAll('.v-quick-panel:popover-open input[type=range]').length"),3);
   await evaluate("document.querySelector('.v-quick-panel:popover-open').hidePopover()");
   await evaluate("document.querySelectorAll('.word-board button')["+correct+"].click()");
   await until("document.body.innerText.includes('1 / 6')",2500);
  }
  if(game==='eye'){
   await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
   await new Promise(resolve=>setTimeout(resolve,500));
   await screenshot('eye-mobile');
  }
  await cmd('Page.reload');
  await until("!!document.querySelector('dialog[open]')",6000);
 }
});
