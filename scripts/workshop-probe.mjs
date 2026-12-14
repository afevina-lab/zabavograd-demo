
import assert from 'node:assert/strict';
export async function verifyWorkshop(api,width,height){
 const {cmd,evaluate,until,screenshot,origin}=api;
 await cmd('Page.navigate',{url:origin+'preview/gui-workshop/index.html?tab=setup'});
 await until("!document.querySelector('#setup')?.hidden&&document.querySelectorAll('#setup-word-chips .setup-word').length>=3",45000);
 await until("!!document.querySelector('#setup-fan-slot .shared-card-svg')",20000);
 assert.equal(await evaluate("document.querySelectorAll('#setup .zg-section-medallion').length"),3,'Approved section medallions missing');
 assert(await evaluate("!!document.querySelector('.zg-game-medallion .zg-medallion-window-rim')"),'Main cartouche window frame missing');
 await until("(()=>{const a=document.querySelector('.album').getBoundingClientRect(),b=document.querySelector('#setup-game-trigger').getBoundingClientRect();return Math.abs(a.left+a.width/2-b.left-b.width/2)<2&&Math.abs(a.top+1+(parseFloat(getComputedStyle(document.querySelector('.album')).getPropertyValue('--rim-size'))+1)/2-b.top-b.height/2)<2})()");
 assert(await evaluate("Array.from(document.querySelectorAll('#setup .zg-section-medallion')).every(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>60&&r.height>20&&s.display!=='none'&&s.visibility==='visible'&&s.opacity==='1'})"),'Section medallions not visibly rendered');
 assert(await evaluate("Array.from(document.querySelectorAll('#setup h2.zg-medallion-section')).every(e=>{const a=e.parentElement.getBoundingClientRect(),b=e.getBoundingClientRect();return Math.abs(a.left+a.width/2-b.left-b.width/2)<2&&Math.abs(a.top-b.top-b.height/2)<2})"),'Section title not centered on the top border');
 const slotBefore=await evaluate("document.querySelector('.zg-material-content').getBoundingClientRect().height");
 assert(await evaluate("!!document.querySelector('.zg-material-content>#zg-material-status')"),'Material status outside footer slot');
 await evaluate("(()=>{const e=document.querySelector('#setup-material-level');e.value=e.value==='4'?'3':'4';e.dispatchEvent(new Event('input'))})()");
 await until("document.querySelector('#zg-material-status').dataset.state==='loading'||document.querySelector('#setup-fan-slot').getAttribute('aria-busy')==='false'");
 assert.equal(await evaluate("document.querySelector('.zg-material-content').getBoundingClientRect().height"),slotBefore,'Material slot changed size while filtering');
 await until("document.querySelector('#setup-fan-slot').getAttribute('aria-busy')==='false'",45000);
 assert.equal(await evaluate("document.querySelector('.zg-material-content').getBoundingClientRect().height"),slotBefore,'Material slot changed size after filtering');
 assert(await evaluate("Array.from(document.querySelectorAll('#zg-advanced-material .zg-add-group')).some(e=>e.textContent.includes('Исключение'))"),'Missing additional material rules');
 await evaluate("Array.from(document.querySelectorAll('#zg-advanced-material .zg-add-group')).find(e=>e.textContent.includes('Дополнительное правило')).click()");
 assert(await evaluate("!!document.querySelector('#zg-advanced-material .zg-advanced-row .zg-select-trigger')"),'Additional rule editor missing');
 await evaluate("document.querySelector('#zg-advanced-material .zg-rule-remove').click()");
 await until("document.querySelector('#setup-fan-slot').getAttribute('aria-busy')==='false'",45000);
 await evaluate("document.querySelector('#setup-task-trigger').click()");
 await until("document.querySelectorAll('#setup-drawer-list .drawer-choice').length>=1");
 const narrow=width<=950||height<=480;
 assert(await evaluate("!document.querySelector('.zg-task-dialog input[type=search]')&&!!document.querySelector('#zg-task-search-submit')"),'Task search must not be duplicated in the picker');
 assert(await evaluate("!!document.querySelector('.zg-task-toolbar #setup-selected-tasks .zg-selected-task-chip .setup-word-remove')&&getComputedStyle(document.querySelector('.zg-selected-task-chip .setup-word-remove')).opacity==='1'"),'Selected task removal must always be visible');
 assert(await evaluate("document.querySelector('.zg-task-dialog')?.matches(':modal')"),'Task picker must be in the browser top layer');
 assert.equal(await evaluate("!!document.querySelector('.zg-desktop-task-dialog[open]')"),!narrow,'Wrong task picker presentation');
 if(!narrow){
  assert(await evaluate("document.querySelector('#setup-drawer-list').classList.contains('zg-cascade')"),'Desktop cascade missing');
  await evaluate("document.querySelector('.zg-crumb-button').click()");
  assert(await evaluate("(()=>{const a=document.querySelector('.album').getBoundingClientRect(),b=document.querySelector('.zg-desktop-task-dialog').getBoundingClientRect();return b.left>=a.left+1&&b.right<=a.right-1&&b.top>=a.top+1&&b.bottom<=a.bottom-1})()"),'Task overlay extends beyond menu frame');
  assert(await evaluate("(()=>{const g=document.querySelector('.zg-level-current .drawer-level-grid');if(g.clientHeight<220)return true;return g.scrollHeight<=g.clientHeight+1&&[...g.querySelectorAll('.drawer-choice')].every(e=>e.getBoundingClientRect().bottom<=g.getBoundingClientRect().bottom+1)})()"),'Root categories should fit without scrolling when space permits');
  assert(await evaluate("(()=>{const a=document.querySelector('#setup-drawer-list').getBoundingClientRect(),b=document.querySelector('.zg-level-current').getBoundingClientRect();return b.width>=a.width*.94&&b.height>=a.height*.94})()"),'Root task grid must use available dialog space');
  await evaluate("document.querySelector('.zg-level-current .drawer-choice:has(.drawer-more)').click()");
  await until("document.querySelectorAll('#setup-drawer-list>.drawer-level').length>=2");
  assert(await evaluate("(()=>{const p=document.querySelector('.zg-level-parent'),c=document.querySelector('.zg-level-current'),a=p.getBoundingClientRect(),b=c.getBoundingClientRect();return getComputedStyle(p.querySelector('.drawer-level-grid')).visibility==='visible'&&b.left<a.right&&b.right>a.left&&b.top<a.bottom&&b.bottom>a.top})()"),'Active panel must overlap visible parent cards');
  const branchPoints=await evaluate("(()=>{const c=document.querySelector('.zg-level-current').getBoundingClientRect(),t=document.querySelector('.zg-task-toolbar').getBoundingClientRect();return {child:{x:Math.round(c.left+c.width/2),y:Math.round(c.top+c.height/2)},toolbar:{x:Math.round(t.left+t.width/2),y:Math.round(t.top+12)}}})()");
  await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',...branchPoints.child});
  await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',...branchPoints.toolbar});
  await until("document.querySelectorAll('#setup-drawer-list>.drawer-level').length===1&&document.querySelector('.zg-task-dialog').open");
  // Move the real pointer back to the root category before reopening it.
  // DOM click() alone leaves the mouse over the toolbar and is not a real hover interaction.
  await new Promise(resolve=>setTimeout(resolve,250));
  const anchor=await evaluate("(()=>{const b=document.querySelector('.zg-level-current .drawer-choice:has(.drawer-more)'),r=b.getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}})()");
  await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',...anchor});
  await until("document.querySelectorAll('#setup-drawer-list>.drawer-level').length>=2");
  const childHeader=await evaluate("(()=>{const c=document.querySelector('.zg-level-current .zg-level-tab').getBoundingClientRect();return {x:Math.round(c.left+c.width/2),y:Math.round(c.top+c.height/2)}})()");
  await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',...childHeader});
  await new Promise(resolve=>setTimeout(resolve,520));
  assert(await evaluate("document.querySelectorAll('#setup-drawer-list>.drawer-level').length>=2&&document.querySelector('.zg-task-dialog').open"),'Reopened branch must stay open while pointer is inside');
  // A collapsed branch must still know its original path on every subsequent click.
  const key=await evaluate("document.querySelector('.zg-level-parent .drawer-choice[aria-pressed=true]').dataset.path");
  for(let i=0;i<2;i++){
   await evaluate("document.querySelector('#setup-drawer-back').click()");
   await until("document.querySelectorAll('#setup-drawer-list>.drawer-level').length===1");
   await evaluate("(()=>{const b=[...document.querySelectorAll('.zg-level-current .drawer-choice')].find(e=>e.dataset.path==="+JSON.stringify(key)+");b.click()})()");
   await until("document.querySelectorAll('#setup-drawer-list>.drawer-level').length===2");
   assert.equal(await evaluate("document.querySelector('.zg-level-parent .drawer-choice[aria-pressed=true]').dataset.path"),key,'Reopening must retain the original branch identity');
  }


 }


 assert(await evaluate("(()=>[...document.querySelectorAll('#setup-drawer-list .drawer-choice-row')].filter(e=>e.getBoundingClientRect().width>0&&getComputedStyle(e).visibility==='visible').every(e=>{const a=e.querySelector('.drawer-choice').getBoundingClientRect(),b=e.querySelector('.drawer-select').getBoundingClientRect();return b.left>=a.left-1&&b.right<=a.right+1&&b.top>=a.top-1&&b.bottom<=a.bottom+1}))()"),'Task selection outside card');
 await screenshot('workshop-task-'+width);
 await evaluate("document.querySelector('#zg-task-confirm').click()");
 await until("!document.querySelector('.zg-task-dialog[open]')&&!document.querySelector('#setup-main').classList.contains('drawer-open')");

 if(!narrow){
  await evaluate("document.querySelector('#setup-task-trigger').click()");
  await until("document.querySelector('.zg-task-dialog').open");
  const points=await evaluate("(()=>{const d=document.querySelector('.zg-task-dialog').getBoundingClientRect(),t=document.querySelector('#setup-task-trigger').getBoundingClientRect();return {inside:{x:Math.round(d.left+d.width/2),y:Math.round(d.top+15)},trigger:{x:Math.round(t.left+t.width/2),y:Math.round(t.top+t.height/2)},outside:{x:1,y:1}}})()");
  await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',...points.inside});
  await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',...points.trigger});
  await new Promise(resolve=>setTimeout(resolve,320));
  assert(await evaluate("document.querySelector('.zg-task-dialog').open"),'Returning to task trigger must keep picker open');
  await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',...points.outside});
  await until("!document.querySelector('.zg-task-dialog').open");
 }
 assert(await evaluate("document.querySelectorAll('#zg-main-task-chips .zg-main-task-chip').length>=1"),'Missing selected task chips in main menu');
 assert(await evaluate("document.querySelector('#setup-task-path').textContent===''&&getComputedStyle(document.querySelector('#setup-task-path')).display==='none'"),'Main task trigger must not duplicate the category path');
 await evaluate("document.querySelector('#zg-main-task-chips .setup-word-remove').click()");
 assert(await evaluate("document.querySelector('#zg-main-task-chips').hidden&&document.querySelector('#setup-play').disabled&&document.querySelector('#zg-material-status').dataset.state==='task'"),'Removing the last selected task must not silently restore it');

 await evaluate("document.querySelector('#setup-game-trigger').click();");
 await until("!document.querySelector('#setup-game-options').hidden");
 await evaluate("document.querySelector('[data-game-choice=\"2\"]').click()");
 await until("document.querySelectorAll('.zg-scene-sorting .zg-tray').length>=2");
 await until("document.querySelector('#setup-fan-slot').getAttribute('aria-busy')==='false'",45000);
 assert(await evaluate("document.querySelector('.zg-add-preview-group')?.closest('#setup-fan-slot')!==null&&document.querySelector('.zg-group-meaning').hidden"),'Sorting controls must be in the preview');
 assert(await evaluate("document.querySelectorAll('.zg-scene-sorting .zg-tray-head .zg-rename-group').length===document.querySelectorAll('.zg-scene-sorting .zg-tray').length"),'Missing inline group name editors');
 await evaluate("(()=>{for(let i=0;i<5&&document.querySelectorAll('.zg-scene-sorting .zg-tray').length>1;i++)document.querySelector('.zg-scene-sorting .zg-tray .zg-remove-group:not([hidden])')?.click()})()");
 await until("document.querySelectorAll('.zg-scene-sorting .zg-tray').length===1&&!document.querySelector('.zg-reject-zone').hidden");
 await evaluate("(()=>{const s=document.querySelector('.zg-tray-picker select');s.value='catalog:category:Растительный мир и грибы/Цветы';s.dispatchEvent(new Event('change'))})()");
 await until("document.querySelector('#setup-fan-slot').getAttribute('aria-busy')==='false'",45000);
 assert(await evaluate("!!document.querySelector('#setup-word-chips [data-matches-group=true]')&&!!document.querySelector('#setup-word-chips [data-matches-group=false]')"),'Single group must have both matching and nonmatching canonical material');
 await screenshot('workshop-sorting-single-'+width);
 await evaluate("document.querySelector('.zg-add-preview-group').click()");
 await until("document.querySelectorAll('.zg-scene-sorting .zg-tray').length===2&&document.querySelector('.zg-reject-zone').hidden");
 await evaluate("document.querySelector('#setup-game-trigger').click()");
 await until("!document.querySelector('#setup-game-options').hidden");
 await evaluate("document.querySelector('[data-game-choice=\"6\"]').click()");
 await until("!!document.querySelector('.zg-scene-sudoku .zg-simple-cell')");
 assert(await evaluate("!document.querySelector('.zg-scene-sudoku .zg-approved-art')"),'Sudoku cell preview must use the simple grid style');
 await until("document.querySelector('#setup-fan-slot').getAttribute('aria-busy')==='false'",45000);
 if(await evaluate("!!document.querySelector('.zg-scene-sudoku .zg-cell-caption-toggle:not([hidden])')")){
  await evaluate("document.querySelector('.zg-scene-sudoku .zg-cell-caption-toggle').click()");
  assert(await evaluate("document.querySelector('.zg-scene-sudoku .zg-cell-caption-toggle').getAttribute('aria-pressed')==='true'"),'Caption toggle did not enable caption');
  await evaluate("document.querySelector('.zg-scene-sudoku .zg-cell-caption-toggle').click()");
  assert(await evaluate("document.querySelector('.zg-scene-sudoku .zg-cell-caption-toggle').getAttribute('aria-pressed')==='false'"),'Caption toggle did not remove caption');
 }
 await evaluate("(()=>{const b=document.querySelector('.zg-scene-sudoku .zg-preview-trigger');if(b.getAttribute('aria-expanded')!=='true')b.click()})()");
 await until("!document.querySelector('.zg-scene-sudoku .zg-preview-options').hidden");
 // Material computation and face updates must not dismiss the active field editor.
 await until("document.querySelector('#setup-fan-slot').getAttribute('aria-busy')==='false'",45000);
 await evaluate("document.dispatchEvent(new CustomEvent('workshop-face-change'))");
 await evaluate("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))");
 assert(await evaluate("document.querySelector('.zg-scene-sudoku .zg-preview-trigger').getAttribute('aria-expanded')==='true'&&!document.querySelector('.zg-scene-sudoku .zg-preview-options').hidden"),'Material refresh dismissed the open Sudoku editor');
 assert(await evaluate("document.querySelectorAll('.zg-scene-sudoku .zg-preview-options .zg-face-option').length===4"),'Missing board size options');
 await evaluate("document.querySelector('.zg-scene-sudoku .zg-preview-options .zg-face-option').click()");
 assert(await evaluate("document.querySelector('.zg-scene-sudoku .zg-grid-cell')&&document.querySelectorAll('.zg-scene-sudoku .zg-grid-cell:not([data-exiting=true])').length===9"),'Sudoku size option did not apply');
 await evaluate("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))");
 await until("document.querySelector('.zg-scene-sudoku .zg-preview-options').hidden");
 const size=await evaluate("document.querySelector('.zg-scene-sudoku .zg-grid').getAttribute('aria-label')");
 await until("!document.querySelector('#setup-fan-slot').getAttribute('aria-busy')||document.querySelector('#setup-fan-slot').getAttribute('aria-busy')==='false'",45000);
 assert(await evaluate("document.querySelector('.zg-scene-sudoku .zg-sudoku').getBoundingClientRect().width<=236"),'Sudoku preview too large');
 // Count logical blanks, not temporary empty/ghost cells from the resize animation.
 const logicalBlanks="document.querySelectorAll('.zg-scene-sudoku .zg-grid-cell[data-blank=true]:not([data-exiting=true])').length";
 const activeCells="document.querySelectorAll('.zg-scene-sudoku .zg-grid-cell:not([data-exiting=true])').length";
 await evaluate("(()=>{const e=document.querySelector('#setup-game-level');e.value='1';e.dispatchEvent(new Event('input'))})()");
 await until(logicalBlanks+"===1");
 assert.equal(await evaluate(activeCells),9,'Unexpected cell count at easy difficulty');
 await evaluate("(()=>{const e=document.querySelector('#setup-game-level');e.value='5';e.dispatchEvent(new Event('input'))})()");
 assert.equal(await evaluate("document.querySelector('.zg-scene-sudoku .zg-grid').getAttribute('aria-label')"),size,'Sudoku difficulty changed field size');
 await until(logicalBlanks+"===3");
 assert.equal(await evaluate(activeCells),9,'Unexpected cell count at hard difficulty');
 await until("!document.querySelector('.zg-scene-sudoku [data-exiting=true],.zg-scene-sudoku .zg-cell-ghost')");
 assert.equal(await evaluate("document.querySelectorAll('.zg-scene-sudoku .zg-grid-cell:empty').length"),3,'Rendered blanks differ from logical blanks after animations');
 assert(await evaluate("document.documentElement.scrollWidth<=innerWidth+2"),'Workshop horizontal overflow');
 const overlap=await evaluate("(()=>{const a=document.querySelector('#setup-fan-slot').getBoundingClientRect(),b=document.querySelector('.setup-difficulties').getBoundingClientRect();return a.bottom>b.top+2})()");
 assert(!overlap,'Workshop preview overlaps difficulty controls');
 await screenshot('workshop-sudoku-'+width);
 return {game:'workshop',width,height,taskPicker:true,sharedCards:true,sudokuIndependent:true};
}
