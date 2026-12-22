import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {runBrowserProbe} from './browser-probe.mjs';
import {initialSettings,setThemeChoice} from './browser-game-setup.mjs';

/** Use real settings in the compiled site, including lazy-loaded and Phaser games. */
export async function verifyResourceBindings(rootDirectory,outputDirectory){
 await Promise.all(['neutral','space'].map(theme=>runBrowserProbe({theme,rootDirectory,outputDirectory:resolve(outputDirectory,theme)},async api=>{
  const {cmd,evaluate,screenshot,origin,themeIndex}=api,results=[];
  for(const [width,height,games] of [[1440,900,['memory','matching','sorting','conveyor','transformations','maze','sudoku','domino','odd','eye']],[390,844,['memory','sudoku']],[844,390,['memory','sudoku']]]){
   await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
   for(const game of games){
    await cmd('Page.navigate',{url:origin+'?game='+game});
    await initialSettings(api);
    await setThemeChoice(api,themeIndex);
    const before=await evaluate("(()=>{const e=document.querySelector('.v-settings'),s=getComputedStyle(e);return {width:e.getBoundingClientRect().width,font:s.fontFamily}})()");
    const after=await evaluate("(async()=>{const r=document.querySelector('.v-root'),e=document.querySelector('.v-settings');r.style.setProperty('--v-settings-width','960px');r.style.setProperty('--v-font-display','monospace');await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const s=getComputedStyle(e);return {width:e.getBoundingClientRect().width,font:s.fontFamily,viewport:innerWidth}})()");
    assert.equal(after.font,'monospace',game+' bypasses the common font');
    assert(after.width<=Math.min(960,width)+1,game+' bypasses window width');
    if(width===1440)assert(after.width<before.width,game+' window did not react to token change');
    await evaluate("(()=>{const r=document.querySelector('.v-root');r.style.removeProperty('--v-settings-width');r.style.removeProperty('--v-font-display')})()");
    if(game==='memory')await screenshot('settings-'+width+'x'+height);
    results.push({game,width,height,before,after});
   }
  }
  mkdirSync(outputDirectory,{recursive:true});writeFileSync(resolve(outputDirectory,theme+'.json'),JSON.stringify(results,null,2));
  console.log(theme+': '+results.length+' settings checks passed');
 })));
}
