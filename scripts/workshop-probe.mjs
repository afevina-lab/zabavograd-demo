
import assert from 'node:assert/strict';
export async function verifyWorkshop(api,width,height){
 const {cmd,evaluate,until,screenshot,origin}=api;
 await cmd('Page.navigate',{url:origin+'preview/gui-workshop/index.html?tab=setup'});
 await until("!document.querySelector('#setup')?.hidden&&document.querySelectorAll('#setup-word-chips .setup-word').length>=3",45000);
 await until("!!document.querySelector('#setup-fan-slot .shared-card-svg')",20000);
 assert.equal(await evaluate("document.querySelectorAll('#setup .zg-section-medallion').length"),3,'Approved section medallions missing');
 assert(await evaluate("!!document.querySelector('.zg-game-medallion .zg-medallion-window-rim')"),'Main cartouche window frame missing');
 await evaluate("document.querySelector('#setup-task-trigger').click()");
 await until("document.querySelectorAll('#setup-drawer-list .drawer-choice').length>=6");
 const narrow=width<=950||height<=480;
 assert.equal(await evaluate("!!document.querySelector('.zg-task-dialog[open]')"),narrow,'Wrong task picker presentation');
 assert(await evaluate("(()=>[...document.querySelectorAll('#setup-drawer-list .drawer-choice-row')].filter(e=>e.getBoundingClientRect().width>0).every(e=>{const a=e.querySelector('.drawer-choice').getBoundingClientRect(),b=e.querySelector('.drawer-select').getBoundingClientRect();return b.left>=a.left-1&&b.right<=a.right+1&&b.top>=a.top-1&&b.bottom<=a.bottom+1}))()"),'Task selection outside card');
 await screenshot('workshop-task-'+width);
 await evaluate("document.querySelector('#setup-drawer-close').click()");
 await until("!document.querySelector('.zg-task-dialog[open]')&&!document.querySelector('#setup-main').classList.contains('drawer-open')");
 await evaluate("document.querySelector('#setup-game-trigger').click();");
 await until("!document.querySelector('#setup-game-options').hidden");
 await evaluate("document.querySelector('[data-game-choice=\"6\"]').click()");
 await until("!!document.querySelector('.zg-scene-sudoku .zg-approved-art')");
 const size=await evaluate("document.querySelector('.zg-scene-sudoku .zg-board-wrap select').value");
 await until("!document.querySelector('#setup-fan-slot').getAttribute('aria-busy')||document.querySelector('#setup-fan-slot').getAttribute('aria-busy')==='false'",45000);
 const blank=await evaluate("document.querySelectorAll('.zg-scene-sudoku .zg-grid-cell:empty').length");
 await evaluate("(()=>{const e=document.querySelector('#setup-game-level');e.value='5';e.dispatchEvent(new Event('input'))})()");
 assert.equal(await evaluate("document.querySelector('.zg-scene-sudoku .zg-board-wrap select').value"),size,'Sudoku difficulty changed field size');
 await until("document.querySelectorAll('.zg-scene-sudoku .zg-grid-cell:empty').length>="+blank);
 assert(await evaluate("document.documentElement.scrollWidth<=innerWidth+2"),'Workshop horizontal overflow');
 const overlap=await evaluate("(()=>{const a=document.querySelector('#setup-fan-slot').getBoundingClientRect(),b=document.querySelector('.setup-difficulties').getBoundingClientRect();return a.bottom>b.top+2})()");
 assert(!overlap,'Workshop preview overlaps difficulty controls');
 await screenshot('workshop-sudoku-'+width);
 return {game:'workshop',width,height,taskPicker:true,sharedCards:true,sudokuIndependent:true};
}
