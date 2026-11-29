import assert from 'node:assert/strict';
import {runBrowserProbe} from './browser-probe.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const themes=process.env.ROADMAP_ALL_THEMES?['neutral','forest','space','children-room']:['neutral'];
for(const theme of themes)await runBrowserProbe({theme,outputDirectory:'ui-smoke/roadmap/'+theme},async({cmd,evaluate,until,screenshot,origin,themeIndex})=>{
 const choose=async(label,value)=>{await evaluate(`(()=>{const e=document.querySelector('select[aria-label="${label}"]');if(!e)throw Error('Missing ${label}');e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('change',{bubbles:true}))})()`);await sleep(150)};
 const load=async(game,width=1440,height=900)=>{console.log('Loading',game,width);await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await cmd('Page.navigate',{url:origin+'?game='+game});await until(`!!document.querySelector('input[aria-label="Поиск задачи"]')&&document.querySelectorAll('.v-theme-choice button').length===4`);await evaluate(`document.querySelectorAll('.v-theme-choice button')[${themeIndex}].click()`)};
 const start=async()=>{await until(`!!document.querySelector('.v-settings-footer>button:not(:disabled)')`);await evaluate(`document.querySelector('.v-settings-footer>button:not(:disabled)').click()`);await until(`!!document.querySelector('.app.game-active')||!!document.querySelector('[aria-label^=\"Разделить игру на \"]')`);if(await evaluate(`!!document.querySelector('[aria-label^=\"Разделить игру на \"]')`))await evaluate(`document.querySelector('[aria-label^=\"Разделить игру на \"] .v-button--secondary').click()`);await until(`!!document.querySelector('.app.game-active')`)};
 const exercise=async(task)=>{console.log('Selecting',task);await choose('Учебная задача','exercise');await until(`[...document.querySelectorAll('select[aria-label="Упражнение"] option')].some(e=>e.value===${JSON.stringify(task)})`);await choose('Упражнение',task)};
 for(const [width,height]of [[1440,900],[1024,768],[390,844]]){
  await load('memory',width,height);await exercise('one-many');await start();await until(`document.querySelectorAll('[data-card-key]').length>=6`);await sleep(1000);
  const keys=await evaluate(`(()=>{const a=[...document.querySelectorAll('[data-card-key]')];return a.map(e=>e.dataset.cardKey)})()`);
  const bases=[...new Set(keys.map(k=>k.slice(0,-2)))];
  for(const base of bases.slice(0,2)){
   const pair=keys.filter(k=>k.slice(0,-2)===base);assert.equal(pair.length,2);
   for(const k of pair){await evaluate(`document.querySelector('[data-card-key='+CSS.escape(${JSON.stringify(k)})+']').click()`);await sleep(80)}
   await until(`document.querySelectorAll('.found').length>=${2*(bases.indexOf(base)+1)}`);
   assert(await evaluate(`Array.from(document.querySelectorAll('.found .v-flip-inner')).every(e=>e.dataset.revealed==='true')`));
   await sleep(350);await screenshot('memory-'+width+'-'+bases.indexOf(base));
   const device=await evaluate(`document.querySelector('.found').dataset.matchDevice`);assert.equal(device,width<=600?'phone':'desktop');
   if(width>600){const c=await evaluate(`(()=>{const e=document.querySelector('.v-scene-camera');return {zoom:e.dataset.zooming,scale:+e.style.getPropertyValue('--zg-camera-scale')}})()`);assert.equal(c.zoom,'true');assert(c.scale>0);}
   await sleep(1600);
  }
 }
 for(const [width,height]of [[1440,900],[1024,768],[390,844]])for(const mode of ['word-image','image-word']){
  await load('matching',width,height);
  await evaluate(`(()=>{const e=document.querySelector('input[aria-label="Поиск задачи"]');e.focus()})()`);await cmd('Input.insertText',{text:'грибы'});
  await until(`[...document.querySelectorAll('.v-task-suggestions button')].some(e=>e.querySelector('strong').textContent==='Грибы')`);
  await evaluate(`[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong').textContent==='Грибы').click()`);
  await choose('Режим карточек',mode);await start();await until(`document.querySelectorAll('[data-match-card]').length>1`);await sleep(400);
  const id=await evaluate(`document.querySelector('[data-match-card]').dataset.matchCard`),group=id.slice(0,-2);
  const before=await evaluate(`[...document.querySelectorAll('.v-matching-bank [data-match-card]')].map(e=>({id:e.dataset.matchCard,r:e.getBoundingClientRect().toJSON()}))`);
  await evaluate(`document.querySelector('[data-match-card='+CSS.escape(${JSON.stringify(id)})+']').click()`);
  await evaluate(`document.querySelector('[data-match-group='+CSS.escape(${JSON.stringify(group)})+'] .v-card-slot').click()`);
  await until(`!!document.querySelector('[data-match-group='+CSS.escape(${JSON.stringify(group)})+'] [data-match-card]')`);await sleep(500);
  const after=await evaluate(`[...document.querySelectorAll('.v-matching-bank [data-match-card]')].map(e=>({id:e.dataset.matchCard,r:e.getBoundingClientRect().toJSON()}))`);
  for(const a of after){const b=before.find(b=>b.id===a.id);assert(Math.abs(a.r.x-b.r.x)<2&&Math.abs(a.r.y-b.r.y)<2,'Remaining bank cards must not jump');}
  const geometry=await evaluate(`(()=>{const g=document.querySelector('[data-match-group='+CSS.escape(${JSON.stringify(group)})+']'),a=g.querySelector('.matching-anchor').getBoundingClientRect(),b=g.querySelector('[data-match-card]').getBoundingClientRect();return {a:a.toJSON(),b:b.toJSON()}})()`);
  assert(await evaluate(`[...document.querySelectorAll('.matching-caption-pair .v-bounded-artwork')].every(e=>e.clientWidth>15&&e.clientHeight>15)`),'Picture content must stay visible on phones');
  assert(geometry.a.bottom<=geometry.b.top+1,'Caption position preserves source direction');
  assert((mode==='word-image'?geometry.a:geometry.b).height<=42,'Placed word becomes compact');await screenshot('caption-'+mode+'-'+width);
 }
 await load('transformations');await exercise('speech-count');
 assert.equal(await evaluate(`!!document.querySelector('button[aria-label="Увеличить: Количество раундов"]')`),false);
 await start();await until(`!!document.querySelector('.exercise-quantity')`);
 await evaluate(`document.querySelector('button[aria-label="Показать превращение"]').click()`);await until(`document.body.textContent.includes('Следующее задание через 5 секунд')`);
 const first=await evaluate(`document.querySelector('.toolbar-status,.v-toolbar-status')?.textContent||document.querySelector('.v-toolbar')?.textContent`);
 await sleep(900);await evaluate(`document.querySelector('button[aria-label="Пауза"]').click()`);await sleep(5300);
 assert(await evaluate(`document.body.textContent.includes('Следующее задание через 5 секунд')`),'Pause must preserve the answer step');
 await evaluate(`document.querySelector('button[aria-label="Продолжить"]').click()`);await sleep(1000);assert(await evaluate(`document.body.textContent.includes('Следующее задание через 5 секунд')`));
 await until(`!!document.querySelector('button[aria-label="Показать превращение"]')`,7000);await sleep(500);
 assert.equal(await evaluate(`document.querySelectorAll('.exercise-quantity>div').length`),2,'Exactly one advance');await screenshot('transformation-next');
 await load('matching');await exercise('sound-analysis');await choose('Уровень','school');console.log('Starting school');await start();console.log('Started school');await until(`!!document.querySelector('.exercise-schema')`);await screenshot('sound-analysis');
 assert(await evaluate(`document.querySelectorAll('[data-match-card]').length>=2`));
 await load('conveyor');await exercise('comparison');assert.equal(await evaluate(`!!document.querySelector('button[aria-label="Увеличить: Количество раундов"]')`),false);await start();await until(`!!document.querySelector('.exercise-comparison')`);await screenshot('comparison');
 console.log('Roadmap browser passed:',theme);
});
