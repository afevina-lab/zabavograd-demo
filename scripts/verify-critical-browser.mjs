import {verifyMaze} from './maze-probe.mjs';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {runBrowserProbe} from './browser-probe.mjs';
import {verifyTaskGateways} from './task-gateways-probe.mjs';
import {verifySettingsAlbum} from './settings-album-probe.mjs';
import {createGameSetup} from './browser-game-setup.mjs';
const plan=JSON.parse(readFileSync('ci-plan.json','utf8')),theme=process.env.UI_THEME||'neutral',report=[];
assert(plan.themes.includes(theme),'Theme outside selected scope');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

// The pilot is deliberately not a seventh production game. Exercise the actual
// canvas once per viewport in a single matrix job, using real pointer input.
async function verifyPhaserPilot(api,width,height){
 const {cmd,evaluate,until,screenshot,origin}=api;
 await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 try{
  await cmd('Page.navigate',{url:origin+'?game=phaser-preview'});
  await until("!!document.querySelector('[data-phaser-pilot] canvas')");
  await sleep(900);
  const field=await evaluate("(()=>{const e=document.querySelector('[data-phaser-pilot] canvas'),r=e.getBoundingClientRect();return {left:r.left,top:r.top,width:r.width,height:r.height}})()");
  assert(field.width>40&&field.height>40&&field.left>=-1&&field.top>=-1&&field.left+field.width<=width+2&&field.top+field.height<=height+2,'Phaser canvas outside viewport');
  await screenshot('phaser-pilot-'+width);
  const layout=Array.from({length:5},(_,i)=>i+2).map(cols=>({cols,size:Math.min((field.width-36-(cols-1)*12)/cols,(field.height-36-(Math.ceil(6/cols)-1)*12)/Math.ceil(6/cols))})).sort((a,b)=>b.size-a.size)[0];
  const rows=Math.ceil(6/layout.cols),positions=Array.from({length:6},(_,i)=>{
   const row=Math.floor(i/layout.cols),col=i%layout.cols,count=Math.min(layout.cols,6-row*layout.cols);
   return {x:Math.round(field.left+field.width/2+(col-(count-1)/2)*(layout.size+12)),y:Math.round(field.top+field.height/2+(row-(rows-1)/2)*(layout.size+12))};
  });
  const click=async p=>{
   if(width<600){
    await cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});
    await cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }else{
    await cmd('Input.dispatchMouseEvent',{type:'mousePressed',x:p.x,y:p.y,button:'left',clickCount:1});
    await cmd('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x,y:p.y,button:'left',clickCount:1});
   }
   await sleep(120);
  };
  // The actual shuffled deck is unknown. Card 0 must match exactly one of
  // the other five; failed attempts close naturally rather than injecting state.
  let found=false;
  for(let i=1;i<6&&!found;i++){
   await click(positions[0]);await click(positions[i]);await sleep(650);
   found=await evaluate("document.querySelector('[aria-live=polite]')?.textContent?.includes('1/3')===true");
  }
  assert(found,'Phaser memory failed to accept a matching pair');
  assert(await evaluate("!document.querySelector('[data-phaser-pilot] .v-scene-layers')"),'Scenery must not belong to Phaser canvas host');
  await screenshot('phaser-pilot-matched-'+width);
  return {game:'phaser-preview',width,height,started:true,action:true,reducedMotion:true};
 }finally{await cmd('Emulation.setEmulatedMedia',{features:[]});}
}

