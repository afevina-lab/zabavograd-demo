import assert from 'node:assert/strict';
// Shared real-UI setup for CI probes; no application state injection.
export async function showSettingsSection({evaluate},name){
 await evaluate("(()=>{const e=document.querySelector('.v-sample-editor');if(e.open!=="+(name==='Задание')+")e.querySelector('summary').click()})()");
 await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
}
export async function setThemeChoice(api,index){await api.evaluate("document.querySelector('.v-theme-trigger').click()");await api.evaluate("document.querySelectorAll('.v-theme-choice button')["+index+"]?.click()");}
export async function setDifficulty(api,label,level){await api.evaluate('document.querySelector('+JSON.stringify('input[aria-label="'+label+'"]')+').focus()');for(const key of ['Home',...Array(level-1).fill('ArrowRight')]){await api.cmd('Input.dispatchKeyEvent',{type:'keyDown',key});await api.cmd('Input.dispatchKeyEvent',{type:'keyUp',key});}}
export function createGameSetup({cmd,evaluate,until,origin,themeIndex,screenshot}){
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function pickTask(title){await evaluate("document.querySelector('input[aria-label=\"Поиск задачи\"]').focus()");await cmd('Input.insertText',{text:title});await until("[...document.querySelectorAll('.v-task-suggestions button')].some(e=>e.querySelector('strong')?.textContent==="+JSON.stringify(title)+")");await evaluate("[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent==="+JSON.stringify(title)+").click()");await sleep(100)}
async function choosePreview(name,label){const trigger="[...document.querySelectorAll('.v-face-trigger')].find(e=>e.getAttribute('aria-label')==="+JSON.stringify(name)+")";await until("!!("+trigger+")");await evaluate("("+trigger+").click()");await until("!!document.querySelector('.v-face-menu:popover-open')");await evaluate("[...document.querySelectorAll('.v-face-menu:popover-open button')].find(e=>e.textContent==="+JSON.stringify(label)+").click()");await sleep(100)}
async function choose(selector,value){await evaluate("(()=>{const e=document.querySelector("+JSON.stringify(selector)+");if(!e)throw Error('Missing select');e.value="+JSON.stringify(value)+";e.dispatchEvent(new Event('change',{bubbles:true}))})()");await sleep(100)}
async function setup(game,{previewOnly=false,timed=false,rounds=1,lives=5,maxMaterial=false,exerciseTask,captionMatching=false,mazeMode='rule',mazeLevel=3}={}){
 await cmd('Page.navigate',{url:origin+'?game='+game});await initialSettings({evaluate,until});
 await evaluate("document.querySelector('.v-task-trigger').click()");await until("!!document.querySelector('.v-task-tile')");
 await setThemeChoice({cmd,evaluate},themeIndex);
 assert(await evaluate("!!document.querySelector('.v-task-catalog')"),'Task trigger opens the catalog');
 assert(await evaluate("[...document.querySelectorAll('.v-task-tile')].every(e=>e.querySelector('img,svg image'))"),'Every task category needs a library picture');
 await evaluate("document.querySelector('.v-catalog-actions button').click()");if(screenshot)await screenshot('menu-'+game+'-'+await evaluate('innerWidth'));
 assert.equal(await evaluate("document.querySelectorAll('.v-difficulty.is-required').length"),game==='maze'?0:1);
 assert.deepEqual(await evaluate("(()=>{const e=document.querySelector('input[aria-label=\"Сложность материала\"]');return [e.value,e.max]})()"),['6','6']);
 await setDifficulty({cmd,evaluate},'Сложность материала',3);
 assert.equal(await evaluate("document.querySelector('input[aria-label=\"Сложность материала\"]').value"),'3');
 assert.equal(await evaluate("document.querySelectorAll('.v-difficulty.is-required').length"),game==='maze'?0:1,'Game difficulty remains the only required selection');
 if(game!=='maze')await setDifficulty({cmd,evaluate},'Сложность игры',3);await showSettingsSection({evaluate},'Материал');await evaluate("document.querySelector('input[aria-label=\"Поиск задачи\"]').focus()");const setupTask=game==='memory'&&rounds>1?'Овощи':game==='sorting'?'Чётные и нечётные':'Грибы';await cmd('Input.insertText',{text:setupTask});await until("[...document.querySelectorAll('.v-task-suggestions button')].some(e=>e.querySelector('strong')?.textContent==="+JSON.stringify(setupTask)+")");await evaluate("[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent==="+JSON.stringify(setupTask)+").click()");
 assert.equal(await evaluate("document.querySelectorAll('.v-difficulty.is-required').length"),0);
 if(rounds===1&&!exerciseTask&&!captionMatching&&['memory','conveyor','transformations'].includes(game)){
 await evaluate("document.querySelector('input[aria-label=\"Поиск задачи\"]').focus()");await cmd('Input.insertText',{text:'грибы'});await until("[...document.querySelectorAll('.v-task-suggestions button')].some(e=>e.querySelector('strong')?.textContent==='Грибы')");await evaluate("[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent==='Грибы').click()");
 }
 if(game==='matching'&&!exerciseTask&&!captionMatching)await pickTask('Арифметические действия');
 if(exerciseTask&&game!=='sorting'){const titles={'one-many':'Один — много','sound-analysis':'Звуковой анализ',composition:'Состав числа',comparison:'Больше — меньше — равно','speech-count':'Посчитай'};await pickTask(titles[exerciseTask]);}
 if(exerciseTask&&game==='sorting')await pickTask('Чётные и нечётные');
 if(captionMatching){
 await evaluate("document.querySelector('input[aria-label=\"Поиск задачи\"]').focus()");await cmd('Input.insertText',{text:'грибы'});
 await until("[...document.querySelectorAll('.v-task-suggestions button')].some(e=>e.querySelector('strong')?.textContent==='Грибы')");
 await evaluate("[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent==='Грибы').click()");
 await showSettingsSection({evaluate},'Задание');await choosePreview('Опорная карточка','Слово');}
 await showSettingsSection({evaluate},'Задание');
 if(game==='maze'){await choose('select[aria-label="Режим лабиринта"]',mazeMode);await choosePreview('Размер поля',['4 × 3','4 × 4','6 × 4','5 × 5','9 × 5'][mazeLevel-1]);}
 if(maxMaterial&&game==='sorting')await evaluate("(()=>{for(const e of document.querySelectorAll('select')){if([...e.options].some(o=>o.value==='all')){e.value='all';e.dispatchEvent(new Event('change',{bubbles:true}));}if([...e.options].some(o=>o.value==='finish')){e.value='finish';e.dispatchEvent(new Event('change',{bubbles:true}));}}})()");
 if(maxMaterial)await evaluate("(async()=>{for(const q of document.querySelectorAll('.v-quantity')){if(!/^(Количество пар|Количество групп|Элементов)$/.test(q.querySelector('label')?.textContent||''))continue;for(let n=0;n<40;n++){const plus=q.querySelector('button[aria-label^=Увеличить]');if(!plus||plus.disabled)break;plus.click();await new Promise(r=>setTimeout(r,10));}}})()");
 await showSettingsSection({evaluate},'Правила');
 await evaluate("(()=>{const d=document.querySelector('.challenge');const label=[...d.querySelectorAll('label')].find(e=>e.textContent==='Жизни');const e=label.querySelector('input');if(!e.checked)e.click()})()");
 for(let value=5;value<lives;value++)await evaluate("document.querySelector('button[aria-label=\"Увеличить: Количество жизней\"]').click()");
 if(timed)await evaluate("(()=>{const d=document.querySelector('.challenge');const label=[...d.querySelectorAll('label')].find(e=>e.textContent.startsWith('На время'));if(!label)throw Error('Missing timer toggle');const e=label.querySelector('input');if(!e.checked)e.click()})()");
 // Wait for enough distinct cards before asking for another round.
 if(rounds>1)await until(`!!document.querySelector('button[aria-label="Увеличить: Количество раундов"]:not(:disabled)')`);
 for(let round=1;round<rounds;round++)await evaluate("document.querySelector('button[aria-label=\"Увеличить: Количество раундов\"]').click()");
 try{await until("!![...document.querySelectorAll(':is(.v-settings-footer,.setup-footer) button')].find(e=>e.textContent.startsWith('Начать')&&!e.disabled)");}
 catch(e){throw Error(game+' '+(exerciseTask||'standard')+': '+e.message+'; '+await evaluate('document.body.innerText.slice(-1800)'));}
 const windowSkin=await evaluate("(()=>{const e=document.querySelector('.v-settings,.shared-settings-window'),style=getComputedStyle(e);return Object.fromEntries(['borderTopWidth','borderTopStyle','borderTopColor','borderRadius','backgroundImage','backgroundColor','boxShadow'].map(key=>[key,style[key]]))})()");
 if(previewOnly)return windowSkin;
 // Background selection can replace or disable the launch button between browser calls.
 await until("(()=>{const button=[...document.querySelectorAll(':is(.v-settings-footer,.setup-footer) button')].find(e=>e.textContent.startsWith('Начать')&&!e.disabled);if(!button)return false;button.click();return true})()");
 await until("!!document.querySelector('.app.game-active')||!!document.querySelector('[aria-label^=\"Разделить игру на \"]')");
 if(await evaluate("!!document.querySelector('[aria-label^=\"Разделить игру на \"]')"))await evaluate("document.querySelector('[aria-label^=\"Разделить игру на \"] :is(.v-button--secondary,.secondary)').click()");
 await until("!!document.querySelector('.app.game-active')");
 await until("!!document.querySelector('.zg-play-content')&&!!document.querySelector('[data-play-scene] canvas')");
 return windowSkin;
}
return setup;
}


export async function initialSettings({evaluate,until}){
 await until("!!document.querySelector('.v-task-trigger')");if(await evaluate("!!document.querySelector('dialog[open] [data-restore-reset]')")){
  await evaluate("document.querySelector('[data-restore-reset]').click()");
  await until("!!document.querySelector('.v-task-trigger')&&!document.querySelector('dialog[open]')");
 }
}
