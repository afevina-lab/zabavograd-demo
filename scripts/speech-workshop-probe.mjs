import assert from 'node:assert/strict';
// The catalogue is served from a different branch in production. Substitute
// only its metadata in CI, while exercising the real compiled worker, packed
// runtime library, semantic graph and frames from the tested dist artifact.
export async function verifySpeechWorkshop(api,width,height){
 const {cmd,evaluate,until,screenshot,origin}=api;
 const patch=await cmd('Page.addScriptToEvaluateOnNewDocument',{source:`{
  const original=globalThis.fetch.bind(globalThis);
  globalThis.fetch=async (input,init)=>{
   const u=String(typeof input==='string'?input:input?.url||input);
   if(u.startsWith('https://raw.githubusercontent.com/afevina-lab/zabavograd-demo/library-index/workshop/')&&u.endsWith('catalog.json')){
    const p=await (await original(new URL('speech-preview.json',location.href))).json();
    return new Response(JSON.stringify({version:1,source_sha256:p.source_sha256,labels:{},rows:[],review_queue:[],generated_at:'test'}),{headers:{'Content-Type':'application/json'}});
   }
   return original(input,init);
  };
 }`});
 try{
  await cmd('Page.navigate',{url:origin+'preview/library-workshop/index.html'});
  await until("!!document.querySelector('[data-tab=speech]')&&document.querySelector('#source').textContent.includes('записей')",30000);
  await until("!!document.querySelector('#hub .bar')",15000);
  await evaluate("location.hash='audit'");
  await until("!!document.querySelector('#matrix button.ok')");
  assert(await evaluate("document.documentElement.scrollWidth<=innerWidth+2"),'Audit page overflow');
  for(const view of ['tasks','rules','library','coverage']){
   await evaluate("document.querySelector('[data-view="+view+"]').click()");
   assert(await evaluate(view==='coverage'?"!!document.querySelector('#matrix button.ok')":"!!document.querySelector('#matrix article button')"),'Missing audit view '+view);
  }
  await evaluate("document.querySelector('#matrix .expand').click()");
  assert(await evaluate("document.querySelectorAll('#matrix .subtasks [role=row]').length>1"),'Missing subtask rows');
  await evaluate("document.querySelector('#matrix .expand').click()");
  await evaluate("document.querySelector('#matrix button.ok').click()");
  await until("document.querySelector('#hubDialog').open");
  await evaluate("document.querySelector('#hubDialog').close();location.hash='quality'");
  await until("!!document.querySelector('#hubReload')");
  await evaluate("location.hash='speech'");
  await until("!document.querySelector('#speechGenerate').disabled&&document.querySelector('#speechSounds button')",30000);
  assert(await evaluate("document.querySelector('#speechSource').textContent.includes('Редакторский кандидат')"),'Expanded candidate failed to load');
  await evaluate("(()=>{const e=document.querySelector('#speechMax');e.value='2';e.dispatchEvent(new Event('input'));document.querySelector('#speechLimit').value='20';document.querySelector('#speechGenerate').click()})()");
  await until("!document.querySelector('#speechGenerate').disabled&&document.querySelectorAll('.speechRow').length>0",30000);
  const two=await evaluate("[...document.querySelectorAll('.speechRow .utterance')].map(e=>e.textContent)");
  assert(two.every(x=>x.trim().split(/\s+/).filter(w=>w!=='—').length===2),'Length slider ignored: '+JSON.stringify(two));
  await evaluate("(()=>{const e=document.querySelector('#speechMin');e.value='3';e.dispatchEvent(new Event('input'));const m=document.querySelector('#speechMax');m.value='5';m.dispatchEvent(new Event('input'));[...document.querySelectorAll('#speechLetters button')].find(x=>x.textContent==='а').click();document.querySelector('#speechGenerate').click()})()");
  await until("!document.querySelector('#speechGenerate').disabled&&document.querySelectorAll('.speechRow').length>0",30000);
  await evaluate("[...document.querySelectorAll('.speechRow')].forEach(e=>e.open=true)");
  await until("[...document.querySelectorAll('.speechRow')].every(e=>e.querySelector('.speechWords button'))");
  const filtered=await evaluate("[...document.querySelectorAll('.speechRow')].map(e=>({text:e.querySelector('.utterance').textContent,words:[...e.querySelectorAll('.speechWords button')].map(b=>({label:b.querySelector('b').textContent,role:b.dataset.role}))}))");
  assert(filtered.every(x=>{const words=x.words.filter(w=>w.role!=='preposition').flatMap(w=>w.label.split(/\s+/));return x.words.length>=3&&x.words.length<=5&&10*words.filter(w=>w.toLowerCase().includes('а')).length>=7*words.length;}),'Letter and length filters not combined: '+JSON.stringify(filtered));
  await evaluate("document.querySelector('.speechRow').open=true");
  await until("!!document.querySelector('.speechRow .speechWords button')");
  assert(await evaluate("document.documentElement.scrollWidth<=innerWidth+2"),'Speech workshop horizontal overflow');
  await screenshot('speech-workshop-'+width);
  return {game:'speech-workshop',width,height,actualWorker:true,filtered:filtered.length};
 }finally{await cmd('Page.removeScriptToEvaluateOnNewDocument',{identifier:patch.identifier});}
}
