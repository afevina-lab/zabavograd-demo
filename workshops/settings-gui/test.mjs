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
 assert(!(await page.locator('#theme-options').isVisible()));await page.locator('#theme-trigger').click();await page.locator('#theme-options').waitFor({state:'visible'});await page.waitForTimeout(200);const gallery=await page.locator('#theme-options').boundingBox();assert(gallery.x>=-1&&gallery.x+gallery.width<=width+1,'Theme gallery exceeds viewport: '+JSON.stringify(gallery));await page.locator('[data-choice=forest]').click();assert(!(await page.locator('#theme-options').isVisible()));assert.equal(await page.locator('[data-choice=forest]').getAttribute('aria-pressed'),'true');await page.evaluate(()=>document.fonts.ready);assert(await page.evaluate(()=>[...document.fonts].some(f=>f.family==='Akt'&&f.status==='loaded')),'Akt font not loaded');assert(await page.locator('.album').evaluate(e=>{const s=getComputedStyle(e,'::before');return s.backgroundImage.includes('paper-grain.webp')&&!s.backgroundImage.includes('approved-paper')&&s.backgroundRepeat.split(',').every(v=>v.trim()==='no-repeat')}));
 const joint=await page.evaluate(()=>{const a=document.querySelector('.album'),t=document.querySelector('.tabs button[aria-selected=true]'),as=getComputedStyle(a),ts=getComputedStyle(t),p=getComputedStyle(t,'::before'),bridge=getComputedStyle(t,'::after'),r=t.getBoundingClientRect(),ar=a.getBoundingClientRect();return {sameBorder:as.borderTopColor===ts.borderTopColor&&as.borderTopWidth===ts.borderTopWidth,sameFrame:as.backgroundImage===ts.backgroundImage,open:p.borderBottomWidth==='0px',bridge:parseFloat(bridge.height),gap:ar.top-r.bottom,innerExtension:-parseFloat(p.bottom),rim:parseFloat(as.getPropertyValue('--rim-size'))}});assert(joint.sameBorder&&joint.sameFrame&&joint.open&&joint.bridge>=joint.rim+2&&joint.innerExtension>joint.rim&&Math.abs(joint.gap)<2,'Tab/album joint '+JSON.stringify(joint));assert(await page.locator('.heart-art img').evaluate(e=>e.complete&&e.naturalWidth>0));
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
const metrics=await page.evaluate(()=>fetch('card-metrics.json').then(r=>r.json()));console.log('Coverage',JSON.stringify(metrics));assert(metrics.measured===12,'Not enough original Plotcaster corners measured');for(const m of Object.values(metrics.motifs).filter(m=>m.coverage!=null)){assert(m.size>0&&m.size<=56);assert(Math.abs(m.coverage-metrics.target)<.10)}
assert.equal(await page.locator('.workshop-card').count(),8);
assert.equal(await page.locator('[data-role-index]').count(),7);
const art=()=>page.locator('.workshop-card .card-artwork').first().evaluate(e=>['x','y','width','height'].map(k=>e.getAttribute(k)));
const original=await art();
assert(await page.locator('.card-artwork[data-variant=picture]').evaluate(e=>{const s=getComputedStyle(e);return s.opacity==='1'&&s.mixBlendMode==='normal'&&s.filter.includes('saturate(1.18)')}));
assert(await page.locator('.card-artwork[data-variant=outline]').evaluate(e=>getComputedStyle(e).filter==='none'));
await page.screenshot({path:'screens/card-paper-colors.png'});
await page.locator('#card-motif').selectOption('oak');
await page.locator('[data-card-theme=autumn]').click();assert.equal(await page.locator('#card-motif').inputValue(),'oak');
assert(await page.locator('.workshop-card').evaluateAll(cards=>cards.every(c=>c.querySelectorAll('.pc-corner').length===4&&new Set([...c.querySelectorAll('.pc-corner')].map(e=>e.dataset.size)).size===1&&c.querySelector('.card-corner-layer').getAttribute('clip-path').endsWith('inner)'))));
assert.deepEqual(await art(),original);
assert.equal(await page.locator('#card-motif option').count(),13);
assert.equal(metrics.motifs.snow.inset,30);
await page.locator('#card-motif').selectOption('snow');
assert(await page.locator('.pc-corner > g > svg').evaluateAll(nodes=>nodes.every(n=>n.getAttribute('x')==='30'&&n.getAttribute('y')==='30')));
await page.locator('#card-motif').selectOption('none');assert.equal(await page.locator('.pc-corner').count(),0);assert.deepEqual(await art(),original);
await page.locator('#card-motif').selectOption('oak');await page.locator('#card-compare').click();
assert.equal(await page.locator('.motif-choice').count(),metrics.measured+1);
await page.screenshot({path:'screens/card-ornaments.png'});
await page.locator('[data-motif-choice=sparkle]').click();assert.equal(await page.locator('#card-motif').inputValue(),'sparkle');assert.deepEqual(await art(),original);
await page.screenshot({path:'screens/card-detail.png'});
assert(!failed.length,failed.join('\n'));assert(!errors.length,errors.join('\n'));await browser.close();
