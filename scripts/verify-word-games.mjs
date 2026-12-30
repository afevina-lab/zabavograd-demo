import {setDifficulty,initialSettings,setThemeChoice} from './browser-game-setup.mjs';
import assert from 'node:assert/strict';
async function traceCanvasCard(api,scene,source){
 const host=JSON.stringify(`[data-play-scene=${scene}] canvas`);
 await api.evaluate(`(()=>{
  const canvas=document.querySelector(${host}),ctx=canvas.getContext('2d'),draw=ctx.drawImage;
  const source=${JSON.stringify(source)};
  let tracked,original,current,returning=false,restored=false;
  const near=(a,b)=>Math.abs(a.x-b.x)<3&&Math.abs(a.y-b.y)<3;
  const sameSize=(a,b)=>Math.abs(a.width-b.width)<2&&Math.abs(a.height-b.height)<2;
  ctx.drawImage=function(image,...args){
   const result=draw.call(this,image,...args);
   if(!returning&&tracked&&image!==tracked)return result;
   // Phaser passes the source frame, then the destination rectangle.
   if(args.length!==8)return result;
   const [x,y,width,height]=args.slice(4),matrix=this.getTransform(),box=canvas.getBoundingClientRect();
   const sx=box.width/canvas.width,sy=box.height/canvas.height;
   const center=matrix.transformPoint({x:x+width/2,y:y+height/2});
   const size={width:Math.abs(matrix.a*width)*sx,height:Math.abs(matrix.d*height)*sy};
   const bounds={x:box.left+center.x*sx,y:box.top+center.y*sy,...size};
   if(!tracked&&near(bounds,source)&&size.width>0&&size.height>0){
    tracked=image;original=bounds;
   }
   if(image===tracked)current=bounds;
   if(returning&&near(bounds,source)&&sameSize(bounds,original))restored=true;
   return result;
  };
  window.sudokuDragProbe={
   ready:()=>!!original,
   at:(x,y)=>!!current&&near(current,{x,y})&&sameSize(current,original),
   expectReturn:()=>{returning=true},
   restored:()=>restored,
   stop:()=>{ctx.drawImage=draw;delete window.sudokuDragProbe}
  };
 })()`);
 await api.until('window.sudokuDragProbe.ready()');
 return {
  at:({x,y})=>api.until(`window.sudokuDragProbe.at(${x},${y})`),
  expectReturn:()=>api.evaluate('window.sudokuDragProbe.expectReturn()'),
  restored:()=>api.until('window.sudokuDragProbe.restored()'),
  stop:()=>api.evaluate('window.sudokuDragProbe?.stop()')
 };
}

