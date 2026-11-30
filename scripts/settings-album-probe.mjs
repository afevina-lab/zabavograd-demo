import assert from 'node:assert/strict';
import {setDifficulty} from './browser-game-setup.mjs';
/** Exercise the shared menu through its visible controls before playing. */
export async function verifySettingsAlbum({cmd,evaluate,until,origin,themeIndex,screenshot}){
 const click=async text=>{await evaluate(`[...document.querySelectorAll('button')].find(e=>e.textContent.trim()===${JSON.stringify(text)})?.click()`)};
 await cmd('Page.navigate',{url:origin+'?game=memory'});await until("!!document.querySelector('.v-task-tile')");
 await evaluate("document.querySelectorAll('.v-theme-choice button')["+themeIndex+"].click()");
 assert.equal(await evaluate("document.querySelectorAll('.v-difficulty.is-required').length"),2);
 assert(await evaluate("document.querySelectorAll('.v-settings-workspace>.v-surface--panel,.v-settings-workspace>.v-album-editor.v-surface--panel').length===3&&!document.querySelector('.v-settings.v-surface--panel')"),'Three independent framed fields');
 assert(await evaluate("!document.querySelector('.v-difficulty button,.v-difficulty input[type=number]')"),'Difficulty uses sliders only');
 await evaluate("document.querySelector('input[aria-label=\"Поиск задачи\"]').focus()");await cmd('Input.insertText',{text:'грибы'});
 await until("[...document.querySelectorAll('.v-task-suggestions button')].some(e=>e.querySelector('strong')?.textContent==='Грибы')");
 await evaluate("[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent==='Грибы').click();document.querySelector('.v-lesson-toggle').click()");
 await setDifficulty({cmd,evaluate},'Сложность материала',3);await setDifficulty({cmd,evaluate},'Сложность игры',3);
 await click('Задание');await evaluate("document.querySelector('button[aria-label=\"Уменьшить: Количество пар\"]').click()");
 const quantity=await evaluate("document.querySelector('input[aria-label=\"Количество пар — точное количество\"]').value");
 await setDifficulty({cmd,evaluate},'Сложность материала',2);
 assert.equal(await evaluate("document.querySelector('input[aria-label=\"Количество пар — точное количество\"]').value"),quantity,'Material difficulty must not overwrite manual game quantity');
 await click('Правила');await evaluate("document.querySelector('.challenge').open=true;[...document.querySelectorAll('.challenge label')].find(e=>e.textContent.startsWith('На время')).querySelector('input').click()");
 await evaluate("document.querySelector('button[aria-label=\"Увеличить: Лимит времени, мин.\"]').click()");
 const timer=await evaluate("document.querySelector('input[aria-label=\"Лимит времени, мин. — точное количество\"]').value");
 await setDifficulty({cmd,evaluate},'Сложность игры',4);
 assert(await evaluate("document.querySelector('.v-lesson-parameters').textContent.includes('Количество: "+quantity+"')"),'Manual quantity must survive a game profile change');
 await evaluate("document.querySelectorAll('.v-theme-choice button')["+((themeIndex+1)%4)+"].click()");
 assert.equal(await evaluate("document.querySelector('input[aria-label=\"Лимит времени, мин. — точное количество\"]').value"),timer,'Manual timer must survive profile and theme changes');
 await evaluate("document.querySelectorAll('.v-theme-choice button')["+themeIndex+"].click()");
 await click('Материал');await click('＋ Дополнительные условия');
 assert(await evaluate("!![...document.querySelectorAll('[data-rule-kind=additional] button')].find(e=>e.offsetWidth&&e.textContent.includes('Новое правило'))"));
 await click('‹ К параметрам материала');await click('− Исключения');
 assert(await evaluate("!![...document.querySelectorAll('[data-rule-kind=exclusions] button')].find(e=>e.offsetWidth&&e.textContent.includes('Добавить исключение'))"));
 await click('‹ К параметрам материала');
 if(screenshot)await screenshot('album-configured-'+await evaluate('innerWidth'));
 await evaluate("(()=>{const e=document.querySelector('select[aria-label=Игра]');e.value='matching';e.dispatchEvent(new Event('change',{bubbles:true}))})()");
 await until("document.querySelector('.v-settings')?.dataset.settingsGame==='matching'&&document.querySelector('.v-lesson-task strong')?.textContent==='Грибы'");
 assert.equal(await evaluate("document.querySelectorAll('.v-difficulty.is-required').length"),0,'Compatible game handoff retains chosen levels');
 assert(await evaluate("document.querySelector('.v-lesson-parameters').textContent.includes('Грибы')"));
}