await runBrowserProbe({theme,outputDirectory:'ui-smoke/critical/'+theme},async api=>{
 const {cmd,evaluate,until,screenshot}=api,setup=createGameSetup(api);
 for(const [width,height]of plan.sizes){
  await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<600});
  await cmd('Emulation.setTouchEmulationEnabled',{enabled:width<600});
  if(plan.games.includes('memory'))await verifySettingsAlbum(api);
  if(theme===plan.themes[0]&&width===plan.sizes[0][0])await verifyTaskGateways(api);
  for(const game of plan.games){
   console.log('Checking',theme,game,width,height);
   if(game==='maze'){for(const options of [{mode:'rule',level:5},{mode:'arrows',level:1},{mode:'arrows',level:3},{mode:'arrows',level:5}])report.push({game,theme,width,height,...await verifyMaze(api,options)});continue;}
   const tasks={memory:'one-many',matching:plan.phonetics?'sound-analysis':'composition',sorting:'parity',conveyor:'comparison',transformations:'speech-count'};
   await setup(game,{exerciseTask:plan.exercises?tasks[game]:undefined,captionMatching:game==='matching'&&!plan.exercises});
   await evaluate('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))');
   assert(await evaluate('document.documentElement.scrollWidth<=innerWidth+2'),'Horizontal overflow '+game+' '+width);
   await evaluate("document.querySelector('button[aria-label=Пауза]').click()");
   await until("!!document.querySelector('.overlay button[aria-label=Продолжить]')");
   assert(await evaluate("(()=>{const r=document.querySelector('.overlay .v-dialog-panel').getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1})()"),'Pause outside viewport');
   await evaluate("document.querySelector('.overlay button[aria-label=Продолжить]').click()");
   await until("!document.querySelector('.overlay')");
   if(game==='memory'){
    const pairs=await evaluate("(()=>{const m={};for(const e of document.querySelectorAll('[data-card-key]')){const k=e.dataset.cardKey;(m[k.slice(0,-2)]||=[]).push(k)}return Object.values(m).slice(0,2)})()");
    for(const pair of pairs){
     for(const key of pair){const sel='[data-card-key='+JSON.stringify(key)+']';await until('!document.querySelector('+JSON.stringify(sel)+').disabled');await evaluate('document.querySelector('+JSON.stringify(sel)+').click()');}
     await until("document.querySelectorAll('.found').length>=2");
     assert(await evaluate("[...document.querySelectorAll('.found .v-flip-inner')].every(e=>e.dataset.revealed==='true')"),'A matched pair turned back');
    }
   }else if(game==='matching'){
    await sleep(450);
    const id=await evaluate("document.querySelector('[data-match-card]').dataset.matchCard"),group=id.slice(0,-2),selector='[data-match-group='+JSON.stringify(group)+']';
    const before=await evaluate("[...document.querySelectorAll('.v-matching-bank [data-match-card]')].map(e=>({id:e.dataset.matchCard,x:e.getBoundingClientRect().x,y:e.getBoundingClientRect().y}))");
    await evaluate('document.querySelector('+JSON.stringify('[data-match-card='+JSON.stringify(id)+']')+').click()');
    await until("!!document.querySelector('[data-match-card][aria-pressed=true]')");
    await evaluate('document.querySelector('+JSON.stringify(selector+' .v-card-slot')+').click()');
    await until('!!document.querySelector('+JSON.stringify(selector+' [data-match-card]')+')');await sleep(450);
    const after=await evaluate("[...document.querySelectorAll('.v-matching-bank [data-match-card]')].map(e=>({id:e.dataset.matchCard,x:e.getBoundingClientRect().x,y:e.getBoundingClientRect().y}))");
    for(const a of after){const b=before.find(b=>b.id===a.id);assert(Math.abs(a.x-b.x)<2&&Math.abs(a.y-b.y)<2,'Remaining bank moved '+JSON.stringify({before:b,after:a}));}
   }else if(game==='sorting'){
    // The full probe uses parity. Select the correct group from the actual
    // displayed mathematical value rather than guessing and racing feedback.
    const card=await evaluate("(()=>{const e=document.querySelector('.v-sorting-bank [data-motion-id]');return {id:e.dataset.motionId,label:e.getAttribute('aria-label'),text:e.textContent.trim()}})()");
    const targets=await evaluate("[...document.querySelectorAll('.v-sort-target')].map(e=>e.textContent.trim())");
    const selector='.v-sorting-bank [data-motion-id='+JSON.stringify(card.id)+']';
    const value=Number(card.text||card.label);
    const parity=Number.isFinite(value)?targets.findIndex(t=>value%2===0?/^ч[ёе]т/i.test(t):/^неч[ёе]т/i.test(t)):-1;
    const order=parity>=0?[parity]:targets.map((_,i)=>i);
    const placed='[data-sort-group] [data-motion-id='+JSON.stringify(card.id)+']';
    for(const target of order){
     await until('!!document.querySelector('+JSON.stringify(selector)+')&&!document.querySelector('+JSON.stringify(selector)+').disabled&&!document.querySelector('+JSON.stringify(selector)+').matches("[data-feedback=wrong]")');
     await evaluate('document.querySelector('+JSON.stringify(selector)+').click()');
     await until('document.querySelector('+JSON.stringify(selector)+')?.getAttribute("aria-pressed")==="true"');
     await until("!document.querySelectorAll('.v-sort-target')["+target+"].disabled");
     await evaluate("document.querySelectorAll('.v-sort-target')["+target+"].click()");
     await until('!!document.querySelector('+JSON.stringify(placed)+')||document.querySelector('+JSON.stringify(selector)+')?.dataset.feedback==="wrong"');
     if(await evaluate('!!document.querySelector('+JSON.stringify(placed)+')'))break;
    }
    assert(await evaluate('!!document.querySelector('+JSON.stringify(placed)+')'),'Valid placement not accepted '+JSON.stringify({card,targets,order}));
   }else if(game==='conveyor'){
    await until("!!document.querySelector('.conveyor-card.is-current')&&!document.querySelector('.conveyor-answer .answer-yes').disabled");
    const text=await evaluate("document.querySelector('.conveyor-card.is-current').textContent.trim()");
    const m=text.match(/(\d+)\s*([<=>])\s*(\d+)/),yes=m?(m[2]==='<'?+m[1]<+m[3]:m[2]==='>'?+m[1]>+m[3]:+m[1]===+m[3]):true;
    await evaluate("document.querySelector('.conveyor-answer .answer-"+(yes?'yes':'no')+"').click()");
    await until("!!document.querySelector('.conveyor-card[data-feedback=correct]')");
   }else if(game==='transformations'){
    assert(await evaluate("!!document.querySelector('.v-transformation-chamber')"),'Transformation backdrop is missing');
    await evaluate("document.querySelector('.transformation-actions button[aria-label^=Показать]').click()");
    await until("document.body.textContent.includes('Следующее задание через 3 секунды')");
    if(theme===plan.themes[0]&&width===plan.sizes[0][0]){
     await evaluate("document.querySelector('button[aria-label=Пауза]').click()");
     const status=await evaluate("document.querySelector('.v-toolbar-counters').textContent");await sleep(3100);
     assert.equal(await evaluate("document.querySelector('.v-toolbar-counters').textContent"),status,'Paused step advanced');
     await evaluate("document.querySelector('.overlay button[aria-label=Продолжить]').click()");
    }
    await until("!!document.querySelector('.transformation-actions button[aria-label^=Показать]')",8000);
    assert(await evaluate("document.querySelector('.v-toolbar-counters').textContent.includes('2 /')"),'Automatic transition did not reach step 2');
    if(plan.exercises)assert.equal(await evaluate("document.querySelectorAll('.exercise-quantity>div').length"),2,'Double transition');
   }
   await sleep(120);
   assert(await evaluate("(()=>{const host=document.createElement('div');host.className='v-stack';host.style.cssText='position:absolute;visibility:hidden;width:200px';host.innerHTML='<div style=\"height:10px;--v-space-after:12px\"></div><div style=\"height:10px;--v-space-before:20px\"></div>';document.querySelector('.v-root').append(host);const [a,b]=host.children;const gap=b.getBoundingClientRect().top-a.getBoundingClientRect().bottom;host.remove();return Math.abs(gap-20)<1})()"),'Adjacent spacing must collapse to maximum');
   assert(await evaluate("[...document.querySelectorAll('.v-card[data-surface=programmatic]:not([data-card-key]),.v-card-surface[data-surface=programmatic],.v-flip-front[data-surface=programmatic]')].every(e=>getComputedStyle(e).backgroundImage.indexOf('.webp')===-1)"),'Narrow text uses programmatic surfaces');

   assert(await evaluate("[...document.querySelectorAll('.v-game-copy')].filter(e=>e.getBoundingClientRect().width>0).every(e=>{const t=e.firstElementChild;return t&&t.scrollWidth<=e.clientWidth+2&&t.scrollHeight<=e.clientHeight+2})"),'Game text does not fit '+game);
   assert(await evaluate("[...document.querySelectorAll('.v-card[data-surface=programmatic],.v-card-surface[data-surface=programmatic]')].every(e=>{const r=e.getBoundingClientRect();return r.width/r.height>1.6})"),'Programmatic skin on a square card');
   if(game==='memory'){assert(await evaluate("[...document.querySelectorAll('.v-flip-front')].every(e=>e.dataset.surface==='picture'&&getComputedStyle(e,'::before').borderImageSource.includes('.webp'))"),'Memory uses themed nine-slice fronts');assert(await evaluate("[...document.querySelectorAll('.v-flip-back')].every(e=>parseFloat(getComputedStyle(e).webkitTextStrokeWidth)>0&&parseFloat(getComputedStyle(e.querySelector('.v-game-copy-text')).fontSize)>e.clientWidth*.4)"),'Back labels are adaptive and outlined');}
   if(game==='memory')assert(await evaluate("getComputedStyle(document.querySelector('.v-scene-camera')).backgroundImage==='none'&&getComputedStyle(document.querySelector('.zg-memory-stage')).backgroundImage!=='none'&&!document.querySelector('.v-scene-camera .v-scene-layers')"),'Background and scenery must stay outside the optical camera');
   if(width===plan.sizes[0][0])await screenshot(game);
   report.push({game,theme,width,height,started:true,pauseResume:true,action:true});
  }
  if(theme===plan.themes[0]&&plan.games.includes('memory'))report.push(await verifyPhaserPilot(api,width,height));
 }
});
writeFileSync('ui-smoke/critical/'+theme+'/report.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({theme,scenarios:report.length,actualActions:true}));
