import {initialSettings} from './browser-game-setup.mjs';
import assert from 'node:assert/strict';
import {setDifficulty,setThemeChoice,showSettingsSection} from './browser-game-setup.mjs';
export async function verifySettingsAlbum(api){
 const {cmd,evaluate,until,origin,themeIndex,screenshot}=api;
 const click=async text=>{await evaluate(`[...document.querySelectorAll('button')].find(e=>e.textContent.trim()===${JSON.stringify(text)})?.click()`)};
 await cmd('Page.navigate',{url:origin+'?game=memory'});await initialSettings(api);await evaluate("document.querySelector('.v-task-trigger').click()");await until("document.querySelectorAll('.v-task-tile').length===8");
 assert(await evaluate("document.querySelector('.v-task-path button:first-child')?.textContent==='Мои наборы'&& !document.querySelector('.v-material-fields .saved-set-trigger')"));
 await click('Мои наборы');
 await until("!!document.querySelector('.saved-set-dialog[open]')&&!document.querySelector('.v-task-catalog')");
 await evaluate("document.querySelector('.saved-set-dialog .v-picker-actions button:enabled:last-child').click()");
 await until("!document.querySelector('.saved-set-dialog[open]')&&document.activeElement===document.querySelector('.v-task-trigger')");
 await evaluate("document.querySelector('.v-task-trigger').click()");
 await until("document.querySelectorAll('.v-task-tile').length===8");
 await setThemeChoice(api,themeIndex);
 assert.deepEqual(await evaluate("[...document.querySelectorAll('.v-task-tile strong')].map(e=>e.textContent)"),['Раннее развитие','Окружающий мир','Развитие речи','Грамота и чтение','Математика','Познавательное развитие','Русский язык','Иностранные языки']);
 assert(await evaluate("!document.body.innerText.includes('Настроить параметры вручную')"));
 if(await evaluate('innerWidth>780'))assert(await evaluate("!!document.querySelector('.v-settings-appearance .v-theme-choice')&&[...document.querySelectorAll('.v-theme-choice button')].every(e=>e.classList.contains('v-button--quiet'))"),'Appearance shares the settings frame; individual choices have no backing');
 assert(await evaluate("!!document.querySelector('.v-settings-heading-start button[aria-label=\"Сохранить набор\"]')&&!document.querySelector('.v-action-row button[aria-label=\"Сохранить набор\"]')"),'Save is grouped with home');
 if(await evaluate('innerWidth>780'))assert(await evaluate("getComputedStyle(document.querySelector('.v-center')).overflowY==='auto'&&document.querySelectorAll('.v-panel').length===3"),'Three medallions surround the preview');
 assert(await evaluate("(()=>{const e=document.querySelector('.v-settings-footer .v-fit-copy'),b=[...document.querySelectorAll('.v-settings-footer>button')].find(b=>b.getBoundingClientRect().height>0);return !!e&&!!b&&Math.abs(e.getBoundingClientRect().height-b.getBoundingClientRect().height)<2})()"),'Preview and launch control have the same outer height');
 if(await evaluate('innerWidth<=780')){assert(await evaluate("document.querySelectorAll('.v-panel').length===3&&getComputedStyle(document.querySelector('.v-settings-workspace')).overflowY==='auto'"));await showSettingsSection(api,'Предпросмотр');}
 assert.equal(await evaluate("document.querySelectorAll('.v-difficulty.is-required').length"),1);
 assert.deepEqual(await evaluate("(()=>{const e=document.querySelector('input[aria-label=\"Сложность материала\"]');return [e.value,e.max]})()"),['6','6'],'Material defaults to Любая on six-step scale');
 assert.equal(await evaluate("document.querySelectorAll('.v-task-search input').length"),1);
 if(await evaluate('innerWidth>=1200')){
  assert(await evaluate("document.querySelector('.v-task-tile-viewport').scrollHeight<=document.querySelector('.v-task-tile-viewport').clientHeight+1"));
  await evaluate("document.querySelector('.v-catalog-actions button').click()");
  const move=async selector=>{const [x,y]=await evaluate("(()=>{const r=document.querySelector("+JSON.stringify(selector)+").getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()");await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',x,y})};
 await move('.v-task-trigger');await until("document.querySelectorAll('.v-task-tile').length===8");
 for(let i=0;i<2;i++){
 await move('.v-task-tile:nth-child(2)');await until("!!document.querySelector('.v-parent')");
 await new Promise(resolve=>setTimeout(resolve,510));
 assert(await evaluate("document.querySelector('.v-task-path strong').textContent==='Окружающий мир'"));
 assert(await evaluate("(()=>{const p=document.querySelector('.v-parent'),c=document.querySelector('.v-current'),g=c.querySelector('.v-task-tiles'),r=p.getBoundingClientRect(),b=c.getBoundingClientRect(),a=p.querySelector('[data-anchor]').getBoundingClientRect();return b.left<r.right&&b.top<r.bottom&&b.right>r.left&&b.bottom>r.top&&(a.top<b.top||a.left<b.left||a.right>b.right||a.bottom>b.bottom)&&g.scrollHeight<=g.clientHeight+1&&g.scrollWidth<=g.clientWidth+1})()"),'The child overlaps the parent, keeps its anchor visible and fits the world categories');
 await move('.v-parent .v-level-title');await until("!document.querySelector('.v-parent')");
 }
 await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',x:2,y:2});await until("!document.querySelector('.v-task-catalog')");
  await evaluate("document.querySelector('.v-task-trigger').click()");
 }
 assert(await evaluate("['.v-settings-title svg',...Array(3).fill('.v-panel-title svg')].every((q,i)=>getComputedStyle(document.querySelectorAll(q)[Math.max(0,i-1)]).overflow==='visible')"),'Medallion outlines must extend past the SVG viewport');
 assert.deepEqual(await evaluate("['--setup-track-size','--setup-thumb-size'].map(name=>getComputedStyle(document.querySelector('.v-difficulty input')).getPropertyValue(name))"),['14px','22px']);
 await setDifficulty(api,'Сложность материала',3);assert.equal(await evaluate("document.querySelector('input[aria-label=\"Сложность материала\"]').value"),'3');assert.equal(await evaluate("document.querySelectorAll('.v-difficulty.is-required').length"),1);await setDifficulty(api,'Сложность игры',3);
 await showSettingsSection(api,'Материал');
 assert(await evaluate("[...document.querySelectorAll('.v-task-tile')].every(e=>{const r=e.getBoundingClientRect();return Math.abs(r.width-r.height)<2&&r.width>=108})"),'Square comfortable tiles');

 const tile=async title=>{await evaluate('[...document.querySelectorAll(\'.v-task-tile\')].find(e=>e.querySelector(\'strong\')?.textContent==='+JSON.stringify(title)+').click()')};
 await tile('Окружающий мир');await until("[...document.querySelectorAll('.v-task-tile strong')].some(e=>e.textContent==='Растительный мир и грибы')");await tile('Растительный мир и грибы');await click('✓ Готово');await tile('Фрукты');await tile('Грибы');assert.equal(await evaluate("document.querySelectorAll('.v-task-tile[aria-pressed=true]').length"),2);await click('✓ Готово');await until("!document.querySelector('.v-task-catalog')");assert(await evaluate("document.querySelector('select[aria-label=\"Задача по теме\"]')?.value==='overview'&&!document.querySelector('dialog.category-picker')"));
 if(await evaluate('innerWidth<=780'))await showSettingsSection(api,'Предпросмотр');assert.equal(await evaluate("document.querySelector('.v-task-trigger strong').textContent"),'Окружающий мир');assert(await evaluate("document.querySelector('.v-selected-subtopics').textContent.includes('Фрукты')&&document.querySelector('.v-selected-subtopics').textContent.includes('Грибы')"));await showSettingsSection(api,'Материал');
 await evaluate("document.querySelector('.v-selected-subtopics button').click()");
 assert.equal(await evaluate("document.querySelectorAll('.v-selected-subtopics button').length"),1);
 await evaluate("document.querySelector('input[aria-label=\"Поиск задачи\"]').focus()");await cmd('Input.insertText',{text:'грибы'});await until("[...document.querySelectorAll('.v-task-suggestions button')].some(e=>e.querySelector('strong')?.textContent==='Грибы')");await evaluate("[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent==='Грибы').click()");
 await until("!!document.querySelector('.v-sample-caption')",40000);
 assert.equal(await evaluate("document.querySelectorAll('.v-sample .v-card-surface').length"),3);
 assert.equal(await evaluate("document.querySelectorAll('.v-sample .v-card-skin use').length"),12);
 assert(await evaluate("!!document.querySelector('.v-sample-face .v-sample-caption')&&!!document.querySelector('.v-sample-back .v-card-skin')"));
 assert(await evaluate("Array.from(document.querySelectorAll('.v-sample-caption')).every(e=>e.offsetWidth>0&&(e.ariaPressed==='true'||e.textContent==='+ подпись'))"));
 const caption=await evaluate("document.querySelector('.v-sample-caption').ariaPressed");
 await evaluate("document.querySelector('.v-sample-caption').click()");
 assert.notEqual(await evaluate("document.querySelector('.v-sample-caption').ariaPressed"),caption);
 await showSettingsSection(api,'Задание');assert.equal(await evaluate("document.querySelectorAll('.v-settings-body h2').length"),1,'One assignment heading');
 await evaluate("document.querySelector('button[aria-label=\"Уменьшить: Количество пар\"]').click()");const quantity=await evaluate("document.querySelector('input[aria-label=\"Количество пар — точное количество\"]').value");await setDifficulty(api,'Сложность материала',2);assert.equal(await evaluate("document.querySelector('input[aria-label=\"Количество пар — точное количество\"]').value"),quantity);
 await showSettingsSection(api,'Правила');await evaluate("[...document.querySelectorAll('.challenge label')].find(e=>e.textContent==='Жизни').querySelector('input').click()");assert(await evaluate("document.querySelector('select[aria-label=\"Списание жизней\"]').value==='mistakes'&&!document.querySelector('select[aria-label=\"Списание жизней\"] option[value=both]')"),'Enabling lives selects automatic errors');assert(await evaluate("document.querySelector('.challenge').tagName==='SECTION'&&!document.querySelector('.challenge summary')"),'Time and lives are always visible');
 await evaluate("[...document.querySelectorAll('.challenge label')].find(e=>e.textContent.startsWith('На время')).querySelector('input').click();document.querySelector('button[aria-label=\"Увеличить: Лимит времени, мин.\"]').click()");const timer=await evaluate("document.querySelector('input[aria-label=\"Лимит времени, мин. — точное количество\"]').value");await setDifficulty(api,'Сложность игры',4);await setThemeChoice(api,(themeIndex+1)%4);assert.equal(await evaluate("document.querySelector('input[aria-label=\"Лимит времени, мин. — точное количество\"]').value"),timer);await setThemeChoice(api,themeIndex);
 await showSettingsSection(api,'Материал');
 const pressRule=async selector=>{
  const query='document.querySelector('+JSON.stringify(selector)+')';
  await until(query+'?.offsetWidth>0');
  await evaluate(query+'.click()');
 };
 await pressRule('.v-material-editor-links>.v-rule-heading button[aria-label="Добавить условие"]');
 await until("document.querySelector('.v-task-catalog')?.ariaLabel==='Добавить условие' && !!document.querySelector('.v-task-tile')");
 for(let depth=0;depth<6&&await evaluate("!!document.querySelector('.v-task-catalog')");depth++){
  await pressRule(await evaluate("document.querySelector('.v-topic-selection')?'.v-catalog-actions button':'.v-task-tile:not(:disabled)'"));
 }
 await until("!!document.querySelector('.v-material-editor-links>.v-rule-choices .v-rule-chip')");
 await pressRule('.v-exclusions button[aria-label="Добавить исключение"]');
 assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('.v-exclusion-list>details>summary'),e=>e.textContent)"),['Лексические темы','Буквы','Звуки','Слоговая структура']);
 await pressRule('.v-exclusion-list details:nth-child(2)>summary');
 await pressRule('.v-exclusion-options[data-exclude=letter] button');
 await pressRule('.v-exclusions .v-rule-remove');
 assert.equal(await evaluate("document.querySelectorAll('.v-rule-chip').length"),1);
 await pressRule('.v-exclusions .v-rule-heading button');
 await pressRule('.v-material-editor-links>.v-rule-choices .v-rule-remove');
 assert.equal(await evaluate("document.querySelectorAll('.v-rule-chip').length"),0);
 assert.equal(await evaluate("document.querySelector('.v-selected-subtopics span')?.textContent"),'Грибы');
 if(screenshot)await screenshot('album-configured-'+await evaluate('innerWidth'));
 if(await evaluate('innerWidth<=780'))await showSettingsSection(api,'Предпросмотр');
 await evaluate("document.querySelector('.v-game-switch').click()");
 await until("!!document.querySelector('.v-game-menu:popover-open')");
 await evaluate("[...document.querySelectorAll('.v-game-menu button')].find(e=>e.textContent==='Соотнесение').click()");await until("document.querySelector('.v-settings')?.dataset.settingsGame==='matching'");if(await evaluate('innerWidth<=780'))await showSettingsSection(api,'Предпросмотр');await until("document.querySelector('.v-selected-subtopics span')?.textContent==='Грибы'");assert.equal(await evaluate("document.querySelectorAll('.v-difficulty.is-required').length"),0);
}