async function drag(api,from,to,scene){
 await api.evaluate('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))');
 const point=selector=>api.evaluate("(()=>{const b=document.querySelector("+JSON.stringify(selector)+").getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()");
 const a=await point(from),b=await point(to);
 const hit=p=>api.evaluate("(()=>{const e=document.elementFromPoint("+p.x+","+p.y+");return [e?.tagName,e?.className?.toString(),e?.closest('button')?.className,e?.closest('[data-sudoku-target]')?.dataset.sudokuTarget]})()");
 console.log('Drag start, end',a,await hit(a),b,await hit(b));
 const mouse=(type,pos,buttons)=>api.cmd('Input.dispatchMouseEvent',{type,...pos,buttons,button:'left',clickCount:1});
 const trace=scene==='sudoku'?await traceCanvasCard(api,scene,a):null;
 try{
  await mouse('mousePressed',a,1);
  for(let i=1;i<=8;i++)await mouse('mouseMoved',{x:a.x+(b.x-a.x)*i/8,y:a.y+(b.y-a.y)*i/8},1);
  console.log('Drag target',await hit(b),await api.evaluate("document.querySelector('[data-scene-drag-card]')?.className"));
  const floating="document.querySelector("+JSON.stringify("[data-play-scene="+scene+"] [data-scene-drag-card]")+")";
  if(trace)await trace.at(b);
  else if(scene)await api.until("(()=>{const e="+floating+";if(!e)return false;const r=e.getBoundingClientRect();return Math.abs(r.x+r.width/2-"+b.x+")<3&&Math.abs(r.y+r.height/2-"+b.y+")<3})()");
  if(trace)await trace.expectReturn();
  await mouse('mouseReleased',b,0);
  if(trace)await trace.restored();
  else if(scene)await api.until('!'+floating);
 }finally{
  await trace?.stop();
 }
}
async function chooseSample(api,label,kind='lexical'){
 const {cmd,evaluate,until}=api;
 const trigger="document.querySelector('.scene-sample .v-face-trigger')";
 await until('!!'+trigger);
 const point=await evaluate("(()=>{const e="+trigger+";e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
 await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',x:2,y:2});
 await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',...point});
 const choice="[...document.querySelectorAll('.scene-sample .v-face-menu:popover-open button')].find(e=>e.textContent==="+JSON.stringify(label)+")";
 await until('!!('+choice+')');
 const entries=await evaluate("[...document.querySelectorAll('.scene-sample .v-face-menu:popover-open button')].map(e=>({label:e.textContent,disabled:e.getAttribute('aria-disabled')==='true',reason:e.title}))");
 const formats=['Картинка','Слово','Силуэт','Контур','Зашумлённое изображение','Слоговая схема','Звуковая схема','Число','Количество'];
 if(kind==='lexical'){
 for(const label of formats)assert(entries.some(e=>e.label===label),'Missing shared format: '+label);
 for(const entry of entries.filter(e=>formats.includes(e.label)&&!['Картинка','Слово'].includes(e.label)))assert(entry.disabled&&entry.reason,'Unavailable format must have a reason: '+entry.label);
 await evaluate("[...document.querySelectorAll('.scene-sample .v-face-menu:popover-open button')].find(e=>e.textContent==='Зашумлённое изображение').click()");
 assert(await evaluate("!!document.querySelector('.scene-sample .v-face-menu:popover-open')"),'Disabled choice must not change the format or close the menu');

 }else{
 for(const format of formats)assert(entries.some(e=>e.label===format),'Missing shared numeric format: '+format);
 assert.deepEqual(entries.filter(e=>!e.disabled).map(e=>e.label).sort(),['Количество','Число']);
 assert(entries.filter(e=>e.disabled).every(e=>e.reason),'Disabled numeric choices require reasons');
 }
 await evaluate(choice+'.click()');
 await until("!document.querySelector('.scene-sample .v-face-menu:popover-open')");
}
export async function verifySudokuBoard({cmd,evaluate,until}){
 const painted=(state='idle')=>`(()=>{
  const grid=document.querySelector('.sudoku-grid');
  const cell=grid.querySelector('[data-sudoku-target]');
  const canvas=document.querySelector('[data-play-scene=sudoku] canvas');
  const box=grid.getBoundingClientRect(),tile=cell.getBoundingClientRect(),view=canvas.getBoundingClientRect();
  const ctx=canvas.getContext('2d'),styles=getComputedStyle(grid);
  const rgb=token=>{
   const color=styles.getPropertyValue(token).trim().slice(1);
   return [0,2,4].map(i=>parseInt(color.slice(i,i+2),16));
  };
  const matches=(x,y,token,hover=false)=>{
   const color=rgb(token),accent=rgb('--ui-accent');
   const expected=hover?color.map((n,i)=>Math.round(n*.82+accent[i]*.18)):color;
   const px=Math.floor((x-view.left)*canvas.width/view.width);
   const py=Math.floor((y-view.top)*canvas.height/view.height);
   const [r,g,b,a]=ctx.getImageData(px,py,1,1).data;
   return a===255&&[r,g,b].every((n,i)=>Math.abs(n-expected[i])<=2);
  };
  return styles.borderTopColor==='rgba(0, 0, 0, 0)'
   && matches(box.left+box.width/2,box.top+1,'--ui-outline')
   && matches(tile.left+${state==='selected'?1.5:6},tile.top+tile.height/2,${JSON.stringify(state==='selected'?'--ui-accent':'--ui-paper')},${state==='hover'});
 })()`;
 // The setup pointer can be over a newly mounted empty cell. Establish
 // idle explicitly, then exercise the actual hover and selection states.
 const move=point=>cmd('Input.dispatchMouseEvent',{type:'mouseMoved',...point,button:'none',buttons:0});
 await move({x:1,y:1});
 await until(painted());
 const target=await evaluate("(()=>{const r=document.querySelector('.sudoku-grid [data-sudoku-target]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
 await move(target);
 await until(painted('hover'));
 await move({x:1,y:1});
 await until(painted());
 await evaluate("document.querySelector('.sudoku-grid [data-sudoku-target]').click()");
 await until(painted('selected'));
}
export async function verifyWordGames(api){
 const {cmd,evaluate,until,screenshot,origin}=api;
 for(const game of ['eye','domino','odd','sudoku']){
  console.log('Checking shared setup and scene',game);
  await cmd('Page.navigate',{url:origin+'?game='+game});
  await initialSettings(api);
  assert.equal(await evaluate("document.querySelector('.v-settings').dataset.settingsGame"),game);
  await setDifficulty(api,'Сложность игры',2);
  await evaluate("document.querySelector('.v-task-search input').focus()");
  await cmd('Input.insertText',{text:'Овощи'});
  const suggestion="[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent==='Овощи')";
  await until("!!("+suggestion+")");await evaluate(suggestion+".click()");
  const play="document.querySelector('.v-settings-footer [data-size=launch]:enabled')";
  await until('!!'+play);
  if(game==='sudoku'){
   if(api.themeIndex===0)await setThemeChoice(api,0);
   await evaluate("document.querySelector('.v-board-picker button').scrollIntoView({block:'center',behavior:'instant'})");
   const click=async expression=>{
    const point=await evaluate("(()=>{const b=("+expression+").getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()");
    for(const type of ['mousePressed','mouseReleased'])await cmd('Input.dispatchMouseEvent',{type,...point,button:'left',clickCount:1});
   };
   await click("document.querySelector('.v-board-picker .v-face-trigger')");
   await until("!!document.querySelector('.v-board-picker .v-face-menu:popover-open')");
   await click("[...document.querySelectorAll('.v-board-picker button')].find(e=>e.textContent==='3 × 3')");
   await until("document.querySelectorAll('.v-cell-grid>div').length===9");
   await evaluate(`(()=>{
    const timer=[...document.querySelectorAll('.challenge input[role=switch]')].find(input=>input.closest('label')?.textContent.includes('На время'));
    if(!timer.checked)timer.click();
   })()`);
  }
  if(game==='eye'){
   await setDifficulty(api,'Сложность материала',6);
   assert.equal(await evaluate("document.querySelectorAll('input[aria-label=\"Элементов на карте\"]').length"),0);
   await chooseSample(api,'3 на карте');
   await until("document.querySelectorAll('.scene-sample .eye-item').length===6");
   await chooseSample(api,'Слово');
   await until("document.querySelectorAll('.scene-sample .eye-item .v-game-copy').length===6");
   await chooseSample(api,'Картинка');
   await until("document.querySelectorAll('.scene-sample .eye-item :is(.v-bounded-artwork,.v-artwork)').length===6");
  }else if(game==='domino'){
   await chooseSample(api,'Слово');
   assert(!await evaluate("[...document.querySelectorAll('.scene-sample .v-face-menu button')].some(b=>b.textContent==='Точки')"));
   await chooseSample(api,'Картинка');
   await until("document.querySelectorAll('.bone-sample :is(.v-bounded-artwork,.v-artwork)').length===4");
  }
  await until('!!'+play);
  await screenshot('setup-'+game);
  await evaluate(play+'.click()');
  if(game==='sudoku'){
   await until("!!document.querySelector('[data-play-scene=sudoku] .sudoku-choice')");
   await until("document.querySelectorAll('.sudoku-cell').length===9");
   assert(await evaluate("(()=>{const grid=document.querySelector('.sudoku-grid'),r=grid.getBoundingClientRect();return [...grid.querySelectorAll('.sudoku-cell')].every((e,i)=>{const b=e.getBoundingClientRect();return Math.abs(b.left-r.left-grid.clientLeft-i%3*grid.clientWidth/3)<1&&Math.abs(b.top-r.top-grid.clientTop-Math.floor(i/3)*grid.clientHeight/3)<1&&Math.abs(b.width-grid.clientWidth/3)<1&&Math.abs(b.height-grid.clientHeight/3)<1})})()"),'Sudoku cells must fill the scene board in row order');
   if(api.themeIndex===0){
    assert(await evaluate(`(()=>{
     const stage=document.querySelector('.sudoku-stage');
     return stage.hasAttribute('data-phaser-background')&&getComputedStyle(stage).backgroundImage==='none';
    })()`),'Neutral Sudoku backdrop must be drawn by Phaser');
    await evaluate(`(()=>{
     const ctx=document.querySelector('[data-play-scene=sudoku] canvas').getContext('2d');
     const draw=ctx.drawImage;
     ctx.drawImage=function(image,...args){
      if(image.src?.endsWith('/assets/neutral/approved-paper-4k.webp')){
       this.drawImage=draw;
       this.canvas.dataset.testBackdropDrawn='true';
      }
      return draw.call(this,image,...args);
     };
    })()`);
    await until("!!document.querySelector('[data-play-scene=sudoku] canvas[data-test-backdrop-drawn]')");
   }
   await verifySudokuBoard(api);
   const clock="Number(document.querySelector('.toolbar-timer')?.dateTime.match(/^PT(\\d+)S$/)?.[1])";
   await evaluate("document.querySelector('button[aria-label=Пауза]').click()");
   const resume="document.querySelector('.overlay button[aria-label=Продолжить]')";
   await until('!!'+resume);
   const frozen=await evaluate(clock);
   assert(frozen>0,'Expected a running Sudoku countdown before pause');
   await new Promise(resolve=>setTimeout(resolve,1150));
   assert.equal(await evaluate(clock),frozen,'Sudoku countdown must stop during pause');
   await evaluate(resume+'.click()');
   await until(clock+'<'+frozen);
   await evaluate("document.querySelector('button[aria-label=\"Помощь в раунде\"]').click()");
   const before=await until(`(()=>{
    const button=[...document.querySelectorAll('.v-quick-panel:popover-open button')].find(e=>e.textContent.includes('Добавить 30 секунд'));
    if(!button)return null;
    const seconds=${clock};
    button.click();
    return seconds;
   })()`);
   await until(`[${before+30},${before+29}].includes(${clock})`);
   await evaluate("document.querySelector('.v-quick-panel:popover-open').hidePopover()");
   // Pick a blocked symbol for Enter so the keyboard step cannot finish the puzzle.
   const move=await evaluate(`(()=>{
    const cells=[...document.querySelectorAll('.sudoku-cell')];
    const choices=[...document.querySelectorAll('.sudoku-choice')].map(e=>e.getAttribute('aria-label'));
    for(const [i,cell] of cells.entries()){
     if(!cell.hasAttribute('data-sudoku-target'))continue;
     const blocked=new Set(cells.filter((e,j)=>e.disabled&&(i%3===j%3||Math.floor(i/3)===Math.floor(j/3))).map(e=>'Вставить '+e.querySelector('.sudoku-cell-sr').textContent));
     const wrong=choices.find(label=>blocked.has(label)),valid=choices.find(label=>!blocked.has(label));
     if(wrong&&valid)return {cell:cell.dataset.sudokuTarget,wrong,valid};
    }
   })()`);
   assert(move,'A Sudoku clue must block at least one symbol in an open cell');
   const empty='.sudoku-cell[data-sudoku-target='+JSON.stringify(move.cell)+']';
   const choice=label=>'.sudoku-choice[aria-label='+JSON.stringify(label)+']';
   const target="document.querySelector("+JSON.stringify(empty)+")";
   await evaluate(target+'.focus()');
   assert(await evaluate('document.activeElement==='+target),'Sudoku cell must be keyboard focusable');
   // Chromium synthesizes the native button click from Enter's character event.
   const enter={key:'Enter',code:'Enter',windowsVirtualKeyCode:13};
   const pressEnter=async()=>{
    await cmd('Input.dispatchKeyEvent',{type:'keyDown',...enter,text:'\r',unmodifiedText:'\r'});
    await cmd('Input.dispatchKeyEvent',{type:'keyUp',...enter});
   };
   await pressEnter();
   await until(target+".getAttribute('aria-selected')==='true'");
   await evaluate("document.querySelector("+JSON.stringify(choice(move.wrong))+").focus()");
   await pressEnter();
   await until(target+".classList.contains('has-conflict')");
   const checkCenter=await evaluate(`(()=>{
    const rect=document.querySelector('.sudoku-check').getBoundingClientRect();
    return {x:rect.x+rect.width/2,y:rect.y+rect.height/2};
   })()`);
   const checkIcon=await traceCanvasCard(api,'sudoku',checkCenter);
   await checkIcon.stop();
   for(const label of ['Очистить клетку','Проверить заполненные клетки']){
    const action='document.querySelector('+JSON.stringify('.sudoku-palette button[aria-label='+JSON.stringify(label)+']')+')';
    assert(await evaluate(`(()=>{
     const button=${action};
     button.focus();
     return document.activeElement===button
      && getComputedStyle(button).backgroundColor==='rgba(0, 0, 0, 0)'
      && getComputedStyle(button.firstElementChild).visibility==='hidden';
    })()`),label+' must retain keyboard focus and leave painting to the scene');
    await pressEnter();
    if(label==='Очистить клетку')await until("!"+target+".classList.contains('has-conflict')");
   }
   await until("document.querySelector('.sudoku-notice').textContent.includes('Все заполненные клетки верны')");
   await drag(api,choice(move.valid),empty,'sudoku');
   await until("!"+target+".classList.contains('has-conflict')&&"+target+".getAttribute('aria-label').endsWith("+JSON.stringify(', '+move.valid.replace(/^Вставить /,''))+")");
   const repeat="document.querySelector('.overlay button[aria-label=\"Ещё раз\"]')";
   if(await evaluate('!!'+repeat)){
    // A three-by-three puzzle can finish after a single correct placement.
    await evaluate(repeat+'.click()');
    const same="[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='С тем же материалом')";
    await until('!!('+same+')');
    await evaluate('('+same+').click()');
    await until("!document.querySelector('.overlay')&&!!document.querySelector('.sudoku-choice:enabled')");
   }
   await evaluate("document.querySelector('button[aria-label=\"Помощь в раунде\"]').click()");
   await evaluate("[...document.querySelectorAll('.v-quick-panel:popover-open label')].find(label=>label.textContent.startsWith('Осталось секунд')).querySelector('input[type=range]').focus()");
   for(const key of ['Home','ArrowRight'])for(const type of ['keyDown','keyUp'])await cmd('Input.dispatchKeyEvent',{type,key});
   await until("document.querySelector('.overlay')?.textContent.includes('Время закончилось')",8000);
   assert.equal(await evaluate(clock),0,'The expired Sudoku countdown must remain at zero');
   assert(await evaluate("!document.querySelector('.sudoku-play-content button:enabled')"),'No Sudoku move can be made after timeout');
   await screenshot(game);continue;
  }
  if(game==='domino'){
   await until("document.querySelectorAll('.domino-hand button').length===7");
   await until("!!document.querySelector('.domino-hand button:enabled')");
   if(await evaluate("!!document.querySelector('.domino-first')")){
    assert.equal(await evaluate("document.querySelectorAll('.domino-hand [data-playable]').length"),1);
    await drag(api,'.domino-hand button[data-playable]','.domino-first','domino');
   }
   await until("!!document.querySelector('.domino-line .bone-slot[data-vertical=true]')");
   assert.equal(await evaluate("document.querySelectorAll('.domino-end').length"),2);
   await until("(()=>{const line=document.querySelector('.domino-line'),field=line.getBoundingClientRect();return [...line.querySelectorAll('.bone-slot,.domino-end')].every(e=>{const box=e.getBoundingClientRect(),x=box.left+box.width/2-field.left,y=box.top+box.height/2-field.top;return Math.abs(x-parseFloat(e.style.left))<1&&Math.abs(y-parseFloat(e.style.top))<1&&x>=0&&x<=field.width&&y>=0&&y<=field.height})})()");
   await screenshot(game);continue;
  }
  await until("document.querySelector('.word-board canvas')?.width>100&&!!document.querySelector('.word-board button')");
  await new Promise(resolve=>setTimeout(resolve,550));
  await screenshot(game);
  const words=await evaluate("[...document.querySelectorAll('.word-board button')].map(b=>b.ariaLabel)");
  if(game==='eye'){
   assert.equal(await evaluate("document.querySelectorAll('.eye-sheet').length"),2);
   assert.equal(await evaluate("document.querySelectorAll('.eye-item .v-card-skin').length"),0);
   assert.equal(words.length,6);
   assert(await evaluate("[...document.querySelectorAll('.eye-sheet')].every(e=>getComputedStyle(e).borderRadius==='50%'&&e.clientWidth===e.clientHeight)"));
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
 await cmd('Page.navigate',{url:origin+'?game=domino'});
 await initialSettings(api);
 await evaluate("document.querySelector('.v-task-search input').focus()");
 await cmd('Input.insertText',{text:'Число'});
 const math="[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent==='Число — количество')";
 await until('!!('+math+')');await evaluate(math+'.click()');
 await until("document.querySelectorAll('.bone-sample .bone i').length===9");
 await chooseSample(api,'Число','numeric');
 await until("document.querySelectorAll('.bone-sample .v-game-copy').length===2&&document.querySelectorAll('.bone-sample i').length===6");
 await until("!!document.querySelector('.v-settings-footer [data-size=launch]:enabled')");
 await evaluate("document.querySelector('.v-settings-footer [data-size=launch]').click()");
 await until("!!document.querySelector('.domino-hand .bone')");
 assert(await evaluate(`[...document.querySelectorAll('.domino-hand .bone')].every(b=>{
  const [number,quantity]=b.querySelectorAll('.bone-half');
  return number.textContent.trim()===number.dataset.value&&quantity.querySelectorAll('i').length===Number(quantity.dataset.value)
 })`),'Numeric domino must launch the same number/quantity faces as the preview');

 // Long riddles and their answer must stay on the same row, inside the preview.
 await cmd('Page.navigate',{url:origin+'?game=matching'});
 await initialSettings(api);
 await setDifficulty(api,'Сложность игры',2);
 await evaluate("document.querySelector('.v-task-search input').focus()");
 await cmd('Input.insertText',{text:'Загадки'});
 const riddle="[...document.querySelectorAll('.v-task-suggestions button')].find(e=>e.querySelector('strong')?.textContent==='Загадки')";
 await until('!!('+riddle+')');
 await evaluate(riddle+'.click()');
 await until("!!document.querySelector('.v-sample[data-exercise=riddles] .v-game-copy-text')&&!!document.querySelector('.v-settings-footer [data-size=launch]:enabled')");
 await evaluate('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))');
 assert(await evaluate(`(()=>{
  const sample=document.querySelector('.v-sample[data-exercise=riddles]');
  const frame=sample.getBoundingClientRect();
  const [a,b]=[...sample.querySelectorAll('.v-sample-face')].map(e=>e.getBoundingClientRect());
  return b.left>a.right&&a.top>=frame.top-1&&b.bottom<=frame.bottom+1&&Math.abs(a.top+a.height/2-b.top-b.height/2)<3;
 })()`),'Riddle and answer must fit together');
 await screenshot('riddle-preview');
 await evaluate("document.querySelector('.v-settings-footer [data-size=launch]').click()");
 await until("!!document.querySelector('.v-matching-group .v-card-slot')");
 // Empty response slots are now painted in Phaser, not by the transparent
 // accessible DOM button. Preserve the visibility/opacity requirement on the
 // actual scene graphics, including disabled slots before a card is selected.
 await until(`(()=>{
  const slots=[...document.querySelectorAll('.v-matching-group .v-card-slot')];
  return slots.length>0&&slots.every(slot=>{
   const paint=JSON.parse(slot.dataset.scenePalettePaint||'null');
   return slot.disabled&&paint?.kind==='slot'&&paint.visible&&paint.alpha>.8
    &&paint.width>0&&paint.height>0&&Number(getComputedStyle(slot).opacity)===0;
  });
 })()`,60000);

 await screenshot('riddle-round');
}
