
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
 assert.equal(await evaluate("!!document.querySelector('.zg-task-dialog[open]')"),narrow,'Wrong task picker presentation');
 if(!narrow){
  assert(await evaluate("document.querySelector('#setup-drawer-list').classList.contains('zg-cascade')"),'Desktop cascade missing');
  await evaluate("(()=>{const root=document.querySelector('#setup-drawer-list>.drawer-level');const branch=[...root.querySelectorAll('.drawer-choice')].find(e=>e.querySelector('.drawer-more')&&e.getAttribute('aria-pressed')!=='true')||[...root.querySelectorAll('.drawer-choice')].find(e=>e.querySelector('.drawer-more'));branch?.click()})()");
  await until("document.querySelectorAll('#setup-drawer-list>.drawer-level').length>=2");
  assert(await evaluate("(()=>{const [a,b]=document.querySelectorAll('#setup-drawer-list>.drawer-level');const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();return y.top>x.top&&y.left>x.left&&y.left<x.right&&y.top<x.bottom&&y.width>x.width*.75})()"),'Subcategories do not overlay their parent');
 }

 assert(await evaluate("(()=>[...document.querySelectorAll('#setup-drawer-list .drawer-choice-row')].filter(e=>e.getBoundingClientRect().width>0&&getComputedStyle(e).visibility==='visible').every(e=>{const a=e.querySelector('.drawer-choice').getBoundingClientRect(),b=e.querySelector('.drawer-select').getBoundingClientRect();return b.left>=a.left-1&&b.right<=a.right+1&&b.top>=a.top-1&&b.bottom<=a.bottom+1}))()"),'Task selection outside card');
 await screenshot('workshop-task-'+width);
 await evaluate("document.querySelector('#setup-drawer-close').click()");
 await until("!document.querySelector('.zg-task-dialog[open]')&&!document.querySelector('#setup-main').classList.contains('drawer-open')");
 await evaluate("document.querySelector('#setup-game-trigger').click();");
 await until("!document.querySelector('#setup-game-options').hidden");
 await evaluate("document.querySelector('[data-game-choice=\"6\"]').click()");
 await until("!!document.querySelector('.zg-scene-sudoku .zg-approved-art')");
 await evaluate("document.querySelector('.zg-scene-sudoku .zg-preview-trigger').click()");
 await until("!document.querySelector('.zg-scene-sudoku .zg-preview-options').hidden");
 assert(await evaluate("document.querySelectorAll('.zg-scene-sudoku .zg-preview-options .zg-face-option').length===4"),'Missing board size options');
 await evaluate("document.querySelector('.zg-scene-sudoku .zg-preview-trigger').click()");
 await until("document.querySelector('.zg-scene-sudoku .zg-preview-options').hidden");
 const size=await evaluate("document.querySelector('.zg-scene-sudoku .zg-grid').getAttribute('aria-label')");
 await until("!document.querySelector('#setup-fan-slot').getAttribute('aria-busy')||document.querySelector('#setup-fan-slot').getAttribute('aria-busy')==='false'",45000);
 const blank=await evaluate("document.querySelectorAll('.zg-scene-sudoku .zg-grid-cell:empty').length");
 await evaluate("(()=>{const e=document.querySelector('#setup-game-level');e.value='5';e.dispatchEvent(new Event('input'))})()");
 assert.equal(await evaluate("document.querySelector('.zg-scene-sudoku .zg-grid').getAttribute('aria-label')"),size,'Sudoku difficulty changed field size');
 await until("document.querySelectorAll('.zg-scene-sudoku .zg-grid-cell:empty').length>="+blank);
 assert(await evaluate("document.documentElement.scrollWidth<=innerWidth+2"),'Workshop horizontal overflow');
 const overlap=await evaluate("(()=>{const a=document.querySelector('#setup-fan-slot').getBoundingClientRect(),b=document.querySelector('.setup-difficulties').getBoundingClientRect();return a.bottom>b.top+2})()");
 assert(!overlap,'Workshop preview overlaps difficulty controls');
 await screenshot('workshop-sudoku-'+width);
 return {game:'workshop',width,height,taskPicker:true,sharedCards:true,sudokuIndependent:true};
}
