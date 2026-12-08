import {test} from 'node:test';
import {existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import {THEMES,THEME_IDS,assetUrl,asThemeId,themeAttributes,themeVars,soundFile} from '../src/design-system/themes.ts';
import {MOTION} from '../src/design-system/motion.ts';
test('Every theme has one complete, validated visual configuration',()=>{
 assert.deepEqual([...THEME_IDS],['neutral','forest','forest-spring','forest-autumn','forest-winter','space','children-room']);
 assert.deepEqual(Object.keys(THEMES),[...THEME_IDS]);
 for(const id of THEME_IDS){
  const t=THEMES[id],a=themeAttributes(id),vars=themeVars(id,'/demo/');
  assert.equal(a['data-theme'],id);
  assert.equal(a['data-card-style'],t.cards.kind);
  assert.equal(a['data-scene-motion'],t.scene.motion);
  assert.equal(a['data-toolbar-art'],t.toolbarArt?'illustrated':'kit');
  assert.equal(vars['--ui-accent'],t.palette.accent);
  assert.equal(vars['--zg-match-duration'],`${MOTION.matchMs}ms`);
  assert.match(String(vars['--zg-award-stars-image']),/\/demo\/assets\/rewards\/star\.webp/);
  assert.match(String(vars['--skin-panel']),/\/demo\/assets\/theme-ui\/panels\//);
  assert.match(String(vars['--skin-pill']),/\/demo\/assets\/theme-ui\/buttons\/pill\//);
  if(t.scene.background)assert.match(String(vars['--zg-stage-image']),/\/demo\/assets\//);
  else assert.equal(vars['--zg-stage-image'],'none');
  if(t.toolbarArt)assert.match(String(vars['--zg-toolbar-image']),/\/demo\/assets\//);
  else assert.equal(vars['--zg-toolbar-image'],'none');
  if(t.cards.kind==='watercolor'){
   assert.match(String(vars['--zg-card-back-image']),/assets\/.+\.webp/);
   assert.match(String(vars['--zg-card-front-image']),/assets\/.+\.webp/);
  }else{
   assert.equal(vars['--zg-card-back-image'],'none');
   assert.equal(vars['--zg-card-front-image'],'none');
  }
 }
 assert.equal(THEMES.neutral.scene.background,'assets/neutral/approved-paper-4k.webp');
 assert.equal(THEMES.neutral.cards.back,'assets/themes/neutral/back.webp');
 assert.equal(THEMES.neutral.cards.front,'assets/themes/neutral/front.webp');
 assert.equal(THEMES.space.scene.background,'assets/space/background.webp');
 assert.equal(THEMES.forest.scene.background,'assets/themes/seasonal/summer/background.webp');
 assert.equal(THEMES.forest.cards.back,'assets/themes/forest/back.webp');
 assert.equal(THEMES.forest.cards.front,'assets/themes/forest/front.webp');
 assert.equal(THEMES.forest.toolbarArt,'assets/themes/forest/header.webp');
 for(const [id,season] of [['forest','summer'],['forest-spring','spring'],['forest-autumn','autumn'],['forest-winter','winter']] as const){
  const scene=THEMES[id].scene;
  const root='assets/themes/seasonal/'+season+'/';
  assert.equal(scene.background,root+'background.webp');
  assert.equal(scene.motion,'static');
  assert.equal(scene.sprites.length,0,'The shared seasonal renderer owns the scenery');
  assert.equal(scene.effects.stars,0);
  assert.equal(scene.effects.comets,0);
  assert.equal(asThemeId(id),id);
  for(const name of ['background','tree_1','tree_2','tree_3','tree_4'])assert(existsSync('public/'+root+name+'.webp'),'Missing seasonal artwork: '+root+name);
  if(season==='summer'||season==='autumn')for(const name of ['oak','maple','birch'])assert(existsSync('public/'+root+'leaf_'+name+'.webp'),'Missing seasonal leaf: '+root+name);
 }
 assert.equal(THEMES.space.scene.sprites.length,11);
 assert.equal(THEMES.space.scene.effects.stars,30);
 assert.equal(THEMES.space.scene.effects.comets,2);
});
test('BASE_URL and audio are independent of game templates',()=>{
 assert.equal(assetUrl('assets/image.webp','/zabavograd-demo/'),'/zabavograd-demo/assets/image.webp');
 assert.equal(assetUrl('/assets/image.webp','/'),'/assets/image.webp');
 assert.equal(asThemeId('forest'),'forest');
 assert.equal(asThemeId('unknown'),'space');
 assert.equal(soundFile('space','flip'),'click-space.mp3');
 assert.equal(soundFile('neutral','flip'),'click.mp3');
 assert.equal(soundFile('forest','win'),'success.mp3');
 assert(MOTION.matchMs>=1500&&MOTION.resultMs>MOTION.matchMs&&MOTION.layoutMs>0);
});

test('space retains both planets and independent floating and rotation',()=>{const blue=THEMES.space.scene.sprites.find(s=>s.id==='planet-blue')!;const rings=THEMES.space.scene.sprites.find(s=>s.id==='planet-rings')!;assert(rings.src.endsWith('/planet.webp'));assert.equal(rings.motion,'float');assert.equal(blue.motion,'float');assert(blue.spinMs!>0);assert.equal(THEMES.space.scene.motion,'drift');});
