import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
const page=await browser.newPage();
const failed=[], requests=[], errors=[];page.on('response',r=>{if(r.status()>=400&&r.url().startsWith('http://127.0.0.1:8765/'))errors.push(r.status()+' '+r.url())});
page.on('pageerror',e=>failed.push(e.message));page.on('request',r=>requests.push(r.url()));
for(const [width,height] of [[1920,1080],[1366,768],[844,390],[390,844]]){
 console.log('Viewport',width,height);await page.setViewportSize({width,height});
 await page.goto('http://127.0.0.1:8765/preview/gui-workshop/');
 assert(!failed.length,'Initial script error: '+failed.join('\n'));
 assert(await page.locator('link[rel=stylesheet]').getAttribute('href').then(v=>v.includes('?v=')),'Unversioned stylesheet');assert(await page.locator('script[src^="ui.js"]').getAttribute('src').then(v=>v.includes('?v=')),'Unversioned script');const trigger=await page.locator('#theme-trigger').boundingBox(),thumb=await page.locator('#theme-trigger img').boundingBox();assert(trigger.width<=145&&trigger.height<=43&&thumb.width<=145&&thumb.height<=43,'Theme thumbnail escaped: '+JSON.stringify({trigger,thumb}));
 assert(!(await page.locator('#theme-options').isVisible()));await page.locator('#theme-trigger').click();await page.locator('#theme-options').waitFor({state:'visible'});await page.waitForTimeout(200);const gallery=await page.locator('#theme-options').boundingBox();assert(gallery.x>=-1&&gallery.x+gallery.width<=width+1,'Theme gallery exceeds viewport: '+JSON.stringify(gallery));await page.locator('[data-choice=forest]').click();assert(!(await page.locator('#theme-options').isVisible()));assert.equal(await page.locator('[data-choice=forest]').getAttribute('aria-pressed'),'true');await page.evaluate(()=>document.fonts.ready);assert(await page.evaluate(()=>[...document.fonts].some(f=>f.family==='Akt'&&f.status==='loaded')),'Akt font not loaded');assert(await page.locator('.album').evaluate(e=>getComputedStyle(e,'::before').backgroundImage.includes('paper-grain.webp')));assert(await page.locator('.heart-art img').evaluate(e=>e.complete&&e.naturalWidth>0));
 await page.locator('#task-trigger').click();assert(await page.locator('#task-options').isVisible());await page.locator('[data-task="Чтение"]').click();assert.equal(await page.locator('#task-value').textContent(),'Чтение');assert(!(await page.locator('#task-options').isVisible()));
 await page.locator('.search input').click();assert.equal(await page.locator('.search input').evaluate(e=>getComputedStyle(e).outlineStyle),'none');
 await page.screenshot({path:'screens/components-'+width+'.png'});
 if(width>height){const d=await page.evaluate(()=>({document:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],viewport:[innerWidth,innerHeight],samples:[...document.querySelectorAll('.sample')].map(e=>[e.clientHeight,e.scrollHeight]),album:document.querySelector('.album').getBoundingClientRect().toJSON()}));assert(d.document[0]<=width+2&&d.document[1]<=height+2&&d.samples.every(([c,s])=>s<=c+3),'Components overflow '+width+' '+JSON.stringify(d))}
 await page.locator('#timer').click();assert(await page.locator('#limit-pop').isVisible());assert.equal(await page.locator('#timer').getAttribute('class'),'limit');
 await page.locator('#limit-value').focus();await page.keyboard.press('End');assert(await page.locator('#timer').evaluate(e=>e.classList.contains('active')));
 await page.locator('#lives').click();await page.locator('#limit-value').focus();await page.keyboard.press('Home');await page.keyboard.press('ArrowRight');assert.equal(await page.locator('#heart-count').textContent(),'3');
 await page.locator('[data-tab=motion]').click();assert(!(await page.locator('#limit-pop').isVisible()));
 await page.locator('.pair .face').click();await page.locator('.pair [data-value=outline]').click();assert(await page.locator('.pair img').evaluate(e=>e.src.endsWith('outline.webp')));
 await page.locator('.center .caption-toggle').click();assert((await page.locator('.caption-toggle').textContent()).includes('лиса'));
 await page.locator('#syllables').check();assert((await page.locator('.caption-toggle').textContent()).includes('ли-са'));assert(await page.locator('.caption-remove').isVisible());await page.locator('.caption-remove').click();assert.equal(await page.locator('.caption-toggle').textContent(),'Без подписей');await page.locator('.center .caption-toggle').click();
 await page.locator('.back .face').click();assert(await page.locator('.back .face-pop').isVisible());await page.locator('.back [data-value=shapes]').click();assert(await page.locator('.back-mark').evaluate(e=>e.classList.contains('shape')));
 await page.waitForTimeout(300);
 await page.screenshot({path:'screens/motion-'+width+'.png'});
 await page.locator('#theme-trigger').click();await page.screenshot({path:'screens/themes-'+width+'.png'});await page.locator('[data-choice=space]').click();assert.equal(await page.locator('html').getAttribute('data-theme'),'space');await page.screenshot({path:'screens/space-'+width+'.png'});
 if(width>height){const overflow=await page.evaluate(()=>document.documentElement.scrollHeight>innerHeight+2||document.documentElement.scrollWidth>innerWidth+2);assert(!overflow,'Motion overflow '+width)}
}
assert(!failed.length,failed.join('\n'));assert(!errors.length,errors.join('\n'));assert(!requests.some(r=>/library\.json|semantic-graph\.json/.test(r)),'Unexpected library download');await page.setViewportSize({width:1366,height:768});
await page.goto('http://127.0.0.1:8765/preview/gui-workshop/');
await page.locator('[data-tab=card-gallery]').click();
await page.locator('.workshop-card').first().waitFor();
const metrics=await page.evaluate(()=>fetch('card-metrics.json').then(r=>r.json()));console.log('Coverage',JSON.stringify(metrics));assert(metrics.complete,'Could not measure all original Plotcaster corners');for(const m of Object.values(metrics.motifs)){assert(m.size>0&&m.size<=60);assert(Math.abs(m.coverage-metrics.target)<.10)}
assert.equal(await page.locator('.workshop-card').count(),8);
assert(await page.locator('.workshop-card').evaluateAll(cards=>cards.every(c=>c.querySelectorAll('.pc-corner').length===4&&new Set([...c.querySelectorAll('.pc-corner')].map(e=>e.dataset.size)).size===1)));
await page.locator('[data-card-theme=autumn]').click();
assert(await page.locator('.workshop-card > svg').evaluateAll(cards=>cards.every(c=>c.dataset.motif==='oak')));
await page.locator('[data-card-palette="2"]').click();
assert.equal(await page.locator('[data-card-palette="2"]').getAttribute('aria-pressed'),'true');
await page.locator('#card-compare').click();
assert.equal(await page.locator('.workshop-card').count(),8);assert(await page.locator('.workshop-card').evaluateAll(cards=>cards.every(c=>c.querySelectorAll('.pc-corner').length===4&&new Set([...c.querySelectorAll('.pc-corner')].map(e=>e.dataset.size)).size===1)));assert(await page.locator('.workshop-card > svg').evaluateAll((cards,target)=>cards.every(c=>Math.abs(Number(c.dataset.measured)-target)<.10),metrics.target));
const loaded=await page.evaluate(async()=>{const urls=[...new Set([...document.querySelectorAll('.pc-corner image')].map(i=>i.getAttribute('href')))];return Promise.all(urls.map(async url=>{const img=new Image();img.src=url;try{await img.decode();return [url,img.naturalWidth]}catch{return [url,0]}}))});console.log('Original images browser decode',JSON.stringify(loaded));assert(loaded.every(x=>x[1]>0),'Plotcaster images did not load in browser');
await page.screenshot({path:'screens/card-themes.png'});
await page.locator('#card-compare').click();
await page.screenshot({path:'screens/card-detail.png'});
assert(!failed.length,failed.join('\n'));
assert(!errors.length,errors.join('\n'));
await browser.close();
