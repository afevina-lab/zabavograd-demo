import {initialSettings,setDifficulty} from './browser-game-setup.mjs';
import assert from 'node:assert/strict';
export async function verifyTaskGateways(api){
 const {cmd,evaluate,until,origin}=api;
 const button=async text=>{await until('[...document.querySelectorAll(\'.v-task-tile strong\')].some(e=>e.textContent==='+JSON.stringify(text)+')');await evaluate('[...document.querySelectorAll(\'.v-task-tile\')].find(e=>e.querySelector(\'strong\')?.textContent==='+JSON.stringify(text)+').click()')};
 const materialChoices=async (label,expected)=>{
  const choices="Array.from(document.querySelectorAll('.reading-kinds input[type=checkbox]'))";
  const item=choices+".find(e=>e.closest('label').textContent.trim()==="+JSON.stringify(label)+")";
  await until("!!"+item);
  assert(!await evaluate("!!document.querySelector('select[aria-label=Подзадача]')"));
  await evaluate(item+".click()");
  await until(choices+".filter(e=>e.checked).length==="+expected);
 };
 const cancel=async selector=>{await evaluate('[...document.querySelectorAll('+JSON.stringify(selector+' button')+')].find(e=>e.textContent.trim()===\'Отмена\').click()')};
 const picker=async (label,selector)=>{
  const trigger='button[aria-label="'+label+'"]';
  await until('!!document.querySelector('+JSON.stringify(trigger)+')');
  assert.equal(await evaluate('!!document.querySelector('+JSON.stringify(selector)+')'),false);
  await evaluate('document.querySelector('+JSON.stringify(trigger)+').click()');
  await until('!!document.querySelector('+JSON.stringify('dialog.learning-picker[open] '+selector)+')');
  await cancel('dialog.learning-picker[open]');
  await until("!document.querySelector('dialog.learning-picker[open]')");
 };
 const root=async()=>{await evaluate("document.querySelector('.v-task-trigger').click()");await evaluate("[...document.querySelectorAll('.v-task-path button')].find(e=>e.textContent==='Все задачи').click()")};
 await cmd('Page.navigate',{url:origin+'?game=memory'});await initialSettings(api);await evaluate("document.querySelector('.v-task-trigger').click()");await until("document.querySelectorAll('.v-task-tile').length===8");
 await button('Развитие речи');await button('Звукопроизношение');await button('Автоматизация');await until("!!document.querySelector('dialog.learning-picker[open] .v-inline-sound-editor')");await cancel('dialog.learning-picker[open]');await until("!document.querySelector('dialog.learning-picker[open]')");await materialChoices('Слоги',2);await materialChoices('Слова',1);await materialChoices('Слова',2);await picker('Выбор звуков','.v-inline-sound-editor');await root();
 await button('Грамота и чтение');await button('Чтение');await button('Без темы');await picker('Выбор букв','.v-inline-letter-editor');await root();
 await button('Математика');await button('Арифметические действия');await materialChoices('Умножение',3);await materialChoices('Деление',4);await until("!!document.querySelector('.math-settings')");assert(await evaluate("[...document.querySelectorAll('.math-settings .v-choice')].filter(e=>['Сложение','Вычитание','Умножение','Деление'].includes(e.textContent)).length===4"));
 await cmd('Page.navigate',{url:origin+'?game=matching'});await initialSettings(api);await evaluate("document.querySelector('.v-task-trigger').click()");await until("document.querySelectorAll('.v-task-tile').length===8");await button('Математика');await button('Состав числа');
 const compositionRange='[role=group][aria-label="Состав числа от–до"]';
 const compositionFrom=compositionRange+' input[aria-label="Состав числа от–до: от"]';
 const compositionTo=compositionRange+' input[aria-label="Состав числа от–до: до"]';
 await until('!!document.querySelector('+JSON.stringify(compositionTo)+')');
 assert(await evaluate("!document.querySelector('.exercise-settings input[type=number]')"),'Composition must use a slider only');
 await evaluate('document.querySelector('+JSON.stringify(compositionFrom)+').focus()');
 for(const type of ['keyDown','keyUp'])await cmd('Input.dispatchKeyEvent',{type,key:'Home'});
 for(let i=0;i<3;i++)for(const type of ['keyDown','keyUp'])await cmd('Input.dispatchKeyEvent',{type,key:'ArrowRight'});
 await evaluate('document.querySelector('+JSON.stringify(compositionTo)+').focus()');
 for(const type of ['keyDown','keyUp'])await cmd('Input.dispatchKeyEvent',{type,key:'End'});
 await until('document.querySelector('+JSON.stringify(compositionFrom)+').getAttribute("aria-valuetext")==="От 5"&&document.querySelector('+JSON.stringify(compositionTo)+').getAttribute("aria-valuetext")==="До 20"');
 async function verifyNumberPicker(scope){
  const trigger=`document.querySelector(${JSON.stringify(scope+' .v-face-trigger')})`;
  await until('!!'+trigger);
  await evaluate(trigger+'.click()');
  const menu=`[...document.querySelectorAll(${JSON.stringify(scope+' .v-face-menu:popover-open button')})]`;
  const option=title=>`${menu}.find(button=>button.textContent.trim()===${JSON.stringify(title)})`;
  await until(option('Число')+"?.getAttribute('aria-disabled')==='false'");
  assert.equal(await evaluate(option('Картинка')+"?.getAttribute('aria-disabled')"),'true');
  await evaluate(option('Число')+'.click()');
 }
 // Check typed math material in the live scene, including the numeric answer.
 for(const title of ['Арифметические действия','Состав числа']){
  await cmd('Page.navigate',{url:origin+'?game=matching'});await initialSettings(api);
  await setDifficulty(api,'Сложность материала',6);await setDifficulty(api,'Сложность игры',2);
  await evaluate("document.querySelector('.v-task-search input').focus()");
  await cmd('Input.insertText',{text:title});
  const suggestion=`[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent===${JSON.stringify(title)})`;
  // Keep the presence check and click in one browser evaluation: the suggestion
  // list can be replaced by React between separate CDP evaluations.
  await until(`(()=>{const item=${suggestion};if(!item)return false;item.click();return true})()`);
  await until("!!document.querySelector('.v-settings-footer [data-size=launch]:enabled')");
  if(title==='Арифметические действия')await verifyNumberPicker('[data-sample=matching]');
  await evaluate("document.querySelector('.v-settings-footer [data-size=launch]:enabled').click()");
  const mathFace='[data-play-scene=matching] [data-material-format=number]';
  const variant=title==='Состав числа'?'composition':'expression';
  await until('!!document.querySelector('+JSON.stringify(mathFace+`[data-material-unit=expression][data-material-variant=${variant}]`)+')');
  await until('!!document.querySelector('+JSON.stringify(mathFace+'[data-material-unit=number][data-material-variant=numeral]')+')');
 }

 // Check both phases against the prepared arithmetic faces.
 await cmd('Page.navigate',{url:origin+'?game=transformations'});await initialSettings(api);
 await setDifficulty(api,'Сложность материала',6);await setDifficulty(api,'Сложность игры',2);
 await evaluate("document.querySelector('.v-task-search input').focus()");
 await cmd('Input.insertText',{text:'Арифметические действия'});
 const arithmeticTask="([...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent==='Арифметические действия'))";
 await until('!!'+arithmeticTask);
 await evaluate(arithmeticTask+'.click()');
 const shuffleArithmetic="([...document.querySelectorAll('input[type=checkbox]')].find(input=>input.closest('label')?.textContent.trim()==='Перемешивать карточки'))";
 await until('!!'+shuffleArithmetic);
 await evaluate(`(()=>{const input=${shuffleArithmetic};if(input.checked)input.click()})()`);
 await until(shuffleArithmetic+'?.checked===false');
 const mathFaceText=(scope,unit,variant)=>`document.querySelector(${JSON.stringify(scope+' [data-material-format=number][data-material-unit='+unit+'][data-material-variant='+variant+']')})?.textContent.trim()`;
 const example=(scope)=>mathFaceText(scope,'expression','expression');
 const numeral=(scope)=>mathFaceText(scope,'number','numeral');
 const sampleScope='[data-sample=transformations]';
 const stageScope='[data-play-scene=transformations] .v-transformation-math';
 const launchArithmetic="document.querySelector('.v-settings-footer [data-size=launch]:enabled')";
 const preparedArithmetic=await until(`(()=>{
  const launch=${launchArithmetic},example=${example(sampleScope)},answer=${numeral(sampleScope)};
  if(!launch||!example||!answer)return null;
  launch.click();return {example,answer};
 })()`);
 assert.equal(await until(example(stageScope)),preparedArithmetic.example);
 assert.equal(await evaluate(numeral(stageScope)),undefined);
 await evaluate("document.querySelector('button[aria-label=\"Показать ответ\"]').click()");
 assert.equal(await until(numeral(stageScope)),preparedArithmetic.answer);

 // An arithmetic Memory pair keeps the expression and zero as distinct units.
 await cmd('Page.navigate',{url:origin+'?game=memory'});await initialSettings(api);
 await setDifficulty(api,'Сложность материала',6);await setDifficulty(api,'Сложность игры',2);
 await evaluate("document.querySelector('.v-task-search input').focus()");
 await cmd('Input.insertText',{text:'Арифметические действия'});
 await until('!!'+arithmeticTask);
 await evaluate(arithmeticTask+'.click()');
 const zeroOption="([...document.querySelectorAll('.math-settings input[role=switch]')].find(input=>input.closest('label')?.textContent.trim()==='Включить 0'))";
 await until('!!'+zeroOption);
 await evaluate(`(()=>{const input=${zeroOption};if(!input.checked)input.click()})()`);
 const downPairs=`document.querySelector('button[aria-label="Уменьшить: Количество пар"]:enabled')`;
 for(let index=0;index<7;index++)await evaluate(downPairs+'?.click()');
 const maxAnswer='Ответы в диапазоне: до';
 await setDifficulty(api,maxAnswer,3);
 await until(`document.querySelector(${JSON.stringify('input[aria-label="'+maxAnswer+'"]')}).getAttribute('aria-valuetext')==='До 2'`);
 const previewMemoryMath='[data-sample=memory]';
 await until(example(previewMemoryMath));
 await until(numeral(previewMemoryMath));
 await verifyNumberPicker(previewMemoryMath);
 const memoryArithmeticPreview=`document.querySelector('input[aria-label="Предпоказ на 20 секунд"]')`;
 await evaluate(`(()=>{const input=${memoryArithmeticPreview};if(input?.checked)input.click()})()`);
 const playArithmeticMemory="document.querySelector('.v-settings-footer [data-size=launch]:enabled')";
 await until(`(()=>{const launch=${playArithmeticMemory};if(!launch)return false;launch.click();return true})()`);
 const memoryArithmeticCards="[...document.querySelectorAll('[data-play-scene=memory] [data-card-key]')]";
 await until(memoryArithmeticCards+'.length===6');
 const memoryZeroPair=await evaluate(`(()=>{
  const cards=${memoryArithmeticCards};
  const answer=cards.find(card=>card.querySelector('[data-material-unit=number][data-material-variant=numeral]')?.textContent.trim()==='0');
  if(!answer)return null;
  const prompt=cards.find(card=>card!==answer&&card.dataset.cardKey.slice(0,-2)===answer.dataset.cardKey.slice(0,-2));
  return [prompt.dataset.cardKey,answer.dataset.cardKey];
 })()`);
 assert(memoryZeroPair,'Memory must contain an arithmetic pair for zero');
 const arithmeticCard=key=>`document.querySelector(${JSON.stringify('[data-play-scene=memory] [data-card-key="'+key+'"]')})`;
 const promptCard=arithmeticCard(memoryZeroPair[0]),answerCard=arithmeticCard(memoryZeroPair[1]);
 await evaluate(promptCard+'.click()');
 await until(`${promptCard}.classList.contains('flipped')`);
 assert(await evaluate(`${promptCard}.querySelector('[data-material-format=number][data-material-unit=expression][data-material-variant=expression]')?.textContent.trim()`));
 await evaluate(answerCard+'.click()');
 await until(`${answerCard}.classList.contains('found')`);
 assert.equal(await evaluate(`${answerCard}.querySelector('[data-material-format=number][data-material-unit=number][data-material-variant=numeral]')?.textContent.trim()`),'0');
 assert.equal(await evaluate(`${answerCard}.getAttribute('aria-label')`),'0, пара найдена');

 // Check the same conditional equality on the prepared and live Conveyor cards.
 await cmd('Page.navigate',{url:origin+'?game=conveyor'});await initialSettings(api);
 await setDifficulty(api,'Сложность материала',6);await setDifficulty(api,'Сложность игры',2);
 await evaluate("document.querySelector('.v-task-search input').focus()");
 await cmd('Input.insertText',{text:'Арифметические действия'});
 await until('!!'+arithmeticTask);
 await evaluate(arithmeticTask+'.click()');
 const equalityCondition="([...document.querySelectorAll('select')].find(select=>select.querySelector('option[value=math]')))";
 await until('!!'+equalityCondition);
 await evaluate(`(()=>{const select=${equalityCondition};select.value='math';select.dispatchEvent(new Event('change',{bubbles:true}))})()`);
 await until(equalityCondition+".value==='math'");
 const fewerEquations=`document.querySelector('button[aria-label="Уменьшить: Карточек"]:enabled')`;
 for(let index=0;index<24;index++)if(!await evaluate(`(()=>{const button=${fewerEquations};if(!button)return false;button.click();return true})()`))break;
 const equationCount=`document.querySelector('input[aria-label="Карточек — точное количество"]')`;
 await until(equationCount+"?.value==='1'");
 const equalityLaunch="document.querySelector('.v-settings-footer [data-size=launch]:enabled')";
 const preparedEquality=await until(`(()=>{
  const launch=${equalityLaunch},value=${example('.v-conveyor-preview-card')};
  if(!launch||!value?.includes(' = '))return null;
  launch.click();return value;
 })()`);
 assert.equal(await until(example('.conveyor-stage .v-conveyor-card')),preparedEquality);

 // Follow both schemes from task selection to the live Matching face.
 for(const [query,title,task,format,variant] of [
  ['Звуковой анализ','Звуковой анализ','sound-analysis','sounds','school'],
  ['Схема слогов','Схема слогов и ударения','syllable-schema','syllables','stress'],
 ]){
  await cmd('Page.navigate',{url:origin+'?game=matching'});await initialSettings(api);
  await setDifficulty(api,'Сложность материала',6);await setDifficulty(api,'Сложность игры',2);
  await evaluate("document.querySelector('.v-task-search input').focus()");
  await cmd('Input.insertText',{text:query});
  const suggestion=`[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent===${JSON.stringify(title)})`;
  await until('!!'+suggestion);
  await evaluate(suggestion+'.click()');
  if(task==='sound-analysis'){
   const level="document.querySelector('select[aria-label=Уровень]')";
   await until('!!'+level);
   await evaluate(`(()=>{const input=${level};input.value='school';input.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  }
  await until("!!document.querySelector('.v-settings-footer [data-size=launch]:enabled')");
  await evaluate("document.querySelector('.v-settings-footer [data-size=launch]:enabled').click()");
  const schema=JSON.stringify(`[data-play-scene=matching] [data-task="${task}"][data-material-format="${format}"][data-material-variant="${variant}"][data-material-unit=word] svg.exercise-schema`);
  await until(`!!document.querySelector(${schema}+' path')`);
  await until(`(()=>{const schema=document.querySelector(${schema}),scene=schema?.closest('[data-play-scene=matching]'),card=schema?.closest('[data-palette-card]');if(!scene||!card?.dataset.scenePaletteParts)return false;const parts=JSON.parse(card.dataset.scenePaletteParts);return parts.images===1&&!parts.fallback&&!!scene.closest('[data-phaser-background=true]')&&[...scene.querySelectorAll('[data-palette-card],[data-palette-action]')].every(e=>{const paint=JSON.parse(e.dataset.scenePalettePaint||'null');return paint?.visible&&paint.width>0&&paint.height>0})})()`,60000);
 }

 // Number/quantity remains symmetric in memory and directional only in matching.
 const pickQuantity=async game=>{
  await cmd('Page.navigate',{url:origin+'?game='+game});await initialSettings(api);await evaluate("document.querySelector('.v-task-trigger').click()");await until("document.querySelectorAll('.v-task-tile').length===8");
  await evaluate("document.querySelector('input[aria-label=\"Поиск задачи\"]').focus()");
  await cmd('Input.insertText',{text:'Число — количество'});
  await until("[...document.querySelectorAll('.v-task-suggestions button strong')].some(e=>e.textContent==='Число — количество')");
  await evaluate("[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent==='Число — количество').click()");
  await until("!!document.querySelector('.exercise-settings [role=group][aria-label=\"Числа от–до\"]')");
 };
 await pickQuantity('memory');
 assert(await evaluate("!document.querySelector('[aria-label=\"Направление задания\"]')&&!document.querySelector('.exercise-settings').textContent.includes('Обратное направление')"));
 await pickQuantity('matching');
 const quantitySlider='input[type=range][aria-label="Числа от–до: до"]';
 await evaluate('document.querySelector('+JSON.stringify(quantitySlider)+').focus()');
 for(const type of ['keyDown','keyUp'])await cmd('Input.dispatchKeyEvent',{type,key:'End'});
 await until('document.querySelector('+JSON.stringify(quantitySlider)+').getAttribute("aria-valuetext")==="До 10"');
 await evaluate("[...document.querySelectorAll('[aria-label=\"Направление задания\"] button')].find(e=>e.textContent==='Число → количество').click()");
 assert(await evaluate("document.querySelector('[aria-label=\"Направление задания\"] button[aria-pressed=true]').textContent==='Число → количество'"));
 // In a generated pair, both visible selectors must describe their own
 // face, never reuse the lexical presentation of the other half.
 const pairFace=index=>"(document.querySelectorAll('[data-sample=matching] .v-sample-face')["+index+"])";
 await until("!!"+pairFace(1)+"?.querySelector('.exercise-quantity')");
 for(const [index,format] of [[0,'Число'],[1,'Количество']]){
  await evaluate(pairFace(index)+".querySelector('.v-face-trigger').click()");
  const menu=pairFace(index)+".querySelector('.v-face-menu:popover-open')";
  await until("!!"+menu);
  const choices=await evaluate("[..."+menu+".querySelectorAll('button')].map(e=>({label:e.textContent,selected:e.getAttribute('aria-pressed')==='true',disabled:e.getAttribute('aria-disabled')==='true',reason:e.title}))");
  assert.equal(choices.length,9);
  assert(choices.find(o=>o.label===format)?.selected);
  assert(choices.filter(o=>o.label!==format).every(o=>o.disabled&&o.reason));
  await evaluate(menu+'.hidePopover()');
 }

 await cmd('Page.navigate',{url:origin+'?game=sorting'});await initialSettings(api);
 await setDifficulty(api,'Сложность материала',6);await setDifficulty(api,'Сложность игры',2);
 await evaluate("document.querySelector('input[aria-label=\"Поиск задачи\"]').focus()");
 await cmd('Input.insertText',{text:'Чётные и нечётные'});
 const parityTask="([...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent==='Чётные и нечётные'))";
 await until('!!'+parityTask);await evaluate(parityTask+'.click()');
 const sortDisplay="document.querySelector('option[value=row]')?.closest('select')";
 await until('!!'+sortDisplay);
 await evaluate(`(()=>{const display=${sortDisplay};display.value='row';display.dispatchEvent(new Event('change',{bubbles:true}))})()`);
 const sortTimed="([...document.querySelectorAll('.challenge input[role=switch]')].find(input=>input.closest('label')?.textContent.includes('На время')))";
 await until(`(()=>{const timer=${sortTimed};if(!timer)return false;if(!timer.checked)timer.click();return true})()`);
 const sortLaunch="document.querySelector('[data-size=launch]:enabled')";
 await until(`(()=>{const launch=${sortLaunch};if(!launch)return false;launch.click();return true})()`);
 const sortCard="document.querySelector('.v-sorting-bank [data-motion-id]')";
 await until('!!'+sortCard);
 const sortingViewport=await evaluate('({width:innerWidth,height:innerHeight,deviceScaleFactor:1,mobile:false})');
 await cmd('Emulation.setDeviceMetricsOverride',{...sortingViewport,width:390,height:844});
 try{
  await until(`(()=>{
   const bank=document.querySelector('.v-sorting-bank'),bounds=bank.getBoundingClientRect();
   const rows=[...bank.querySelectorAll('.v-fitted-grid-row')];
   if(innerWidth!==390||rows.length!==1||bounds.width>390)return false;
   const first=rows[0].getBoundingClientRect(),last=rows.at(-1).getBoundingClientRect();
   const style=getComputedStyle(bank);
   const padding=parseFloat(style.paddingTop)+parseFloat(style.paddingBottom);
   return Math.abs(bounds.height-(last.bottom-first.top+padding))<2
    &&[...bank.querySelectorAll('[data-motion-id]')].every(card=>{
     const r=card.getBoundingClientRect();
     return r.width>0&&r.height>0&&r.left>=bounds.left-1&&r.right<=bounds.right+1&&r.top>=bounds.top-1&&r.bottom<=bounds.bottom+1;
    });
  })()`);
 }finally{
  await cmd('Emulation.setDeviceMetricsOverride',sortingViewport);
 }
 await evaluate('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))');
 // A resize starts the card layout animation. Sample drag coordinates only
 // once the resized scene and the visible cards have reached their new slots.
 const settledSortBank=`(()=>{
  const scene=document.querySelector('[data-play-scene=sorting]');
  const layer=scene?.querySelector('.zg-play-layer');
  if(!layer)return false;
  const cards=[...layer.querySelectorAll('.v-sorting-bank [data-motion-id]')];
  return innerWidth===${sortingViewport.width}&&layer?.clientWidth===scene.clientWidth
   &&layer.querySelectorAll('.v-sorting-bank .v-fitted-grid-row').length===1
   &&cards.length>0&&cards.every(card=>{
    if(card.hasAttribute('data-scene-card-moving'))return false;
    const r=card.getBoundingClientRect();
    return card.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
   });
 })()`;
 await until(settledSortBank);
 const sortItem=await evaluate("(()=>{const e="+sortCard+";return {id:e.dataset.motionId,number:Number(e.textContent.trim())}})()");
 assert(Number.isInteger(sortItem.number)&&sortItem.number>0,'Expected a numeric sorting card');
 const parity=sortItem.number%2===0?'^ч[ёе]т':'^неч[ёе]т';
 const sortTarget="([...document.querySelectorAll('[data-sort-group]')].find(e=>new RegExp("+JSON.stringify(parity)+",'i').test(e.querySelector('.v-sort-target').textContent.trim())))";
 await until('!!'+sortTarget);
 const placedSortCard=JSON.stringify('[data-motion-id='+JSON.stringify(sortItem.id)+']');
 const placedSortElement=sortTarget+".querySelector("+placedSortCard+")";
 await evaluate(sortCard+'.click()');
 await until(`(()=>{const target=${sortTarget}?.querySelector('.v-sort-target:enabled');if(!target)return false;target.click();return true})()`);
 await until(placedSortElement+"?.hasAttribute('data-scene-card-moving')");
 await until('!!'+placedSortElement+"&&!"+placedSortElement+".hasAttribute('data-scene-card-moving')");
 await evaluate(placedSortElement+'.click()');
 const returnedSortCard="document.querySelector('.v-sorting-bank '+ "+placedSortCard+")";
 await until(returnedSortCard+"?.hasAttribute('data-scene-card-moving')");
 await until(settledSortBank);
 const sortCenter=expression=>evaluate("(()=>{const r="+expression+".getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
 const sortFrom=await sortCenter(returnedSortCard),sortTo=await sortCenter(sortTarget+".querySelector('.v-sort-target')");
 await cmd('Input.dispatchMouseEvent',{type:'mousePressed',...sortFrom,button:'left',buttons:1,clickCount:1});
 await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',...sortTo,button:'left',buttons:1});
 const sortFloating="document.querySelector('[data-play-scene=sorting] [data-scene-drag-card]')";
 // Sorting lifts its existing Phaser palette object, rather than cloning DOM.
 // Check the rendered object's position, its unique source and the actual drop.
 await until(`(()=>{
  const card=${returnedSortCard},board=card?.closest('.zg-play-layer');
  if(!card?.dataset.scenePaletteDragCenter||!board||!${sortTarget}.hasAttribute('data-card-drop-hover'))return false;
  const center=JSON.parse(card.dataset.scenePaletteDragCenter),r=board.getBoundingClientRect();
  return Math.abs(r.left+center.x*r.width-${sortTo.x})<4&&Math.abs(r.top+center.y*r.height-${sortTo.y})<4;
 })()`);
 assert(!await evaluate(sortFloating),'A Phaser-owned palette card must not create a DOM drag copy');
 assert.equal(await evaluate("document.querySelectorAll('[data-play-scene=sorting] '+ "+placedSortCard+").length"),1,'Only the original participates in card layout animation');
 await cmd('Input.dispatchMouseEvent',{type:'mouseReleased',...sortTo,button:'left',buttons:0,clickCount:1});
 await until("!"+sortFloating+"&&!document.querySelector('[data-play-scene=sorting] [data-scene-palette-drag-center]')&&!"+sortTarget+".hasAttribute('data-card-drop-hover')&&!!"+placedSortElement);
 await cmd('Emulation.setDeviceMetricsOverride',{...sortingViewport,width:390,height:844});
 try{
  await until(`(()=>{
   const group=${sortTarget};
   const area=group?.querySelector('.v-sort-placed'),card=area?.querySelector(${placedSortCard});
   if(innerWidth!==390||!card||card.hasAttribute('data-scene-card-moving'))return false;
   const box=area.getBoundingClientRect(),r=card.getBoundingClientRect();
   return box.width<=390&&r.width>8&&r.height>8
    &&r.left>=box.left-1&&r.right<=box.right+1&&r.top>=box.top-1&&r.bottom<=box.bottom+1;
  })()`);
 }finally{
  await cmd('Emulation.setDeviceMetricsOverride',sortingViewport);
 }

 const roundSeconds="Number(document.querySelector('.toolbar-timer')?.dateTime.match(/^PT(\\d+)S$/)?.[1])";
 const pauseSort="document.querySelector('button[aria-label=Пауза]')";
 const resumeSort="document.querySelector('.overlay button[aria-label=Продолжить]')";
 await evaluate(pauseSort+'.click()');
 await until('!!'+resumeSort);
 // Read the baseline only after the pause overlay is committed. Sampling before
 // the click can race the one-second clock tick and produce a false failure.
 const pausedSeconds=await evaluate(roundSeconds);
 await new Promise(resolve=>setTimeout(resolve,1150));
 assert.equal(await evaluate(roundSeconds),pausedSeconds,'Sorting clock must stop while paused');
 await evaluate(resumeSort+'.click()');
 await until(roundSeconds+'<'+pausedSeconds);
 await evaluate("document.querySelector('button[aria-label=\"Помощь в раунде\"]').click()");
 const addTimeButton="([...document.querySelectorAll('.v-quick-panel:popover-open button')].find(button=>button.textContent.includes('Добавить 30 секунд')))";
 const previousSeconds=await until(`(()=>{const button=${addTimeButton};if(!button)return null;const seconds=${roundSeconds};button.click();return seconds})()`);
 await until(`[${previousSeconds+30},${previousSeconds+29}].includes(${roundSeconds})`);

 await evaluate("document.querySelector('.v-quick-panel:popover-open').hidePopover()");
 await evaluate("document.querySelector('button[aria-label=Пауза]').click()");
 const sortingSettings="document.querySelector('.overlay button[aria-label=Настройки]')";
 await until('!!'+sortingSettings);
 await evaluate(sortingSettings+'.click()');
 const sortChecking="document.querySelector('option[value=correct]')?.closest('select')";
 await until('!!'+sortChecking+'&&!!'+sortDisplay);
 await evaluate(`(()=>{
  for(const [select,value] of [[${sortDisplay},'all'],[${sortChecking},'correct']]){
   select.value=value;
   select.dispatchEvent(new Event('change',{bubbles:true}));
  }
 })()`);
 await until(`(()=>{const launch=${sortLaunch};if(!launch)return false;launch.click();return true})()`);
 await until('!!'+sortCard);
 const sortingDeck=await evaluate("[...document.querySelectorAll('.v-sorting-bank [data-motion-id]')].map(e=>({id:e.dataset.motionId,number:Number(e.textContent.trim())}))");
 assert(sortingDeck.length>1&&sortingDeck.every(card=>card.number>0),'Expected more than one sorting card');
 const indexedSortCard=id=>'[data-motion-id='+JSON.stringify(id)+']';
 const sortCorrectGroup=number=>(number%2===0?'^ч[ёе]т':'^неч[ёе]т');
 const placeByClick=async(card,groupNumber)=>{
  const source="document.querySelector("+JSON.stringify('.v-sorting-bank '+indexedSortCard(card.id))+")";
  await evaluate(source+'.click()');
  const label=JSON.stringify(sortCorrectGroup(groupNumber));
  await until(`(()=>{
   const target=[...document.querySelectorAll('.v-sort-target:enabled')].find(e=>new RegExp(${label},'i').test(e.textContent.trim()));
   if(!target)return false;
   target.click();
   return true;
  })()`);
  await until('!!document.querySelector('+JSON.stringify('.v-sort-placed '+indexedSortCard(card.id))+')');
 };
 const incorrect=sortingDeck[0];
 for(const card of sortingDeck)await placeByClick(card,card===incorrect?card.number+1:card.number);
 const checkSort="([...document.querySelectorAll('.v-sorting-board button:enabled')].find(e=>e.textContent.trim()==='Проверить'))";
 await until('!!'+checkSort);
 await evaluate(checkSort+'.click()');
 const incorrectPlaced=".v-sort-placed "+indexedSortCard(incorrect.id);
 await until('!!document.querySelector('+JSON.stringify(incorrectPlaced+'.verdict-bad')+')');
 await until("document.querySelectorAll('.v-sort-placed .verdict-good').length==="+(sortingDeck.length-1));
 await until("document.querySelectorAll('.v-sorting-bank [data-motion-id]').length===1&&"+sortCard+"?.dataset.motionId==="+JSON.stringify(incorrect.id));
 assert.equal(await evaluate("document.querySelectorAll('.v-sort-placed [data-motion-id]').length"),sortingDeck.length-1,'Correct cards stay in their groups');
 await placeByClick(incorrect,incorrect.number);
 await until('!!'+checkSort);
 await evaluate(checkSort+'.click()');
 await until("document.querySelector('.overlay')?.textContent.includes('Все карточки на своих местах!')");


 // Captioned Sorting cards must use the live artwork slot for both the
 // uncropped IMG and the asynchronously cropped SVG renderer. This probes
 // actual Phaser object extents, not a second layout calculation.
 // Return from the result using the actual settings action. A same-URL
 // navigation can restore the previous task or leave its dialog in focus.
 await until('!!'+sortingSettings);await evaluate(sortingSettings+'.click()');
 const animalSearch='input[aria-label="Поиск задачи"]';
 await until('!!document.querySelector('+JSON.stringify(animalSearch)+')&&!document.querySelector("dialog[open]")');
 await setDifficulty(api,'Сложность материала',6);await setDifficulty(api,'Сложность игры',2);
 await evaluate('document.querySelector('+JSON.stringify(animalSearch)+').focus()');
 await until('document.activeElement===document.querySelector('+JSON.stringify(animalSearch)+')');
 // This is the existing catalog preset with multiple picture groups; the
 // caption test must not depend on compound-search completion aliases.
 await cmd('Input.insertText',{text:'Домашние животные'});
 const animalSortTask="([...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent?.trim()==='Домашние животные'))";
 try{await until('!!'+animalSortTask);}catch(error){
  throw Error(error.message+'; search state: '+JSON.stringify(await evaluate(`({query:document.querySelector(${JSON.stringify(animalSearch)})?.value,options:[...document.querySelectorAll('.v-task-suggestions strong')].map(e=>e.textContent),groups:[...document.querySelectorAll('.v-group-title-edit strong')].map(e=>e.textContent)})`)));
 }
 await evaluate(animalSortTask+'.click()');
 await until("!!document.querySelector('.v-sample-caption')");
 await evaluate("(()=>{const caption=document.querySelector('.v-sample-caption');if(caption.getAttribute('aria-pressed')!=='true')caption.click()})()");
 await until(`(()=>{const launch=${sortLaunch};if(!launch)return false;launch.click();return true})()`);
 const separatedArtwork=`(()=>{
  const scene=document.querySelector('[data-play-scene=sorting]'),canvas=scene?.querySelector('canvas');
  const cards=[...document.querySelectorAll('.v-sorting-bank .sort-card.has-caption')];
  if(!canvas||cards.length<2)return false;
  const viewport=canvas.getBoundingClientRect(),sx=canvas.width/viewport.width,sy=canvas.height/viewport.height;
  return cards.every(card=>{
   if(card.hasAttribute('data-scene-card-moving')||!card.dataset.scenePaletteContentBounds)return false;
   const source=card.querySelector('.v-bounded-artwork,.v-artwork'),caption=card.querySelector('small');
   if(!source||!caption)return false;
   const base=card.getBoundingClientRect(),box=source.getBoundingClientRect(),cap=caption.getBoundingClientRect();
   const {art,caption:renderedCaption}=JSON.parse(card.dataset.scenePaletteContentBounds);
   const within=(a,b)=>a.left>=(b.left-base.left)*sx-2&&a.top>=(b.top-base.top)*sy-2
    &&a.right<=(b.right-base.left)*sx+2&&a.bottom<=(b.bottom-base.top)*sy+2;
   return art.right>art.left&&art.bottom>art.top&&renderedCaption.right>renderedCaption.left
    &&art.bottom<=renderedCaption.top+1&&within(art,box)&&within(renderedCaption,cap);
  });
 })()`;
 await until(separatedArtwork,60000);
 await evaluate("document.querySelector('button[aria-label=\"Скрыть подписи к картинкам\"]').click()");
 await until("!document.querySelector('.v-sorting-bank [data-scene-palette-content-bounds]')");
 await evaluate("document.querySelector('button[aria-label=\"Показать подписи к картинкам\"]').click()");
 await until(separatedArtwork,60000);

 // Sorting compares two graphical sets in a wide material slot. Verify the
 // actual Phaser images (not merely the hidden React quantity markup).
 await evaluate("document.querySelector('button[aria-label=Пауза]').click()");
 await until('!!'+sortingSettings);await evaluate(sortingSettings+'.click()');
 await until('!!document.querySelector('+JSON.stringify(animalSearch)+')&&!document.querySelector("dialog[open]")');
 await evaluate('document.querySelector('+JSON.stringify(animalSearch)+').focus()');
 await until('document.activeElement===document.querySelector('+JSON.stringify(animalSearch)+')');
 await cmd('Input.insertText',{text:'Чётные и нечётные'});
 await until('!!'+parityTask);await evaluate(parityTask+'.click()');
 const comparisonSubtask="document.querySelector('select[aria-label=Подзадача]')";
 await until("!!"+comparisonSubtask+"?.querySelector('option[value=\\\"exercise:comparison\\\"]')");
 await evaluate(`(()=>{const s=${comparisonSubtask};s.value='exercise:comparison';s.dispatchEvent(new Event('change',{bubbles:true}))})()`);
 const sortingFormat="document.querySelector('button[aria-label=\\\"Материал задания\\\"]')";
 await until('!!'+sortingFormat);
 await evaluate(sortingFormat+'.click()');
 const sortingQuantity="([...document.querySelectorAll('.v-face-menu:popover-open button')].find(e=>e.textContent.trim()==='Количество'))";
 await until(sortingQuantity+"?.getAttribute('aria-disabled')==='false'");
 await evaluate(sortingQuantity+'.click()');
 await until(`(()=>{const display=${sortDisplay};if(!display)return false;display.value='row';display.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
 await evaluate(`(()=>{const timer=${sortTimed};if(timer?.checked)timer.click();const checking=${sortChecking};checking.value='correct';checking.dispatchEvent(new Event('change',{bubbles:true}))})()`);
 await until("!!document.querySelector('.v-sort-scene .exercise-comparison .exercise-quantity')");
 await until(`(()=>{const launch=${sortLaunch};if(!launch)return false;launch.click();return true})()`);
 const wideQuantityCards=scope=>`(()=>{
  const cards=[...document.querySelectorAll(${JSON.stringify(scope+' [data-palette-card]')})];
  return cards.length>0&&cards.every(card=>{
   const sets=[...card.querySelectorAll('.exercise-comparison .exercise-quantity')];
   if(sets.length!==2||!card.dataset.scenePaletteParts)return false;
   const bounds=card.getBoundingClientRect(),parts=JSON.parse(card.dataset.scenePaletteParts);
   const count=sets.reduce((n,set)=>n+set.children.length,0);
   return Math.abs(bounds.width/bounds.height-2)<.05&&parts.images===count&&parts.texts===1&&!parts.fallback;
  });
 })()`;
 await until(wideQuantityCards('.v-sorting-bank'),60000);
 await evaluate(sortCard+'.click()');
 await until("!!document.querySelector('.v-sort-target:enabled')");
 await evaluate("document.querySelector('.v-sort-target:enabled').click()");
 await until(wideQuantityCards('.v-sort-placed'),60000);
 // Sorting answer groups must display the canonical generated syllable scheme,
 // not approximate glyphs in a Phaser text label. Observe the actual image.
 await evaluate("document.querySelector('button[aria-label=Пауза]').click()");
 await until('!!'+sortingSettings);await evaluate(sortingSettings+'.click()');
 await until('!!document.querySelector('+JSON.stringify(animalSearch)+')&&!document.querySelector("dialog[open]")');
 await evaluate('document.querySelector('+JSON.stringify(animalSearch)+').focus()');
 await until('document.activeElement===document.querySelector('+JSON.stringify(animalSearch)+')');
 await cmd('Input.insertText',{text:'Схема слогов'});
 const syllableSortTask="([...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent?.trim()==='Схема слогов и ударения'))";
 await until('!!'+syllableSortTask);await evaluate(syllableSortTask+'.click()');
 await until("!!"+sortLaunch);
 await evaluate("document.querySelector('button[aria-label=\\\"Закрыть выбор задачи\\\"]')?.click()");
 await until(`(()=>{const launch=${sortLaunch};if(!launch)return false;launch.click();return true})()`);
 try{await until(`(()=>{
  const groups=[...document.querySelectorAll('[data-play-scene=sorting] [data-sort-group]')];
  return groups.length>=2&&groups.every(group=>{
   const schema=group.querySelector('.v-sort-heading svg.exercise-schema');
   if(!schema||!group.dataset.scenePaletteHeading)return false;
   const box=schema.viewBox.baseVal,art=JSON.parse(group.dataset.scenePaletteHeading);
   return art.width>0&&art.height>0&&!art.fallback&&Math.abs(art.width/art.height-box.width/box.height)<.02
    &&schema.querySelectorAll('rect').length===box.width/54;
  })&&groups.some(group=>group.querySelector('.v-sort-heading svg.exercise-schema path'));
 })()`,60000);}catch(error){
  throw Error(error.message+'; sorting schema state: '+JSON.stringify(await evaluate(`({groups:[...document.querySelectorAll('[data-sort-group]')].map(g=>({title:g.querySelector('.v-sort-heading')?.title,svg:g.querySelector('.v-sort-heading svg')?.outerHTML,art:g.dataset.scenePaletteHeading})),settings:[...document.querySelectorAll('.v-group-title-edit strong')].map(e=>e.textContent),dialogs:[...document.querySelectorAll('dialog[open],[role=dialog]')].map(e=>e.getAttribute('aria-label'))})`)));
 }


 // A numeric comparison uses the common presentation control. Count the
 // objects in both the actual preview and the launched true/false card.
 await cmd('Page.navigate',{url:origin+'?game=conveyor'});await initialSettings(api);
 await setDifficulty(api,'Сложность материала',6);await setDifficulty(api,'Сложность игры',2);
 await evaluate("document.querySelector('.v-task-trigger').click()");
 await until("!!document.querySelector('input[aria-label=\"Поиск задачи\"]')");
 await evaluate("document.querySelector('input[aria-label=\"Поиск задачи\"]').focus()");
 await cmd('Input.insertText',{text:'Больше — меньше — равно'});
 const comparisonSuggestion="[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent==='Больше — меньше — равно')";
 await until('!!('+comparisonSuggestion+')');await evaluate(comparisonSuggestion+'.click()');
 const comparisonPreview='.v-conveyor-preview-card';
 await until("!!document.querySelector("+JSON.stringify(comparisonPreview+' [data-task=comparison]')+")");
 assert(!await evaluate("!!document.querySelector('.exercise-settings input[type=checkbox]') && document.querySelector('.exercise-settings').textContent.includes('Показывать предметы')"),'Comparison must not have a second format selector');
 await evaluate("document.querySelector("+JSON.stringify(comparisonPreview+' .v-face-trigger')+").click()");
 const comparisonMenu=comparisonPreview+' .v-face-menu:popover-open';
 const comparisonChoice=label=>"([...document.querySelectorAll("+JSON.stringify(comparisonMenu+' button')+")].find(e=>e.textContent==="+JSON.stringify(label)+"))";
 await until(comparisonChoice('Число')+"?.getAttribute('aria-pressed')==='true'");
 await until(comparisonChoice('Количество')+"?.getAttribute('aria-disabled')==='false'",60000);
 await evaluate(comparisonChoice('Количество')+'.click()');
 const countPair=scope=>"(()=>{const e=document.querySelector("+JSON.stringify(scope+' .exercise-comparison')+");if(!e)return null;const q=[...e.querySelectorAll('.exercise-quantity')];return q.length===2&&q.every(n=>n.children.length===parseInt(n.getAttribute('aria-label')))?[q[0].children.length,e.querySelector('.exercise-operator').textContent.trim(),q[1].children.length]:null})()";
 await until('!!'+countPair(comparisonPreview),60000);
 const conveyorTimed="([...document.querySelectorAll('.challenge input[role=switch]')].find(input=>input.closest('label')?.textContent.includes('На время')))";
 await until(`(()=>{const timer=${conveyorTimed};if(!timer)return false;if(!timer.checked)timer.click();return true})()`);
 const comparisonLaunch="document.querySelector('.v-settings-footer [data-size=launch]:enabled')";
 await until('!!'+comparisonLaunch,30000);
 await evaluate(comparisonLaunch+'.click()');
 const playComparison='.conveyor-stage .v-conveyor-card';
 await until('!!'+countPair(playComparison),30000);
 const [left,sign,right]=await evaluate(countPair(playComparison));
 await until(`(()=>{const card=document.querySelector('${playComparison}'),parts=JSON.parse(card?.dataset.scenePaletteParts||'null');return parts&&parts.images===${left+right}&&parts.texts===1&&!parts.fallback&&getComputedStyle(card).opacity==='0'&&[...document.querySelectorAll('.conveyor-answer [data-palette-action]')].length===2&&[...document.querySelectorAll('.conveyor-answer [data-palette-action]')].every(b=>{const art=JSON.parse(b.dataset.scenePaletteArtwork||'null');return art&&!art.fallback&&art.width>0&&art.height>0})})()`,30000);
 assert(['<','=','>'].includes(sign));
 const yes=sign==='<'?left<right:sign==='>'?left>right:left===right;
 const answerSelector='button[aria-label="'+(yes?'Да, подходит или верно':'Нет, не подходит или неверно')+'"]';
 await until('!!document.querySelector('+JSON.stringify(answerSelector+':enabled')+')');
 await evaluate('document.querySelector('+JSON.stringify(answerSelector)+').click()');
 await until("!!document.querySelector('.conveyor-stage .conveyor-correct')");

 await until("!!document.querySelector('.conveyor-belt[data-phaser-owned] .conveyor-correct[data-scene-palette-position][data-scene-palette-paint]')");
 const beltPositions="[...document.querySelectorAll('.conveyor-stage .v-conveyor-card')].map(card=>card.dataset.scenePalettePosition).join('|')";
 const conveyorSnapshot=`({seconds:${roundSeconds},positions:${beltPositions}})`;
 await evaluate("document.querySelector('button[aria-label=Пауза]').click()");
 const resumeConveyor="document.querySelector('.overlay button[aria-label=Продолжить]')";
 await until('!!'+resumeConveyor);
 await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
 const pausedBelt=await evaluate(conveyorSnapshot);
 assert(pausedBelt.positions,'Expected cards on the paused belt');
 await new Promise(resolve=>setTimeout(resolve,1150));
 assert.deepEqual(await evaluate(conveyorSnapshot),pausedBelt,'The belt and countdown must stop together');
 await evaluate(resumeConveyor+'.click()');
 await until(roundSeconds+'<'+pausedBelt.seconds+'&&'+beltPositions+'!=='+JSON.stringify(pausedBelt.positions));
 await evaluate("document.querySelector('button[aria-label=\"Помощь в раунде\"]').click()");
 const conveyorTimeRange="([...document.querySelectorAll('.v-quick-panel:popover-open label')].find(label=>label.textContent.startsWith('Осталось секунд'))?.querySelector('input[type=range]'))";
 await evaluate(conveyorTimeRange+'.focus()');
 for(const key of ['Home','ArrowRight'])for(const type of ['keyDown','keyUp'])await cmd('Input.dispatchKeyEvent',{type,key});
 await until("document.querySelector('.overlay')?.textContent.includes('Время закончилось')",8000);
 await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
 const stoppedBelt=await evaluate(conveyorSnapshot);
 assert.equal(stoppedBelt.seconds,0,'The expired belt must keep its timer at zero');
 assert(stoppedBelt.positions,'Expected cards on the expired belt');
 await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
 assert.deepEqual(await evaluate(conveyorSnapshot),stoppedBelt,'Time-out must stop moving cards');

 // Check reading units on the prepared and live cards.
 for(const [game,label,unit,variant] of [
  ['conveyor','Буквы','letter','plain'],['conveyor','Слоги','syllable','plain'],
  ['conveyor','Слова','word','syllable-split'],['transformations','Буквы','letter','plain'],
 ]){
  await cmd('Page.navigate',{url:origin+'?game='+game});await initialSettings(api);
  await setDifficulty(api,'Сложность материала',6);await setDifficulty(api,'Сложность игры',2);
  await evaluate("document.querySelector('.v-task-trigger').click()");
  await button('Грамота и чтение');await button('Чтение');await button('Без темы');
  const openReadingUnits="document.querySelector('button[aria-label=\"Выбор букв\"]')";
  await until('!!'+openReadingUnits);
  await evaluate(openReadingUnits+'.click()');
  const choices=`[...document.querySelectorAll('dialog.learning-picker[open] [aria-label="Тип материала"] button')]`;
  const choice=`${choices}.find(button=>button.textContent.trim()===${JSON.stringify(label)})`;
  await until('!!'+choice);
  await evaluate(`(()=>{const button=${choice};if(button.getAttribute('aria-pressed')!=='true')button.click()})()`);
  const other=`${choices}.find(button=>button.getAttribute('aria-pressed')==='true'&&button!==${choice})`;
  for(let i=0;i<2;i++)await evaluate('('+other+')?.click()');
  await until('!('+other+')');
  await evaluate("[...document.querySelectorAll('dialog.learning-picker[open] button')].find(e=>e.textContent.trim()==='Готово').click()");
  if(label==='Слова'){
   const split="document.querySelector('.v-text-display-setting input')";
   await until('!!'+split);
   await evaluate(`(()=>{const input=${split};if(!input.checked)input.click()})()`);
  }
  const face=`[data-material-unit=${unit}][data-material-format=word][data-material-variant=${variant}]`;
  const prepared=JSON.stringify((game==='conveyor'?'.v-conveyor-preview-card ':'[data-sample=transformations] ')+face);
  const live=JSON.stringify((game==='conveyor'?'.conveyor-stage .v-conveyor-card ':'.v-transformation-content ')+face);
  await until(`!!document.querySelector(${prepared})`,30000);
  const launch="document.querySelector('.v-settings-footer [data-size=launch]:enabled')";
  await until(`(()=>{const button=${launch};if(!button)return false;button.click();return true})()`);
  if(game==='conveyor'&&variant==='syllable-split'){
   // The preview rotates through the prepared deck. The live belt can wait
   // at the first (possibly monosyllabic) card for a teacher's assessment.
   for(let index=0;index<24;index++){
    const step=await until(`(()=>{
     if(document.querySelector(${live}))return 'found';
     const current=document.querySelector('.conveyor-stage .v-conveyor-card.is-current');
     const accept=document.querySelector('.conveyor-answer button[aria-label="Да, подходит или верно"]:enabled');
     if(!current||!accept)return null;
     accept.click();
     return 'advanced';
    })()`);
    if(step==='found')break;
   }
  }
  await until(`!!document.querySelector(${live})`,30000);
 }

 // Single-face games must not fall back to picture-only reading, including
 // when an unavailable picture format is clicked.
 for(const game of ['sudoku','conveyor','transformations']){
  await cmd('Page.navigate',{url:origin+'?game='+game});await initialSettings(api);
  await evaluate("document.querySelector('.v-task-trigger').click()");await button('Грамота и чтение');await button('Чтение');await button('Без темы');
  const scope=game==='sudoku'?'.v-cell-example':game==='transformations'?'[data-sample=transformations] > .v-sample-face:first-child':'.v-conveyor-preview-card';
  const trigger=scope+' .v-face-trigger';
  await until('!!document.querySelector('+JSON.stringify(trigger)+')');
  await evaluate('document.querySelector('+JSON.stringify(trigger)+').click()');
  const selector=scope+' .v-face-menu:popover-open button';
  await until('document.querySelectorAll('+JSON.stringify(selector)+').length>=9');
  const choices=await evaluate('[...document.querySelectorAll('+JSON.stringify(selector)+')].map(e=>({label:e.textContent,disabled:e.getAttribute("aria-disabled")==="true",reason:e.title,selected:e.getAttribute("aria-pressed")==="true"}))');
  for(const label of ['Картинка','Слово','Силуэт','Контур','Зашумлённое изображение','Слоговая схема','Звуковая схема','Число','Количество'])assert(choices.some(c=>c.label===label),game+' missing '+label);
  const picture=choices.find(c=>c.label==='Картинка');
  assert(picture.disabled&&picture.reason.includes('текстовый материал'),game+' allows picture-only reading');
  assert(choices.find(c=>c.label==='Слово').selected,game+' must select text');
  await evaluate('[...document.querySelectorAll('+JSON.stringify(selector)+')].find(e=>e.textContent==="Картинка").click()');
  assert(await evaluate('!!document.querySelector('+JSON.stringify(scope+' .v-face-menu:popover-open')+')'),game+' disabled choice was applied');
  await evaluate('document.querySelector('+JSON.stringify(scope+' .v-face-menu:popover-open')+').hidePopover()');
  if(game==='conveyor'){
   await setDifficulty(api,'Сложность материала',6);
   await setDifficulty(api,'Сложность игры',2);
   const unitPicker="document.querySelector('select[aria-label=\"Единица чтения\"]')";
   for(const unit of ['phrase','sentence']){
    await evaluate("(()=>{const e="+unitPicker+";e.value="+JSON.stringify(unit)+";e.dispatchEvent(new Event('change',{bubbles:true}))})()");
    await until("!!document.querySelector('.v-conveyor-preview-card [data-material-unit="+unit+"]')",45000);
   }
   assert(await evaluate("!document.querySelector('option[value=correct]')"),'Sentence reading must use teacher assessment');
   await evaluate("document.querySelector('input[aria-label=\"Карточек — ползунок\"]').focus()");
   for(const type of ['keyDown','keyUp'])await cmd('Input.dispatchKeyEvent',{type,key:'Home'});
   await until("document.querySelector('input[aria-label=\"Карточек — точное количество\"]').value==='1'");
   const launch="document.querySelector('[data-size=launch]:enabled')";
   await until('!!'+launch);
   const expected=await evaluate("document.querySelector('.v-conveyor-preview-card [data-material-unit=sentence]').textContent");
   await evaluate(launch+'.click()');
   const content="document.querySelector('.conveyor-stage .v-conveyor-card [data-material-unit=sentence]')";
   await until('!!'+content);
   assert.equal(await evaluate(content+'.textContent'),expected,'Conveyor must launch the prepared sentence');
  }
  if(game==='transformations'){
   assert(await evaluate("[...document.querySelectorAll('option[value=small],option[value=many]')].length===2&&[...document.querySelectorAll('option[value=small],option[value=many]')].every(e=>e.disabled)"),'Reading transformations must not offer image-only task modes');
   await setDifficulty(api,'Сложность материала',6);
   await setDifficulty(api,'Сложность игры',2);
   const unitPicker="document.querySelector('select[aria-label=\"Единица чтения\"]')";
   for(const unit of ['phrase','sentence']){
    await evaluate("(()=>{const e="+unitPicker+";e.value="+JSON.stringify(unit)+";e.dispatchEvent(new Event('change',{bubbles:true}))})()");
    await until("document.querySelectorAll('[data-sample=transformations] [data-material-unit="+unit+"]').length>=2",45000);
   }
   const exclusionChoice=label=>"([...document.querySelectorAll('.v-exclusions .v-rule-choices > button')].find(e=>e.textContent=== "+JSON.stringify(label)+"))";
   for(const label of ['Буквы','Звуки','Слоговая структура']){
    const choice=exclusionChoice(label);
    await until(choice+"?.getAttribute('aria-disabled')==='true'");
    await evaluate(choice+'.click()');
    assert.equal(await evaluate(choice+".getAttribute('aria-expanded')"),'false');
   }
   await evaluate(exclusionChoice('Лексические темы')+'.click()');
   const selectExcludedTopic=async label=>{
    await evaluate("document.querySelector('.v-exclusions button[aria-label=\"Уточнить лексические темы\"]').click()");
    const rootInput='.v-exclusions input[aria-label="Выбрать весь раздел: '+label+'"]';
    await until('!!document.querySelector('+JSON.stringify(rootInput)+')');
    await evaluate('document.querySelector('+JSON.stringify(rootInput)+').click()');
    await evaluate("[...document.querySelectorAll('.v-exclusions .v-inline-topic-picker button')].find(e=>e.textContent==='Готово').click()");
   };
   await selectExcludedTopic('Действия');
   const emptyNotice='Нет подходящего материала. Измените учебную задачу или условия.';
   await until("document.body.innerText.includes("+JSON.stringify(emptyNotice)+")",45000);
   assert(await evaluate("document.querySelector('[data-size=launch]').disabled"));
   assert.equal(await evaluate("document.querySelectorAll('[data-sample=transformations] [data-material-unit=sentence]').length"),0,'An empty result must clear the sentence preview');
   const chips=".v-exclusions .v-rule-remove";
   assert(await evaluate("document.querySelectorAll("+JSON.stringify(chips)+").length>0"));
   await evaluate("[...document.querySelectorAll('.v-exclusions .v-exclusion-list button')].find(e=>e.textContent==='Очистить').click()");
   await selectExcludedTopic('Человек');
   await until("document.querySelectorAll('[data-sample=transformations] [data-material-unit=sentence]').length>=2",45000);
   assert(await evaluate("document.querySelectorAll("+JSON.stringify(chips)+").length>0"));
   await evaluate("(()=>{const label=[...document.querySelectorAll('label')].find(e=>e.textContent.trim()==='Перемешивать карточки');const input=label?.querySelector('input');if(input?.checked)input.click()})()");
   const transformationsTimed="([...document.querySelectorAll('.challenge input[role=switch]')].find(input=>input.closest('label')?.textContent.includes('На время')))";
   await until(`(()=>{const timer=${transformationsTimed};if(!timer)return false;if(!timer.checked)timer.click();return true})()`);
   const launch="document.querySelector('[data-size=launch]:enabled')";
   await until('!!'+launch);
   await evaluate("document.querySelector('button[aria-label=\"Выбрать слова вручную\"]').click()");
   const picker='dialog.word-selection-dialog[open]';
   await until("!!document.querySelector("+JSON.stringify(picker+" input[type=checkbox]:not(:checked)")+")");
   const checked=JSON.stringify(picker+" input[type=checkbox]:checked");
   const selectedCount=await evaluate("document.querySelectorAll("+checked+").length");
   for(let remaining=selectedCount;remaining>0;remaining--){
    await evaluate("document.querySelector("+checked+").click()");
    await until("document.querySelectorAll("+checked+").length==="+(remaining-1));
   }
   const manualText=await evaluate("(()=>{const input=document.querySelector("+JSON.stringify(picker+" input[type=checkbox]")+");input.click();return input.closest('label').textContent.trim()})()");
   await evaluate("[...document.querySelectorAll("+JSON.stringify(picker+" button")+")].find(e=>e.textContent==='Готово').click()");
   await until("!document.querySelector("+JSON.stringify(picker)+")&&!!"+launch);
   const expected=(await evaluate("[...document.querySelectorAll('[data-sample=transformations] [data-material-unit=sentence]')].map(e=>e.textContent)"))[0];
   assert.equal(expected,manualText.toLocaleUpperCase('ru'),'The preview must display the manually chosen sentence in uppercase');
   await evaluate(launch+'.click()');
   const content="document.querySelector('.v-transformation-content [data-material-unit=sentence]')";
   await until('!!'+content);
   const question=await evaluate(content+'.textContent');
   assert(expected.trim(),'The preview must render generated text');
   assert.equal(question,expected,'The first unshuffled card must match the generated preview');
   await evaluate(`(()=>{
    document.querySelector('.transformation-actions button[aria-label=Продолжить]').click();
    document.querySelector('button[aria-label=Пауза]').click();
   })()`);
   const resumeTransformation="document.querySelector('.overlay button[aria-label=Продолжить]')";
   await until('!!'+resumeTransformation);
   const frozenTime=await evaluate(roundSeconds);
   assert(frozenTime>0,'Expected a running transformation countdown before pause');
   await new Promise(resolve=>setTimeout(resolve,1800));
   assert.equal(await evaluate(roundSeconds),frozenTime,'Transformation countdown must stop during pause');
   assert.equal(await evaluate("document.querySelector('.v-transformation-scene')?.dataset.phase"),'transforming','Pause must preserve the transformation phase');
   await evaluate(resumeTransformation+'.click()');
   await until(roundSeconds+'<'+frozenTime);
   await until("document.querySelector('.v-transformation-scene')?.dataset.phase==='answer'");
   assert.equal(await evaluate(content+'.textContent'),question,'The answer must retain the reading unit and text');
   const finish=async()=>{
    const repeat="document.querySelector('button[aria-label=\"Ещё раз\"]')";
    await until('!!'+repeat);
    await evaluate(repeat+'.click()');
   };
   const chooseRepeat=async label=>await evaluate("[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==="+JSON.stringify(label)+").click()");
   const continueCard="document.querySelector('.transformation-actions button[aria-label=Продолжить]:enabled')";
   await finish();
   await chooseRepeat('С тем же материалом');
   await until('!!'+continueCard);
   assert.equal(await evaluate(content+'.textContent'),question,'Repeat must keep the manually chosen sentence');
   await evaluate(continueCard+'.click()');
   await finish();
   await chooseRepeat('Выбрать новый материал');
   await until("!!"+continueCard+"&&!!"+content,45000);
   assert((await evaluate(content+'.textContent')).trim(),'A new round must wait for generated sentences');
  }
 }


 await cmd('Page.navigate',{url:origin+'?game=matching'});await initialSettings(api);
 await evaluate("document.querySelector('.v-task-trigger').click()");await button('Грамота и чтение');await button('Чтение');await button('Без темы');
 await setDifficulty(api,'Сложность материала',6);await setDifficulty(api,'Сложность игры',2);
 const riddleTask="document.querySelector('option[value=riddles]')?.closest('select')";
 await until('!!'+riddleTask);
 await evaluate("(()=>{const e="+riddleTask+";e.value='riddles';e.dispatchEvent(new Event('change',{bubbles:true}))})()");
 const riddlePreview="[data-sample=matching] [data-task=riddles]";
 await until("!!document.querySelector("+JSON.stringify(riddlePreview+"[data-material-unit=riddle]")+")",45000);
 const responsePicker="[data-sample=matching] .v-sample-face:last-child";
 await evaluate("document.querySelector("+JSON.stringify(responsePicker+" .v-face-trigger")+").click()");
 const responseWord="([...document.querySelectorAll("+JSON.stringify(responsePicker+" .v-face-menu:popover-open button")+")].find(e=>e.textContent==='Слово'))";
 await until(responseWord+"?.getAttribute('aria-disabled')==='false'");
 await evaluate(responseWord+'.click()');
 const matchingTimed="([...document.querySelectorAll('.challenge input[role=switch]')].find(input=>input.closest('label')?.textContent.includes('На время')))";
 await until(`(()=>{const timer=${matchingTimed};if(!timer)return false;if(!timer.checked)timer.click();return true})()`);
 const launchRiddles="document.querySelector('[data-size=launch]:enabled')";
 // Read the displayed pair and click in the same browser task. The prepared
 // sample can be replaced while the runtime finishes loading its sections.
 const renderedPair=await until(`(()=>{
  const launch=${launchRiddles};
  const faces=[...document.querySelectorAll(${JSON.stringify(riddlePreview)})];
  if(!launch||faces[0]?.dataset.materialUnit!=='riddle'||faces[1]?.dataset.materialUnit!=='word')return null;
  const pair=faces.map(e=>e.textContent.trim());
  launch.click();
  return pair;
 })()`,45000);
 const group="([...document.querySelectorAll('[data-match-group]')].find(e=>e.querySelector('[data-material-unit=riddle]')?.textContent.trim()==="+JSON.stringify(renderedPair[0])+"))";
 const answer="([...document.querySelectorAll('.v-matching-bank [data-match-card]')].find(e=>e.querySelector('[data-material-unit=word]')?.textContent.trim()==="+JSON.stringify(renderedPair[1])+"))";
 await until('!!'+group+'&&!!'+answer);
 await evaluate(answer+'.click()');
 await until('!!'+group+".querySelector('.matching-response-slot button:enabled')");
 await evaluate(group+".querySelector('.matching-response-slot button').click()");
 const placedRiddleAnswer=group+".querySelector('.matching-response-slot [data-match-card]')";
 await until('!!'+placedRiddleAnswer+"?.querySelector('[data-material-unit=word]')");
 assert(!await evaluate(group+".hasAttribute('data-match-drop-ready')"),'A filled riddle group is not a drop target');
 await evaluate(placedRiddleAnswer+'.click()');
 await until('!!'+answer+'&&'+group+".hasAttribute('data-match-drop-ready')");
 const targetSlot=group+".querySelector('.matching-response-slot')";
 const viewport=await evaluate('({width:innerWidth,height:innerHeight,deviceScaleFactor:1,mobile:false})');
 const floating="document.querySelector('[data-play-scene=matching] [data-scene-palette-drag-center]')";
 const follows=point=>"(()=>{const clone=document.querySelector('[data-scene-drag-card]');if(clone){const r=clone.getBoundingClientRect();return Math.abs(r.x+r.width/2-"+point.x+")<3&&Math.abs(r.y+r.height/2-"+point.y+")<3}const e="+floating+";if(!e)return false;const p=JSON.parse(e.dataset.scenePaletteDragCenter),canvas=document.querySelector('[data-play-scene=matching] canvas');if(!canvas)return false;const r=canvas.getBoundingClientRect();return Math.abs(r.x+p.x*r.width-"+point.x+")<3&&Math.abs(r.y+p.y*r.height-"+point.y+")<3})()";
 const touchPoint=(element,hitArea=element)=>until(`(()=>{
  const card=${element},hitArea=${hitArea};
  if(!card||!hitArea||card.getAnimations().some(animation=>animation.pending||animation.playState==='running'))return null;
  const r=card.getBoundingClientRect();
  const x=r.x+r.width/2,y=r.y+r.height/2;
  return hitArea.contains(document.elementFromPoint(x,y))?{x,y}:null;
 })()`);
 await cmd('Emulation.setTouchEmulationEnabled',{enabled:true});
 try{
  const to=await touchPoint(targetSlot,group);
  const from=await touchPoint(answer);
  await evaluate(`(()=>{window.__matchingDragTrace=[];for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,event=>window.__matchingDragTrace.push({type,pointerType:event.pointerType,pointerId:event.pointerId,button:event.button,isPrimary:event.isPrimary,x:event.clientX,y:event.clientY,target:event.target?.outerHTML?.slice(0,240)}),true);return {source:document.elementFromPoint(${from.x},${from.y})?.outerHTML?.slice(0,500),paletteCenter:document.querySelector('[data-palette-id='+${JSON.stringify(renderedPair[1])} +']')?.dataset.scenePaletteDragCenter}})()`);
  await cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]});
  await cmd('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:(from.x+to.x)/2,y:(from.y+to.y)/2}]});
  try{await until('!!'+floating)}catch(error){
   const diagnostics=await evaluate(`(()=>{const source=(${answer});const trace=window.__matchingDragTrace||[];const down=trace.find(event=>event.type==='pointerdown');const target=down?.target?document.createElement('div'):null;if(target)target.innerHTML=down.target;const hit=target?.firstElementChild;const mapped=hit?.matches?.('[data-match-card],[data-palette-card]')?hit:hit?.querySelector?.('[data-match-card],[data-palette-card]')||hit?.closest?.('[data-match-card],[data-palette-card]');return {trace,source:source?.outerHTML?.slice(0,900),pointerDownCurrentTarget:source?.dataset.cardDragPointerDownCurrentTarget,pointerDownNativeTarget:source?.dataset.cardDragPointerDownNativeTarget,sourceMatchId:source?.dataset.matchCard,sourcePaletteId:source?.dataset.paletteId,nestedTargetMatchId:mapped?.getAttribute('data-match-card'),nestedTargetPaletteId:mapped?.getAttribute('data-palette-id'),lookup:source?.dataset.scenePaletteDragLookup,registeredCount:source?.dataset.scenePaletteDragRegisteredCount,registeredSource:source?.dataset.scenePaletteDragSource,implReady:source?.dataset.sceneCardDragImplReady,implAttempts:source?.dataset.sceneCardDragImplAttempts,liftState:source?.dataset.scenePaletteDragLiftState,lifecycle:source?.dataset.scenePaletteDragLifecycle,moves:source?.dataset.scenePaletteDragMoves,center:source?.dataset.scenePaletteDragCenter,cardDragStart:source?.dataset.cardDragStart,cardDragCapture:source?.dataset.cardDragCapture,cardDragMove:source?.dataset.cardDragMove,cardDragBridge:source?.dataset.cardDragBridge,cardDragBridgeResult:source?.dataset.cardDragBridgeResult,eventTarget:down?.target,eventTargetCard:mapped?.getAttribute('data-match-card')||mapped?.getAttribute('data-palette-id')||null,sceneDrag:!!document.querySelector('[data-play-scene=matching] [data-scene-drag-card]'),paletteOwned:document.querySelector('[data-play-scene=matching] .v-matching-layout')?.dataset.phaserOwned,board:(${group})?.outerHTML?.slice(0,1200)}})()`);
   throw new Error('Matching returned-card drag diagnostics: '+JSON.stringify(diagnostics)+'; original: '+error.message);
  }
  await cmd('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[to]});
  await until(group+".hasAttribute('data-card-drop-hover')&&"+group+".querySelector('.matching-response-slots')?.dataset.scenePaletteHover==='true'");
  try{await until(follows(to))}catch(error){
   let diagnostics;
   try{diagnostics=await evaluate(`(()=>{const source=(${answer});return {trace:window.__matchingDragTrace,source:source?.outerHTML?.slice(0,900),bridgeResult:source?.dataset.cardDragBridgeResult,implReady:source?.dataset.sceneCardDragImplReady,implAttempts:source?.dataset.sceneCardDragImplAttempts,lookup:source?.dataset.scenePaletteDragLookup,registeredCount:source?.dataset.scenePaletteDragRegisteredCount,registeredSource:source?.dataset.scenePaletteDragSource,liftState:source?.dataset.scenePaletteDragLiftState,lifecycle:source?.dataset.scenePaletteDragLifecycle,moves:source?.dataset.scenePaletteDragMoves,lastPosition:source?.dataset.scenePaletteDragLastPosition,center:source?.dataset.scenePaletteDragCenter,sceneDrag:!!document.querySelector('[data-play-scene=matching] [data-scene-drag-card]'),paletteOwned:document.querySelector('[data-play-scene=matching] .v-matching-layout')?.dataset.phaserOwned,target:${JSON.stringify(to)},from:${JSON.stringify(from)},sourceRect:source?.getBoundingClientRect().toJSON(),boardRect:document.querySelector('[data-play-scene=matching] .zg-play-content')?.getBoundingClientRect().toJSON(),canvas:document.querySelector('[data-play-scene=matching] canvas')?.getBoundingClientRect().toJSON()}})()`) }catch(snapshotError){diagnostics={snapshotError:snapshotError.message,trace:await evaluate('window.__matchingDragTrace||null')}}
   throw new Error('Matching touch drag follow diagnostics: '+JSON.stringify(diagnostics)+'; original: '+error.message);
  }
  await cmd('Emulation.setDeviceMetricsOverride',{...viewport,width:viewport.width-120});
  await until('innerWidth==='+String(viewport.width-120));
  await until(follows(to));
  const resizedTarget=await touchPoint(targetSlot,group);
  await cmd('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[resizedTarget]});
  await until(follows(resizedTarget));
  await until(group+".hasAttribute('data-card-drop-hover')&&"+group+".querySelector('.matching-response-slots')?.dataset.scenePaletteHover==='true'");
  await cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await until('!!'+placedRiddleAnswer+"?.querySelector('[data-material-unit=word]')");
  await until('!'+floating);
  assert(!await evaluate(group+".hasAttribute('data-card-drop-hover')"),'Drop highlight must clear after release');
 }finally{
  await cmd('Emulation.setDeviceMetricsOverride',viewport);
  await cmd('Emulation.setTouchEmulationEnabled',{enabled:false});
 }

 const pausedMatchingSeconds=await evaluate(`(()=>{const seconds=${roundSeconds};document.querySelector('button[aria-label=Пауза]').click();return seconds})()`);
 const resumeMatching="document.querySelector('.overlay button[aria-label=Продолжить]')";
 await until('!!'+resumeMatching);
 await new Promise(resolve=>setTimeout(resolve,1150));
 assert.equal(await evaluate(roundSeconds),pausedMatchingSeconds,'Matching clock must stop while paused');
 await evaluate(resumeMatching+'.click()');
 await until(roundSeconds+'<'+pausedMatchingSeconds);
 await evaluate("document.querySelector('button[aria-label=\"Помощь в раунде\"]').click()");
 const previousMatchingSeconds=await until(`(()=>{const button=${addTimeButton};if(!button)return null;const seconds=${roundSeconds};button.click();return seconds})()`);
 await until(`[${previousMatchingSeconds+30},${previousMatchingSeconds+29}].includes(${roundSeconds})`);
 const matchingTimeRange="([...document.querySelectorAll('.v-quick-panel:popover-open label')].find(label=>label.textContent.startsWith('Осталось секунд'))?.querySelector('input[type=range]'))";
 await evaluate(matchingTimeRange+'.focus()');
 for(const key of ['Home','ArrowRight'])for(const type of ['keyDown','keyUp'])await cmd('Input.dispatchKeyEvent',{type,key});
 await until("document.querySelector('.overlay')?.textContent.includes('Время закончилось')",8000);
 assert.equal(await evaluate(roundSeconds),0,'Matching results must keep the timer at zero');

 // The memorization countdown and the game countdown advance on active
 // frames only. Both remain frozen while the child is viewing revealed cards.
 await cmd('Page.navigate',{url:origin+'?game=memory'});await initialSettings(api);
 await setDifficulty(api,'Сложность материала',6);await setDifficulty(api,'Сложность игры',2);
 await evaluate("document.querySelector('.v-task-search input').focus()");
 await cmd('Input.insertText',{text:'Овощи'});
 await until(`(()=>{
  const task=[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent==='Овощи');
  if(!task)return false;
  task.click();
  return true;
 })()`);
 const memoryPreview=`document.querySelector("input[aria-label='Предпоказ на 20 секунд']")`;
 const memoryTimed=matchingTimed;
 for(const control of [memoryPreview,memoryTimed]){
  await until(`(()=>{const input=${control};if(!input)return false;if(!input.checked)input.click();return true})()`);
  await until(control+'?.checked===true');
 }
 const moreMemoryRounds=`document.querySelector('button[aria-label="Увеличить: Количество раундов"]:enabled')`;
 await until(`!!${moreMemoryRounds}`);
 await evaluate(moreMemoryRounds+'.click()');
 const launchMemory="document.querySelector('.v-settings-footer [data-size=launch]:enabled')";
 await until(`(()=>{const launch=${launchMemory};if(!launch)return false;launch.click();return true})()`);
 const previewTime="parseInt(document.querySelector('.preview-banner [role=timer]')?.textContent,10)";
 await until(previewTime+'===19');
 await evaluate("document.querySelector('button[aria-label=Пауза]').click()");
 const resumeMemory="document.querySelector('.overlay button[aria-label=Продолжить]')";
 await until('!!'+resumeMemory);
 const frozenPreview=await evaluate(previewTime);
 await new Promise(resolve=>setTimeout(resolve,1150));
 assert.equal(await evaluate(previewTime),frozenPreview,'Memory preview countdown must stop during pause');
 await evaluate(resumeMemory+'.click()');
 await until(previewTime+'<'+frozenPreview);
 await evaluate("[...document.querySelectorAll('.preview-banner button')].find(e=>e.textContent.trim()==='Начать сейчас').click()");
 const playableCards="[...document.querySelectorAll('[data-play-scene=memory] [data-card-key]:enabled')]";
 await until(playableCards+'.length>=6');
 const peekedCard="document.querySelector('[data-play-scene=memory] [data-peek=true]')";
 const showMemoryHint=label=>`document.querySelector(${JSON.stringify('button[aria-label="'+label+'"]')})`;
 const pauseMemory="document.querySelector('button[aria-label=Пауза]')";
 await evaluate(showMemoryHint('Приоткрыть карточку на 2 секунды')+'.click()');
 const hintKey=await until(peekedCard+'?.dataset.cardKey');
 await evaluate(pauseMemory+'.click()');
 await until('!!'+resumeMemory);
 await until('!'+peekedCard);
 await new Promise(resolve=>setTimeout(resolve,2200));
 await evaluate(resumeMemory+'.click()');
 await until(peekedCard+'?.dataset.cardKey==='+JSON.stringify(hintKey));
 await until('!'+peekedCard);

 const initialMemoryTime=await until(`${roundSeconds}>0&&${roundSeconds}`);
 await until(roundSeconds+'<'+initialMemoryTime);
 async function matchMemoryPair(showHint=false){
  const [firstKey,secondKey]=await evaluate(`(()=>{
   const cards=${playableCards},first=cards[0];
   const second=cards.find(card=>card!==first&&card.dataset.cardKey.slice(0,-2)===first.dataset.cardKey.slice(0,-2));
   return [first.dataset.cardKey,second.dataset.cardKey];
  })()`);
  const memoryCard=key=>`document.querySelector(${JSON.stringify('[data-play-scene=memory] [data-card-key="'+key+'"]')})`;
  await evaluate(memoryCard(firstKey)+'.click()');
  await until(memoryCard(firstKey)+".classList.contains('flipped')");
  if(showHint){
   await evaluate(showMemoryHint('Показать пару на 2 секунды')+'.click()');
   await until(peekedCard+'?.dataset.cardKey==='+JSON.stringify(secondKey));
  }
  await evaluate(memoryCard(secondKey)+'.click()');
 }
 const foundMemoryCards="document.querySelectorAll('[data-play-scene=memory] .found[data-card-key]').length";
 const camera="document.querySelector('[data-play-scene=memory] .v-scene-camera')";
 const memoryViewport=await evaluate('({width:innerWidth,height:innerHeight})');
 await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:760,deviceScaleFactor:1,mobile:false});
 await until(`${camera}?.clientWidth>0&&${camera}.clientWidth<=390&&${playableCards}.length>=6`);
 await matchMemoryPair();
 await until(foundMemoryCards+'===2');
 const cameraTarget=await evaluate(`(()=>{
  const layer=${camera};
  const scale=Number(layer.style.getPropertyValue('--zg-camera-scale'));
  const x=parseFloat(layer.style.getPropertyValue('--zg-camera-x'));
  const y=parseFloat(layer.style.getPropertyValue('--zg-camera-y'));
  const cards=[...layer.querySelectorAll('.found[data-card-key]')];
  return {scale,fits:cards.length===2&&cards.every(card=>{
   const left=x+scale*parseFloat(card.style.left),top=y+scale*parseFloat(card.style.top);
   return left>=-.5&&top>=-.5&&left+scale*parseFloat(card.style.width)<=layer.clientWidth+.5
    &&top+scale*parseFloat(card.style.height)<=layer.clientHeight+.5;
  })};
 })()`);
 assert(cameraTarget.scale>1&&cameraTarget.fits,'Memory scene zoom must fit both cards on a narrow board');
 const cameraScale=`new DOMMatrix(getComputedStyle(${camera}).transform).a`;
 const pairEffects=`(${camera}.getAnimations({subtree:true})
  .filter(effect=>['v-camera-zoom','v-match-collapse','v-pollen'].includes(effect.animationName))
  .map(effect=>[effect.animationName,effect.currentTime]))`;
 const cameraTransform=`getComputedStyle(${camera}).transform`;
 await until(cameraScale+'>1.0001');
 const pairTime=await evaluate(roundSeconds);
 await evaluate(pauseMemory+'.click()');
 await until('!!'+resumeMemory);
 const frozenCamera=await evaluate(cameraTransform);
 const frozenEffects=await evaluate(pairEffects);
 assert.deepEqual(frozenEffects.map(([name])=>name).sort(),['v-camera-zoom','v-match-collapse','v-match-collapse']);
 assert(frozenEffects[0][1]>0&&frozenEffects.every(([,time])=>time===frozenEffects[0][1]),'Camera and cards must use one phase');
 await new Promise(resolve=>setTimeout(resolve,1800));
 assert.equal(await evaluate(roundSeconds),pairTime,'Pausing the found pair must retain the countdown');
 assert.equal(await evaluate(cameraTransform),frozenCamera,'Pause must hold camera movement mid-zoom');
 assert.deepEqual(await evaluate(pairEffects),frozenEffects,'Pause must hold both card animations');
 await evaluate(resumeMemory+'.click()');
 assert.equal(await evaluate(playableCards+'.length'),0,'The matched pair delay must continue after resume');
 await until(`Math.abs(${cameraScale}-1)<.0001&&${camera}.dataset.zooming==='false'`);
 await until(roundSeconds+'<'+pairTime);
 await cmd('Emulation.setDeviceMetricsOverride',{...memoryViewport,deviceScaleFactor:1,mobile:memoryViewport.width<600});

 const totalMemoryCards=await evaluate("document.querySelectorAll('[data-play-scene=memory] [data-card-key]').length");
 for(let found=4;found<=totalMemoryCards;found+=2){
  await until(playableCards+'.length>=2');
  if(found===4)await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await matchMemoryPair(found===totalMemoryCards);
  await until(foundMemoryCards+'==='+found);
  if(found===4){
   assert.equal(await evaluate(cameraScale),1,'Reduced motion must leave the camera at its original scale');
   assert.deepEqual(await evaluate(pairEffects),[],'Reduced motion must also skip the card effects');
   await until(playableCards+'.length>=2');
   await cmd('Emulation.setEmulatedMedia',{features:[]});
  }else if(found===6){
   await until(`${pairEffects}.some(([,time])=>time>0)`);
   const effects=await evaluate(pairEffects);
   const names=effects.map(([name])=>name).sort();
   assert.deepEqual(names,['v-camera-zoom','v-match-collapse','v-match-collapse','v-pollen','v-pollen']);
   assert(effects.every(([,time])=>time===effects[0][1]),'Only the new pair plays on the shared clock');
  }
 }
 await evaluate(pauseMemory+'.click()');
 await until('!!'+resumeMemory);
 await new Promise(resolve=>setTimeout(resolve,1800));
 assert.equal(await evaluate(foundMemoryCards),totalMemoryCards,'Pause must hold the completed first board');
 await evaluate(resumeMemory+'.click()');
 await until(previewTime+'===20&&'+foundMemoryCards+'===0');
 assert.equal(await evaluate('!!'+peekedCard),false,'The next round must start without the previous hint');

 // Production path: choose an existing perception gateway, change the actual
 // shared face, wait for prepared material, then verify the exact same artwork
 // (not a CSS/filter substitute) in the launched game.
 for(const game of ['memory','matching']){
  await cmd('Page.navigate',{url:origin+'?game='+game});await initialSettings(api);
  // The settings shell deliberately locks launch before a game difficulty is
  // chosen. Complete the same real setup as a teacher; do not bypass the lock.
  await setDifficulty(api,'Сложность материала',6);
  await setDifficulty(api,'Сложность игры',2);
  await evaluate("document.querySelector('.v-task-trigger').click()");
  await until("!!document.querySelector('input[aria-label=\"Поиск задачи\"]')");
  await evaluate("document.querySelector('input[aria-label=\"Поиск задачи\"]').focus()");
  await cmd('Input.insertText',{text:'Изображение и контур'});
  const suggestion="[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent==='Изображение и контур')";
  await until('!!('+suggestion+')');await evaluate(suggestion+'.click()');
  const scope='[data-sample='+game+']';
  const launch="document.querySelector('.v-settings-footer [data-size=launch]:enabled')";
  try{
   await until('!!document.querySelector('+JSON.stringify(scope+' svg[aria-label="Контур"] image')+')',60000);
   await until('!!'+launch,30000);
  }catch(error){
   console.error('Derived setup diagnostic',game,await evaluate("({notice:document.querySelector('.v-settings-notice')?.textContent,footer:document.querySelector('.v-settings-footer')?.innerText,sample:document.querySelector('.v-sample')?.innerText,faces:[...document.querySelectorAll('.v-sample svg[aria-label]')].map(e=>e.getAttribute('aria-label')),difficulty:[...document.querySelectorAll('input[aria-label^=Сложность]')].map(e=>[e.getAttribute('aria-label'),e.value])})"));
   throw error;
  }
  const trigger=scope+' .v-sample-face:first-child .v-face-trigger';
  await evaluate('document.querySelector('+JSON.stringify(trigger)+').click()');
  const options=scope+' .v-face-menu:popover-open button';
  await until('document.querySelectorAll('+JSON.stringify(options)+').length>=9');
  const rows=await evaluate('[...document.querySelectorAll('+JSON.stringify(options)+')].map(e=>({label:e.textContent,disabled:e.getAttribute("aria-disabled")==="true",reason:e.title}))');
  const registered=['Картинка','Слово','Силуэт','Контур','Зашумлённое изображение','Слоговая схема','Звуковая схема','Число','Количество'];
  assert.deepEqual(rows.filter(e=>registered.includes(e.label)).map(e=>e.label).sort(),registered.sort());
  assert.equal(rows.find(e=>e.label==='Зашумлённое изображение').disabled,false);
  assert(rows.filter(e=>e.disabled).every(e=>e.reason));
  await evaluate('[...document.querySelectorAll('+JSON.stringify(options)+')].find(e=>e.textContent==="Зашумлённое изображение").click()');
  const preview=scope+' svg[aria-label="Зашумлённое изображение"] image';
  await until('!!'+launch+'&&!!document.querySelector('+JSON.stringify(preview)+')',60000);
  const artwork=await evaluate('document.querySelector('+JSON.stringify(preview)+').getAttribute("href")');
  assert(artwork.startsWith('data:image/png;base64,'));
  await evaluate(launch+'.click()');
  if(await evaluate("!!document.querySelector('[aria-label^=\"Разделить игру на \"]')"))await evaluate("document.querySelector('[aria-label^=\"Разделить игру на \"] :is(.v-button--secondary,.secondary)').click()");
  const faces=game==='memory'?'[data-face=noise] svg[aria-label="Зашумлённое изображение"] image':'[data-appearance=noise] svg[aria-label="Зашумлённое изображение"] image';
  await until('!!document.querySelector('+JSON.stringify(faces)+')',30000);
  assert(await evaluate('[...document.querySelectorAll('+JSON.stringify(faces)+')].some(e=>e.getAttribute("href")==='+JSON.stringify(artwork)+')'),game+' launched a different noisy image from its preview');
  if(game==='memory')assert(await evaluate("document.querySelectorAll('[data-face=noise]').length===document.querySelectorAll('[data-face=image]').length"));
  else {
   assert(await evaluate("document.querySelectorAll('[data-appearance=noise]').length===document.querySelectorAll('[data-match-card]').length"));
   await until("(()=>{const anchors=[...document.querySelectorAll('[data-appearance=noise]')];return anchors.length>0&&anchors.every(e=>{const art=JSON.parse(e.dataset.scenePaletteArtwork||'null');return art?.prepared&&!art.fallback&&art.width>0&&art.height>0})})()",60000);
  }
 }

}
