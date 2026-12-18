'use strict';
/** Validate the replacement visual source and the approved registry, not retired patches. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const walk=dir=>fs.readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?walk(dir+'/'+entry.name):[dir+'/'+entry.name]);
async function run(){
 const {THEMES,THEME_IDS,themeVars}=await import('../src/design-system/themes.ts');
 const files=walk('src/visual').filter(file=>file.endsWith('.css'));
 const css=files.map(file=>read(file)).join('\n'),animation=read('src/visual/motion/motion.css');
 assert(!fs.existsSync(path.join(root,'src/styles/legacy.css')),'Retired legacy CSS must not return');
 for(const file of files){const source=read(file);
  assert(!/!important/.test(source),'Priority patch in '+file);
  assert(!/\.(?:app|space|neutral|summer)(?![\w-])/.test(source),'Legacy/theme selector in '+file);
  assert(!/border-image-slice:\s*72|\/assets\/ui\/square\.png/.test(source),'Obsolete sprite or slicing in '+file);
 }
 assert(!/saturate\s*\(/.test(css),'Interaction feedback must preserve artwork colors');
 assert(animation.includes('v-pollen')&&!animation.includes('v-pigment-bloom')&&!animation.includes('v-match-glow'),'Match must use fine pollen without the retired bloom');
 assert(animation.includes('v-camera-zoom'),'Shared scene camera motion missing');
 assert(animation.includes('prefers-reduced-motion'),'Reduced motion support missing');
 assert(animation.includes('var(--zg-match-duration)'),'Registry motion timing missing');
 assert(read('src/design-system/GameShell.tsx').includes('<SceneCamera '),'Shell must own the shared camera');
 assert(read('src/visual/primitives/score-stars.css').includes('var(--zg-award-stars-image)'),'Approved award artwork missing');
 assert(fs.existsSync(path.join(root,'public/assets/neutral/approved-stars.webp')),'Missing approved star atlas');
 const entry=read('src/main.tsx');
 assert(entry.includes("import './visual/index.css'"),'Real games must import the replacement cascade');
 assert(!entry.includes("import './style.css'"),'Retired stylesheet entry is still loaded');
 assert(read('src/visual/index.css').includes('@layer reset, foundation, primitives, compositions, games, motion;'),'Missing explicit cascade order');
 for(const file of ['src/main.tsx','src/Sorting.tsx','src/Matching.tsx','src/Conveyor.tsx','src/Transformations.tsx','src/Maze.tsx']){
  const source=read(file);
  assert(source.includes('<GameScreen ')&&source.includes('<GameStage '),'Shared game shell missing: '+file);
  assert(!source.includes('themeAttributes(theme)')&&!source.includes('<Scenery '),'Visual ownership duplicated: '+file);
  assert((source+read('src/game-controllers/'+(file.endsWith('main.tsx')?'Memory':file.split('/').pop().replace('.tsx',''))+'Controller.tsx')).includes('useTheme()'),'Shared theme persistence missing: '+file);
  assert(source.includes('<GameDialog '),'Shared game dialog missing: '+file);
  assert(!/theme\s*===\s*['"](?:space|neutral|summer)['"]/.test(source),'Theme-specific gameplay behavior: '+file);
 }
 const summer=themeVars('summer','/'),space=themeVars('space','/');
 assert.notEqual(summer['--ui-frame-fill'],space['--ui-frame-fill'],'Distinct frame finishes must remain');
 assert.notEqual(summer['--ui-setup-paper'],space['--ui-setup-paper'],'Distinct surface palettes must remain');
 assert.equal(summer['--ui-frame-base'],'#c28a48','Approved summer wood changed');
 assert.equal(summer['--ui-required'],space['--ui-required'],'Required state must remain semantic');
 for(const id of THEME_IDS){const theme=THEMES[id];
  if(theme.scene.season){
   assert.equal(theme.scene.season,id);
   assert(fs.existsSync(path.join(root,'public/assets/themes/seasonal/cloud.png')),'Missing cloud sprite');
   assert.equal(theme.scene.background,'assets/themes/seasonal/'+id+'/background-wide.png');
   assert.equal(theme.scene.portraitBackground,'assets/themes/seasonal/'+id+'/background.webp');
   assert(fs.existsSync(path.join(root,'public',theme.scene.background)),'Missing landscape for '+id);
   const layers=['background','tree_1','tree_2','tree_3','tree_4'];
   if(id==='summer'||id==='autumn')layers.push('leaf_birch','leaf_oak','leaf_maple');
   for(const layer of layers)assert(fs.existsSync(path.join(root,'public/assets/themes/seasonal',id,layer+'.webp')),'Missing seasonal layer: '+id+'/'+layer);
  }
  for(const asset of [theme.scene.background,theme.toolbarArt,theme.cards.back,theme.cards.front,...theme.scene.sprites.map(sprite=>sprite.src)].filter(Boolean))assert(fs.existsSync(path.join(root,'public',asset)),'Missing artwork: '+asset);
  for(const [name,value] of Object.entries(themeVars(id,'/'))){if(!name.startsWith('--skin-'))continue;
   const match=String(value).match(/^url\("\/(assets\/[^"]+)"\)$/);assert(match,'Malformed skin path: '+name);assert(fs.existsSync(path.join(root,'public',match[1])),'Missing skin: '+match[1]);
  }
 }
 console.log('Validated replacement visual registry and contracts:',THEME_IDS.join(', '));
}
run().catch(error=>{console.error(error);process.exitCode=1});

