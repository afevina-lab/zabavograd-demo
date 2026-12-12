import assert from 'node:assert/strict';
// Shared real-UI setup for CI probes; no application state injection.
export async function openAlbumTab({evaluate},name){await evaluate('[...document.querySelectorAll(\'[role=tab]\')].find(e=>e.textContent==='+JSON.stringify(name)+')?.click()');await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');}
export async function setThemeChoice(api,index){const before=await api.evaluate("document.querySelector('[role=tab][aria-selected=true]')?.textContent");if(await api.evaluate("[...document.querySelectorAll('[role=tab]')].some(e=>e.textContent==='Оформление')"))await openAlbumTab(api,'Оформление');await api.evaluate("document.querySelectorAll('.v-theme-choice button')["+index+"]?.click()");if(before)await openAlbumTab(api,before);}
export async function setDifficulty(api,label,level){const before=await api.evaluate("document.querySelector('[role=tab][aria-selected=true]')?.textContent");if(await api.evaluate("[...document.querySelectorAll('[role=tab]')].some(e=>e.textContent==='Предпросмотр')"))await openAlbumTab(api,'Предпросмотр');await api.evaluate('document.querySelector('+JSON.stringify('input[aria-label="'+label+'"]')+').focus()');for(const key of ['Home',...Array(level-1).fill('ArrowRight')]){await api.cmd('Input.dispatchKeyEvent',{type:'keyDown',key});await api.cmd('Input.dispatchKeyEvent',{type:'keyUp',key});}if(before)await openAlbumTab(api,before);}
export function createGameSetup({cmd,evaluate,until,origin,themeIndex,screenshot}){
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function pickTask(title){await evaluate("document.querySelector('input[aria-label=\"Поиск задачи\"]').focus()");await cmd('Input.insertText',{text:title});await until("[...document.querySelectorAll('.v-task-suggestions button')].some(e=>e.querySelector('strong')?.textContent==="+JSON.stringify(title)+")");await evaluate("[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent==="+JSON.stringify(title)+").click()");await sleep(100)}
async function choose(selector,value){await evaluate("(()=>{const e=document.querySelector("+JSON.stringify(selector)+");if(!e)throw Error('Missing select');e.value="+JSON.stringify(value)+";e.dispatchEvent(new Event('change',{bubbles:true}))})()");await sleep(100)}
async function setup(game,{timed=false,rounds=1,lives=5,maxMaterial=false,exerciseTask,captionMatching=false,mazeMode='rule',mazeLevel=3}={}){
 await cmd('Page.navigate',{url:origin+'?game='+game});await until("!!document.querySelector('.v-task-tile')");
 await setThemeChoice({cmd,evaluate},themeIndex);
 assert(await evaluate("!!document.querySelector('.v-task-catalog')"),'Menu must start at task catalog');
 assert(await evaluate("[...document.querySelectorAll('.v-task-tile')].every(e=>e.querySelector('img,svg image'))"),'Every task category needs a library picture');
 if(screenshot)await screenshot('menu-'+game+'-'+await evaluate('innerWidth'));
 if(await evaluate("[...document.querySelectorAll('[role=tab]')].some(e=>e.textContent==='Предпросмотр')"))await openAlbumTab({evaluate},'Предпросмотр');
 assert.equal(await evaluate("document.querySelectorAll('.v-difficulty.is-required').length"),game==='maze'?0:1);
 assert.deepEqual(await evaluate("(()=>{const e=document.querySelector('input[aria-label=\"Сложность материала\"]');return [e.value,e.max]})()"),['6','6']);
 await setDifficulty({cmd,evaluate},'Сложность материала',3);
 assert.equal(await evaluate("document.querySelector('input[aria-label=\"Сложность материала\"]').value"),'3');
 assert.equal(await evaluate("document.querySelectorAll('.v-difficulty.is-required').length"),game==='maze'?0:1,'Game difficulty remains the only required selection');
 if(game!=='maze')await setDifficulty({cmd,evaluate},'Сложность игры',3);await openAlbumTab({evaluate},'Материал');await evaluate("document.querySelector('input[aria-label=\"Поиск задачи\"]').focus()");const setupTask=game==='sorting'?'Чётные и нечётные':'Грибы';await cmd('Input.insertText',{text:setupTask});await until("[...document.querySelectorAll('.v-task-suggestions button')].some(e=>e.querySelector('strong')?.textContent==="+JSON.stringify(setupTask)+")");await evaluate("[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent==="+JSON.stringify(setupTask)+").click()");
 assert.equal(await evaluate("document.querySelectorAll('.v-difficulty.is-required').length"),0);
 if(!exerciseTask&&!captionMatching&&['memory','conveyor','transformations'].includes(game)){
 await evaluate("document.querySelector('input[aria-label=\"Поиск задачи\"]').focus()");await cmd('Input.insertText',{text:'грибы'});await until("[...document.querySelectorAll('.v-task-suggestions button')].some(e=>e.querySelector('strong')?.textContent==='Грибы')");await evaluate("[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent==='Грибы').click()");
 }
 if(game==='matching'&&!exerciseTask&&!captionMatching)await pickTask('Арифметические действия');
 if(exerciseTask&&game!=='sorting'){const titles={'one-many':'Один — много','sound-analysis':'Звуковой анализ',composition:'Состав числа',comparison:'Больше — меньше — равно','speech-count':'Посчитай'};await pickTask(titles[exerciseTask]);}
 if(exerciseTask&&game==='sorting')await pickTask('Чётные и нечётные');
 if(captionMatching){
 await evaluate("document.querySelector('input[aria-label=\"Поиск задачи\"]').focus()");await cmd('Input.insertText',{text:'грибы'});
 await until("[...document.querySelectorAll('.v-task-suggestions button')].some(e=>e.querySelector('strong')?.textContent==='Грибы')");
 await evaluate("[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent==='Грибы').click()");
 await evaluate("[...document.querySelectorAll('[role=tab]')].find(e=>e.textContent==='Задание')?.click()");await choose('select[aria-label="Режим карточек"]','word-image');}
 await evaluate("[...document.querySelectorAll('[role=tab]')].find(e=>e.textContent==='Задание')?.click()");
 if(game==='maze'){await choose('select[aria-label="Режим лабиринта"]',mazeMode);await choose('select[aria-label="Размер поля"]',['4x3','4x4','7x4','5x5','9x5'][mazeLevel-1]);}
 if(maxMaterial&&game==='sorting')await evaluate("(()=>{for(const e of document.querySelectorAll('select')){if([...e.options].some(o=>o.value==='all')){e.value='all';e.dispatchEvent(new Event('change',{bubbles:true}));}if([...e.options].some(o=>o.value==='finish')){e.value='finish';e.dispatchEvent(new Event('change',{bubbles:true}));}}})()");
 if(maxMaterial)await evaluate("(async()=>{for(const q of document.querySelectorAll('.v-quantity')){if(!/^(Количество пар|Количество групп|Элементов)$/.test(q.querySelector('label')?.textContent||''))continue;for(let n=0;n<40;n++){const plus=q.querySelector('button[aria-label^=Увеличить]');if(!plus||plus.disabled)break;plus.click();await new Promise(r=>setTimeout(r,10));}}})()");
 await evaluate("[...document.querySelectorAll('[role=tab]')].find(e=>e.textContent==='Правила')?.click()");
 await evaluate("(()=>{const d=document.querySelector('.challenge');const label=[...d.querySelectorAll('label')].find(e=>e.textContent==='Жизни');const e=label.querySelector('input');if(!e.checked)e.click()})()");
 for(let value=5;value<lives;value++)await evaluate("document.querySelector('button[aria-label=\"Увеличить: Количество жизней\"]').click()");
 if(timed)await evaluate("(()=>{const d=document.querySelector('.challenge');const label=[...d.querySelectorAll('label')].find(e=>e.textContent.startsWith('На время'));if(!label)throw Error('Missing timer toggle');const e=label.querySelector('input');if(!e.checked)e.click()})()");
 for(let round=1;round<rounds;round++)await evaluate("document.querySelector('button[aria-label=\"Увеличить: Количество раундов\"]').click()");
 try{await until("!![...document.querySelectorAll(':is(.v-settings-footer,.setup-footer) button')].find(e=>e.textContent.startsWith('Начать')&&!e.disabled)");}
 catch(e){throw Error(game+' '+(exerciseTask||'standard')+': '+e.message+'; '+await evaluate('document.body.innerText.slice(-1800)'));}
 const windowSkin=await evaluate("(()=>{const e=document.querySelector('.v-settings,.shared-settings-window'),style=getComputedStyle(e);return Object.fromEntries(['borderTopWidth','borderTopStyle','borderTopColor','borderRadius','backgroundImage','backgroundColor','boxShadow'].map(key=>[key,style[key]]))})()");
 await evaluate("[...document.querySelectorAll(':is(.v-settings-footer,.setup-footer) button')].find(e=>e.textContent.startsWith('Начать')&&!e.disabled).click()");
 await until("!!document.querySelector('.app.game-active')||!!document.querySelector('[aria-label^=\"Разделить игру на \"]')");
 if(await evaluate("!!document.querySelector('[aria-label^=\"Разделить игру на \"]')"))await evaluate("document.querySelector('[aria-label^=\"Разделить игру на \"] :is(.v-button--secondary,.secondary)').click()");
 await until("!!document.querySelector('.app.game-active')");
 return windowSkin;
}
return setup;
}

