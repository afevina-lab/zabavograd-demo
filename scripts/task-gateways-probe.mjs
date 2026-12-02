import assert from 'node:assert/strict';
export async function verifyTaskGateways(api){
 const {cmd,evaluate,until,origin}=api;
 const button=async text=>{await until('[...document.querySelectorAll(\'.v-task-tile strong\')].some(e=>e.textContent==='+JSON.stringify(text)+')');await evaluate('[...document.querySelectorAll(\'.v-task-tile\')].find(e=>e.querySelector(\'strong\')?.textContent==='+JSON.stringify(text)+').click()')};
 const cancel=async selector=>{await evaluate('[...document.querySelectorAll('+JSON.stringify(selector+' button')+')].find(e=>e.textContent.trim()===\'Отмена\').click()')};
 const root=async()=>{await evaluate("[...document.querySelectorAll('.v-album-subnav button')].find(e=>e.textContent.includes('К выбору задачи')).click()");await evaluate("[...document.querySelectorAll('.v-task-path button')].find(e=>e.textContent==='Все задачи').click()")};
 await cmd('Page.navigate',{url:origin+'?game=memory'});await until("document.querySelectorAll('.v-task-tile').length===8");
 await button('Развитие речи');await button('Звукопроизношение');await button('Автоматизация звуков');await until("!!document.querySelector('.sound-workshop[open]')");assert(await evaluate("!document.querySelector('.sound-workshop img,.sound-workshop .v-artwork')"));await cancel('.sound-workshop');await root();
 await button('Грамота и чтение');await button('Чтение');await button('Буквы, слоги и слова');await until("!!document.querySelector('.letter-picker-dialog[open]')");assert(await evaluate("!document.querySelector('.letter-picker-dialog img')"));await cancel('.letter-picker-dialog');await root();
 await button('Математика');await button('Арифметические действия');assert(await evaluate("[...document.querySelectorAll('.math-settings .v-choice')].filter(e=>['Сложение','Вычитание','Умножение','Деление'].includes(e.textContent)).length===4"));
 await cmd('Page.navigate',{url:origin+'?game=matching'});await until("document.querySelectorAll('.v-task-tile').length===8");await button('Математика');await button('Числа');await button('Состав числа');await until("!!document.querySelector('.exercise-settings input[type=number]')");assert(await evaluate("document.querySelector('.exercise-settings input[type=number]').max==='20'"));
}
