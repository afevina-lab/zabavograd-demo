// Compare two builds with BEFORE_DIST and AFTER_DIST. Run with Node from the repository root.
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync,statSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {runBrowserProbe} from './browser-probe.mjs';
import {initialSettings} from './browser-game-setup.mjs';
const games=['memory','matching','sorting','conveyor','transformations','maze'];
const variants=[['before',process.env.BEFORE_DIST],['after',process.env.AFTER_DIST]];
const output='ui-smoke/settings-performance';
for(const [name,dir] of variants) assert(dir && existsSync(join(dir,'index.html')), 'Set '+name.toUpperCase()+'_DIST to a built site directory');
mkdirSync(output,{recursive:true});
const results=[];
const median=a=>{const s=[...a].sort((a,b)=>a-b);return s.length?(s[Math.floor((s.length-1)/2)]+s[Math.floor(s.length/2)])/2:null};
const round=x=>Math.round(x*10)/10;
async function measure(api,action,predicate){
 const {evaluate}=api;
 return evaluate(`(async()=>{const t=performance.now();await (${action})();const deadline=t+9000;while(!(${predicate})&&performance.now()<deadline)await new Promise(r=>requestAnimationFrame(r));if(!(${predicate}))throw Error('Target not ready: '+document.body.innerText.slice(0,350));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return performance.now()-t})()`);
}
for(const [version,rootDirectory] of variants){
 assert(rootDirectory);
 await runBrowserProbe({rootDirectory,outputDirectory:output+'/'+version},async api=>{
  const {cmd,evaluate,until,origin}=api;
  await cmd('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await cmd('Network.setCacheDisabled',{cacheDisabled:true});
  await cmd('Page.addScriptToEvaluateOnNewDocument',{source:"window.__runtimeWorkers=0;const NativeWorker=window.Worker;if(NativeWorker)window.Worker=class extends NativeWorker{constructor(url,options){super(url,options);if(String(url).includes('runtime-worker'))window.__runtimeWorkers++}};window.__long=[];try{new PerformanceObserver(l=>window.__long.push(...l.getEntries().map(e=>({start:e.startTime,duration:e.duration})))).observe({type:'longtask',buffered:true})}catch{}"});
  for(const game of games)for(let repeat=0;repeat<3;repeat++){
   const row={version,game,repeat:repeat+1};
   try{
    await cmd('Page.navigate',{url:origin+'?game='+game});
    await initialSettings(api);
    row.settingsReadyMs=round(await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(performance.now()))))'));
    row.openCatalogMs=round(await measure(api, "()=>document.querySelector('.v-task-trigger').click()", "!!document.querySelector('.v-task-tile')"));
    row.catalogBytes=await evaluate("performance.getEntriesByType('resource').filter(e=>e.name.includes('/task-catalogs/')).reduce((n,e)=>n+e.encodedBodySize,0)");
    row.libraryBytes=await evaluate("performance.getEntriesByType('resource').filter(e=>/\\/library\\.json(?:\\.gz)?$/.test(e.name)).reduce((n,e)=>n+e.encodedBodySize,0)");
    row.bootRuntimeWorkers=await evaluate("window.__runtimeWorkers||0");
    row.libraryFileBytes=statSync(join(rootDirectory,'library.json')).size;
    row.packedLibraryBytes=existsSync(join(rootDirectory,'library.json.gz'))?statSync(join(rootDirectory,'library.json.gz')).size:row.libraryFileBytes;
    for(const [metric,file] of Object.entries({corePackedBytes:'library-index.json.gz',phoneticsPackedBytes:'library-sections/phonetics.json.gz',morphologyPackedBytes:'library-sections/morphology.json.gz',semanticsPackedBytes:'library-sections/semantics.json.gz',translationsPackedBytes:'library-sections/translations.json.gz'}))if(existsSync(join(rootDirectory,file)))row[metric]=statSync(join(rootDirectory,file)).size;
    const seen=await evaluate('window.__long||[]');row.coldLongTaskMaxMs=Math.max(0,...seen.map(x=>x.duration));row.coldLongTaskTotalMs=seen.reduce((n,x)=>n+x.duration,0);
   }catch(error){row.error=String(error.message||error)}
   results.push(row);console.log('PERF '+JSON.stringify(row));writeFileSync(output+'/raw.json',JSON.stringify(results,null,2));
  }
 });
}
const keys=['settingsReadyMs','openCatalogMs','coldLongTaskMaxMs','coldLongTaskTotalMs','catalogBytes','libraryBytes','bootRuntimeWorkers','packedLibraryBytes','corePackedBytes','phoneticsPackedBytes','morphologyPackedBytes','semanticsPackedBytes','translationsPackedBytes'];
const summary=games.map(game=>({game,metrics:Object.fromEntries(keys.map(key=>{const get=version=>median(results.filter(r=>r.version===version&&r.game===game&&Number.isFinite(r[key])).map(r=>r[key]));const before=get('before'),after=get('after');return [key,{before,after,changePct:before&&after!==null?round((after/before-1)*100):null}]}))}));
writeFileSync(output+'/summary.json',JSON.stringify(summary,null,2));
console.log('PERF SUMMARY '+JSON.stringify(summary));const errors=results.filter(r=>r.error);if(errors.length){console.error('Incomplete samples '+JSON.stringify(errors));process.exitCode=1}
