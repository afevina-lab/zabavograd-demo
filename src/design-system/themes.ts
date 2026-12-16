import {CARD_FRAMES} from '../visual/foundation/cardGeometry.ts';
import type {CSSProperties} from 'react';
import {MOTION} from './motion.ts';

/** Themes are visual configuration, never game rules. */
export const THEME_IDS=['neutral','forest','space','children-room','winter','spring','summer','autumn'] as const;
export type ThemeId=typeof THEME_IDS[number];
export const MAZE_ACTORS:Record<ThemeId,readonly [string,string]>={winter:['белка','дерево'],spring:['бабочка','дерево'],summer:['белка','дерево'],autumn:['белка','дерево'],neutral:['бабочка','дерево'],forest:['белка','дерево'],space:['ракета','планета'],'children-room':['мяч','корзина']};
type Palette={accent:string;deep:string;pale:string;outline:string;text:string;paper:string;page:string;stageText:string};
export type SceneLayout={minimumAspect:number;minimumScale:number;scaleHeightRatio:number};
export type SceneSprite={id:string;src:string;motion:'none'|'float'|'breathe'|'twinkle'|'sway'|'fall'|'cloud';width:string;left?:string;right?:string;top?:string;bottom?:string;opacity?:number;durationMs?:number;delayMs?:number;origin?:string;spinMs?:number;layer?:number};
export type ForestSeason='winter'|'spring'|'summer'|'autumn';
type ThemeConfig={
 label:string;palette:Palette;skin:'blue'|'sage'|'lavender';toolbarArt:string|null;
 scene:{season?:ForestSeason;portraitBackground?:string;background:string|null;fill:string;motion:'drift'|'static';layout?:SceneLayout;location?:string;sprites:SceneSprite[];effects:{stars:number;comets:number}};
 cards:{kind:'watercolor'|'procedural';back:string|null;front:string|null};
 sounds:Partial<Record<'flip'|'match',string>>;
};
function seasonalTheme(season:ForestSeason,label:string,skin:ThemeConfig['skin'],accent:string,deep:string,pale:string,paper:string):ThemeConfig{
 return {label,skin,toolbarArt:null,palette:{accent,deep,pale,outline:deep,text:deep,paper,page:pale,stageText:deep},
  scene:{season,background:'assets/themes/seasonal/'+season+'/background-wide.png',portraitBackground:'assets/themes/seasonal/'+season+'/background.webp',fill:pale,motion:'static',sprites:[],effects:{stars:0,comets:0}},
  cards:{kind:'procedural',back:null,front:null},sounds:{}};
}
export const THEMES:Record<ThemeId,ThemeConfig>={
 neutral:{
  label:'Нейтральное',
  palette:{accent:'#9bb8d0',deep:'#4c6c8d',pale:'#edf3f8',outline:'#97a9b8',text:'#334559',paper:'#fffdf6',page:'#f4f0e8',stageText:'#5b5059'},
  skin:'blue',toolbarArt:'assets/themes/neutral/header.webp',scene:{background:'assets/neutral/approved-paper-4k.webp',fill:'#f9f2e7',motion:'drift',sprites:[],effects:{stars:0,comets:0}},
  cards:{kind:'watercolor',back:'assets/themes/neutral/back.webp',front:'assets/themes/neutral/front.webp'},sounds:{}
 },
 forest:{
  label:'Лес',
  palette:{accent:'#80b84c',deep:'#3f782f',pale:'#edf4e5',outline:'#7c9b72',text:'#304d38',paper:'#fffaf0',page:'#eef2e6',stageText:'#344a39'},
  skin:'sage',toolbarArt:'assets/themes/forest/header.webp',
  scene:{background:'assets/themes/forest/forest_background.webp',fill:'#d5e7bf',motion:'static',layout:{minimumAspect:1.78,minimumScale:.68,scaleHeightRatio:1.3},sprites:[
   // One shared six-tree composition. Distances follow the actual scene height;
   // the SceneLayers viewport extends beyond narrow screens instead of shrinking.
   // Deep side trees provide canopy density without closing the central clearing.
   {id:'tree-depth-left',src:'assets/themes/forest/forest_tree_2.webp',motion:'sway',width:'min(66cqh,39cqw)',left:'-9%',bottom:'31%',opacity:.78,layer:0,durationMs:18000,origin:'50% 94%'},
   {id:'tree-depth-right',src:'assets/themes/forest/forest_tree_1.webp',motion:'sway',width:'min(65cqh,39cqw)',right:'-8%',bottom:'32%',opacity:.78,layer:0,durationMs:19000,origin:'50% 94%'},
   // The two middle-distance trunks reach different elevations on the meadow.
   {id:'tree-far-left',src:'assets/themes/forest/forest_tree_1.webp',motion:'sway',width:'min(76cqh,43cqw)',left:'11%',bottom:'23%',opacity:1,layer:1,durationMs:15000,origin:'50% 94%'},
   {id:'tree-far-right',src:'assets/themes/forest/forest_tree_2.webp',motion:'sway',width:'min(76cqh,43cqw)',right:'16%',bottom:'18%',opacity:1,layer:1,durationMs:17000,origin:'50% 94%'},
   // Distant low shrubs belong to the same terrain plane as their tree roots.
   {id:'bush-back-left',src:'assets/themes/forest/forest_bush.webp',motion:'breathe',width:'min(25cqh,15cqw)',left:'0%',bottom:'14%',opacity:.9,layer:2,durationMs:28000},
   {id:'bush-back-middle',src:'assets/themes/forest/forest_bush.webp',motion:'breathe',width:'min(8cqh,5cqw)',left:'35%',bottom:'41%',opacity:.85,layer:0,durationMs:30000},
   // Flowers on the right sit in front of the middle tree, not the foreground tree.
   {id:'flowers-right',src:'assets/themes/forest/forest_flower_patch.webp',motion:'none',width:'min(49cqh,30cqw)',right:'17%',bottom:'8%',opacity:1,layer:5},
   // Two tall foreground trees frame the play area, rising above the top edge.
   // Their separate ground contacts are deliberately NOT aligned.
   {id:'tree-left',src:'assets/themes/forest/forest_tree_2.webp',motion:'sway',width:'min(102cqh,56cqw)',left:'-11%',bottom:'11%',opacity:1,layer:4,durationMs:10500,origin:'50% 94%'},
   {id:'tree-right',src:'assets/themes/forest/forest_tree_1.webp',motion:'sway',width:'min(100cqh,56cqw)',right:'-10%',bottom:'11%',opacity:1,layer:4,durationMs:12400,delayMs:-4500,origin:'50% 94%'},
   // Grounded small plants, in front of the appropriate trunks only.
   {id:'flowers-left',src:'assets/themes/forest/forest_flower_patch.webp',motion:'none',width:'min(48cqh,29cqw)',left:'5%',bottom:'6%',opacity:1,layer:5},
   {id:'bush-front-right',src:'assets/themes/forest/forest_bush.webp',motion:'breathe',width:'min(34cqh,20cqw)',right:'1%',bottom:'6%',opacity:1,layer:5,durationMs:26000},
   {id:'leaf-birch',src:'assets/themes/forest/forest_leaf_birch.webp',motion:'fall',width:'clamp(26px,3vw,44px)',left:'13%',top:'-12%',opacity:.8,durationMs:17000,delayMs:-2200},
   {id:'leaf-oak',src:'assets/themes/forest/forest_leaf_oak.webp',motion:'fall',width:'clamp(30px,3.2vw,49px)',left:'69%',top:'-11%',opacity:.85,durationMs:21500,delayMs:-9100},
   {id:'leaf-oval',src:'assets/themes/forest/forest_leaf_oval.webp',motion:'fall',width:'clamp(25px,2.8vw,43px)',left:'42%',top:'-13%',opacity:.8,durationMs:18800,delayMs:-13900}
  ],effects:{stars:0,comets:0}},
  cards:{kind:'watercolor',back:'assets/themes/forest/back.webp',front:'assets/themes/forest/front.webp'},sounds:{}
 },
 space:{
  label:'Космос',
  palette:{accent:'#93a7ed',deep:'#5050a8',pale:'#e0e6fb',outline:'#8b9cbf',text:'#29365a',paper:'#f5f8ff',page:'#111b35',stageText:'#f0f5ff'},
  skin:'lavender',toolbarArt:'assets/themes/space/header.webp',scene:{background:'assets/space/background.webp',fill:'#1c2340',motion:'drift',
 sprites:[
  {id:'planet-blue',src:'assets/space/planet-blue.webp',motion:'float',width:'min(120cqh,82cqw)',left:'-30cqh',bottom:'-20cqh',opacity:.9,durationMs:24000,spinMs:160000},
  {id:'planet-rings',src:'assets/space/planet.webp',motion:'float',width:'min(78cqh,52cqw)',right:'2%',top:'4%',opacity:.9,durationMs:30000,delayMs:-13000},
  {id:'purple-nebula',src:'assets/space/nebula-purple.webp',motion:'cloud',layer:2,width:'55%',left:'0%',top:'0%',opacity:.12,durationMs:18000},
  {id:'blue-nebula',src:'assets/space/nebula-blue.webp',motion:'breathe',width:'45%',right:'0%',bottom:'0%',opacity:.12,durationMs:22000},
  ...Array.from({length:7},(_,i)=>({id:'star-'+i,src:'assets/space/star.webp',motion:'twinkle' as const,width:'42px',left:(8+i*13)+'%',top:(15+(i*23)%70)+'%',opacity:.2,durationMs:14000,delayMs:i*2000}))
 ],effects:{stars:30,comets:2}
},
  cards:{kind:'watercolor',back:'assets/themes/space/back.webp',front:'assets/themes/space/front.webp'},sounds:{}
 },
 'children-room':{
 label:'Детская комната',
 palette:{accent:'#cba776',deep:'#795735',pale:'#f7ead6',outline:'#b49b7e',text:'#453a30',paper:'#fffaf0',page:'#f3e5cf',stageText:'#453a30'},
 skin:'blue',toolbarArt:null,
 scene:{background:'assets/locations/children-room/room.webp',fill:'#f1d3a7',location:'children-room',motion:'static',sprites:[],effects:{stars:0,comets:0}},
 cards:{kind:'watercolor',back:'assets/themes/neutral/back.webp',front:'assets/themes/neutral/front.webp'},sounds:{}
 },
 winter:seasonalTheme('winter','Зима','blue','#467da8','#224365','#b8e5f7','#f4fcff'),
 spring:seasonalTheme('spring','Весна','lavender','#996184','#58314e','#edbdd0','#fff3f7'),
 summer:seasonalTheme('summer','Лето','sage','#248479','#104843','#f1d375','#fffbdc'),
 autumn:seasonalTheme('autumn','Осень','sage','#ae562e','#612b24','#efb768','#fff1d7'),
};
export const asThemeId=(x:unknown):ThemeId=>typeof x==='string'&&(THEME_IDS as readonly string[]).includes(x)?x as ThemeId:'space';
export const assetUrl=(p:string,base='/')=>base.replace(/\/?$/,'/')+p.replace(/^\//,'');
const url=(p:string|null,base:string)=>p?`url("${assetUrl(p,base)}")`:'none';

/** Surface materials are presentation only; every game uses the same geometry. */
const warmSurface={
 '--ui-control-face':'linear-gradient(180deg,#fffdf5 0%,#fff4dc 44%,#f1dfb9 100%)','--ui-control-bottom':'#c6ad82','--ui-control-shadow':'#65451d24','--ui-control-ambient':'#65451d18','--ui-frame-inset':'13px','--ui-surface-texture':'none','--ui-frame-base':'#c28a48','--ui-frame-light':'#e7bc7d','--ui-frame-dark':'#79502c',
 '--ui-frame-texture':'repeating-linear-gradient(2deg,transparent 0 5px,#6d3e1710 6px,transparent 7px 13px)',
 '--ui-frame-fill':'linear-gradient(100deg,var(--ui-frame-light),var(--ui-frame-base) 24%,var(--ui-frame-light) 54%,var(--ui-frame-base))',
 '--ui-frame-glint':'#fff6d6','--ui-frame-shadow':'#53351f55','--ui-inner-edge':'#a97b43','--ui-inner-shadow':'#60361640',
 '--ui-surface-glint':'#fff5df','--ui-field-glint':'#fffdf0','--ui-surface-edge':'#cfb68c','--ui-field-edge':'#d2bb8d',
 '--ui-tray-edge':'#cbb58a','--ui-tray-shadow':'#d5c399','--ui-well-shadow':'#57452a20','--ui-well-shadow-strong':'#57452a25',
 '--ui-muted-text':'#8b8f81','--ui-button-inset':'#263c2220','--ui-button-inset-strong':'#17331a40','--ui-soft-shadow':'#49382012','--ui-icon-shadow':'#49382020','--ui-empty-edge':'#ba9d70',
 '--ui-thumb-edge':'#ba8b2c','--ui-thumb-base':'#b58a2c',
 '--ui-highlight':'#efba3e','--ui-icon-surface':'#f3d6b0','--ui-setup-paper':'#f5e9cc','--ui-setup-field':'#fff5df'
};
const setupSurfaces:Record<ThemeId,typeof warmSurface>={
 'children-room':warmSurface,
 neutral:{...warmSurface,
 '--ui-control-face':'linear-gradient(180deg,#fffefb 0%,#faf6ec 45%,#eee6d6 100%)','--ui-control-bottom':'#c9bfaa','--ui-control-shadow':'#514b3e1a','--ui-control-ambient':'#514b3e12',
 '--ui-frame-base':'#c6bdad','--ui-frame-light':'#f7f1e5','--ui-frame-dark':'#9a9183','--ui-frame-texture':'none',
 '--ui-frame-fill':'linear-gradient(115deg,#fffaf0,#d7cdbb 35%,#f6efdf 60%,#c2b8a6)',
 '--ui-frame-glint':'#fffdf7','--ui-frame-shadow':'#625a4933','--ui-inner-edge':'#c2b7a1','--ui-inner-shadow':'#6f604126',
 '--ui-surface-glint':'#fffdf6','--ui-field-glint':'#ffffff','--ui-surface-edge':'#d5ccb9','--ui-field-edge':'#d4cbb7','--ui-tray-edge':'#d5ccb9','--ui-tray-shadow':'#ded5c3',
 '--ui-muted-text':'#687064','--ui-button-inset':'#53617118','--ui-button-inset-strong':'#33485e30','--ui-soft-shadow':'#514b3e10','--ui-icon-shadow':'#514b3e18','--ui-empty-edge':'#c4bba7',
 '--ui-thumb-edge':'#b7a173','--ui-thumb-base':'#ad986d','--ui-highlight':'#e4c996','--ui-icon-surface':'#e4e9ee','--ui-setup-paper':'#f6f0e3','--ui-setup-field':'#fffdf6'
 },forest:warmSurface,winter:warmSurface,spring:warmSurface,summer:warmSurface,autumn:warmSurface,
 space:{
 '--ui-control-face':'linear-gradient(180deg,#ffffff 0%,#f2f6ff 38%,#d9e3f4 100%)','--ui-control-bottom':'#9aaccc','--ui-control-shadow':'#1b30502d','--ui-control-ambient':'#1b30501e','--ui-frame-inset':'13px','--ui-surface-texture':'none',
 '--ui-frame-base':'#8397b1','--ui-frame-light':'#e8f2ff','--ui-frame-dark':'#273c56',
 '--ui-frame-texture':'repeating-linear-gradient(0deg,#ffffff10 0 1px,transparent 1px 5px)',
 '--ui-frame-fill':'linear-gradient(105deg,#f9fcff 0%,#adbed4 10%,#617a98 22%,#dfe9f5 35%,#ffffff 44%,#7d93af 58%,#465e7e 73%,#dce8f5 86%,#98adc6 100%)',
 '--ui-frame-glint':'#ffffff','--ui-frame-shadow':'#08162966','--ui-inner-edge':'#647e9c','--ui-inner-shadow':'#182c4d60',
 '--ui-surface-glint':'#ffffff','--ui-field-glint':'#ffffff','--ui-surface-edge':'#93a6c0','--ui-field-edge':'#9aacc3',
 '--ui-tray-edge':'#9aacc3','--ui-tray-shadow':'#b4c3d7','--ui-well-shadow':'#1b355028','--ui-well-shadow-strong':'#1b355030',
 '--ui-muted-text':'#626f8e','--ui-button-inset':'#1a2d4c24','--ui-button-inset-strong':'#1c245540','--ui-soft-shadow':'#19375418','--ui-icon-shadow':'#19375422','--ui-empty-edge':'#91a8c4',
 '--ui-thumb-edge':'#268bac','--ui-thumb-base':'#287b9b',
 '--ui-highlight':'#64d1ed','--ui-icon-surface':'#ccd7ff','--ui-setup-paper':'#e4ebf6','--ui-setup-field':'#f7faff'
 }
};

// Approved settings paper, frame, medallions and card colours.
const settingsPalette:Record<ThemeId,string[]>={
 winter:["#f4fcff","#b8e5f7","#92bfd9","#224365","#244969","#f4fcff","#92bfd9","#b8e5f7","#92bfd9","#224365","#467da8","#224365","#467da8","#b8e5f7","#f4fcff","#244969","#224365","#92bfd9","#224365"],
 spring:["#fff3f7","#edbdd0","#e2abc3","#58314e","#71375c","#fff3f7","#e2abc3","#edbdd0","#e2abc3","#58314e","#996184","#58314e","#996184","#edbdd0","#fff3f7","#71375c","#58314e","#e2abc3","#58314e"],
 summer:["#fffbdc","#f1d375","#dbc26b","#104843","#145750","#fffbdc","#dbc26b","#f1d375","#dbc26b","#104843","#248479","#104843","#248479","#f1d375","#fffbdc","#145750","#104843","#dbc26b","#104843"],
 autumn:["#fff1d7","#efb768","#e6a259","#612b24","#78331e","#fff1d7","#e6a259","#efb768","#e6a259","#612b24","#ae562e","#612b24","#ae562e","#efb768","#fff1d7","#78331e","#612b24","#e6a259","#612b24"],
 'forest': ['#fff6e2', '#c9a477', '#a77949', '#654426', '#315732', '#dce7c9', '#78915c', '#dcc38c', '#b4a07a', '#354a36', '#759b56', '#36583b', '#4d893c', '#ffe9b5', '#fff5dc', '#344527', '#31512a', '#83a45f', '#436639'],
 'space': ['#f0f3ff', '#dce7ff', '#8e9fc9', '#52618e', '#40518b', '#e1e3f7', '#8294bd', '#d8d1b9', '#929ec1', '#303b64', '#8499d8', '#43527d', '#6355a2', '#f5e6c9', '#fff7eb', '#362f61', '#382b65', '#8e9fc9', '#4c5c9b'],
 'neutral': ['#fffdf6', '#f4ead7', '#c9b89a', '#938061', '#775331', '#f3e7d4', '#b79c72', '#ddc397', '#c9bba2', '#51483b', '#b5a17b', '#7d6248', '#b99160', '#fff0ce', '#fffaf0', '#554235', '#79583a', '#c9b89a', '#79674b'],
 'children-room': ['#fff4de', '#ffe7b9', '#cba774', '#987044', '#92592f', '#f5ddbf', '#cca16e', '#f3d9a5', '#c4a683', '#654d35', '#d1a878', '#8a603e', '#df852f', '#f6e0b2', '#fff7ea', '#5b3920', '#98501e', '#cba774', '#93673c']
};
const settingsTokens='paper light mid dark accent tint rim gold edge ink thumb deep card cant sheet type line track stroke'.split(' ');

// Plotcaster vectors, measured on the workshop's 240-unit canvas.
export const CARD_CORNERS:Record<ThemeId,{file:string;size:number}>={
 winter:{file:'plotcaster-snowflake.svg',size:38},
 spring:{file:'plotcaster-folk.svg',size:38},
 summer:{file:'plotcaster-rose.svg',size:38},
 autumn:{file:'plotcaster-sprig.svg',size:38},
 forest:{file:'plotcaster-oak.svg',size:34.167},
 space:{file:'plotcaster-sparkle.svg',size:61.83},
 neutral:{file:'plotcaster-engraving.svg',size:37.83},
 'children-room':{file:'plotcaster-confetti.svg',size:45.331}
};
const toolbarColors:Record<ThemeId,string>={
 forest:'35664e 143c33 e5c27e fff9dd daba7e 224939 bbef87',
 space:'343769 161935 9faafa f5f6ff a6a8e7 333577 77ebff',
 neutral:'80583e 4d3323 efce91 fff6db dfbc86 633f2c ffd570',
 'children-room':'42768b 234859 f4c18b fff3dc eba576 623f37 ffb485',
 winter:'467da8 224365 b8e5f7 f4fcff 92bfd9 244969 94edff',
 spring:'996184 58314e edbdd0 fff3f7 e2abc3 71375c bfee90',
 summer:'248479 104843 f1d375 fffbdc dbc26b 145750 fbe45d',
 autumn:'ae562e 612b24 efb768 fff1d7 e6a259 78331e ffcd6b',
};
export function themeVars(id:ThemeId,base='/'):CSSProperties{
 const t=THEMES[id],p=t.palette,c=t.skin,frame=CARD_FRAMES[id==='space'?'space':id==='neutral'||id==='children-room'?'neutral':'forest'];
 const kit=(dir:string,name:string)=>url(`assets/theme-ui/${dir}/${name}.webp`,base);
 return {
  ...Object.fromEntries(toolbarColors[id].split(' ').map((color,i)=>['--bar-'+['top','bottom','rim','key','shade','ink','fill'][i],'#'+color])),
  ...Object.fromEntries(settingsTokens.map((key,i)=>['--setup-'+key,settingsPalette[id][i]])),
  '--v-card-corner':url('assets/card-corners/'+CARD_CORNERS[id].file,base),'--v-corner-size':CARD_CORNERS[id].size+'px',
  '--v-card-slice-percent':frame.slice*100+'%','--v-card-slice-ratio':String(frame.slice),'--v-card-safe-ratio':String(frame.safe),
  '--ui-accent':p.accent,'--ui-deep':p.deep,'--ui-pale':p.pale,
  ...setupSurfaces[id],'--ui-positive':'#38852f','--ui-positive-soft':'#6fc85e35','--ui-required':'#c63b32','--ui-required-dark':'#86281f','--ui-outline':p.outline,'--ui-text':p.text,'--ui-paper':p.paper,
  '--zg-page':p.page,'--zg-stage-fill':t.scene.fill,'--zg-stage-text':p.stageText,
  '--zg-stage-image':url(t.scene.background,base),
  '--zg-stage-portrait':url(t.scene.portraitBackground??t.scene.background,base),
  '--zg-toolbar-image':url(t.toolbarArt,base),
  '--zg-card-back-image':url(t.cards.back,base),
  '--zg-card-front-image':url(t.cards.front,base),
  '--zg-award-stars-image':url('assets/rewards/star.webp',base),
  '--skin-panel':kit('panels',`panel-${c}-square-corners`),
  '--skin-large':kit('buttons/large',`button-large-${c}-normal`),
  '--skin-large-hover':kit('buttons/large',`button-large-${c}-hover`),
  '--skin-large-pressed':kit('buttons/large',`button-large-${c}-pressed`),
  '--skin-large-disabled':kit('buttons/large',`button-large-${c}-disabled`),
  '--skin-square':kit('buttons/square',`button-square-${c}-normal`),
  '--skin-square-hover':kit('buttons/square',`button-square-${c}-hover`),
  '--skin-square-pressed':kit('buttons/square',`button-square-${c}-pressed`),
  '--skin-pill':kit('buttons/pill',`button-pill-${c}-normal`),
  '--skin-pill-hover':kit('buttons/pill',`button-pill-${c}-hover`),
  '--skin-tab':kit('tabs',`tab-${c}-inactive`),
  '--skin-tab-active':kit('tabs',`tab-${c}-active`),
  '--skin-chip':kit('chips',`chip-${c}-normal`),
  '--skin-check-disabled':url('assets/theme-ui/checkboxes/checkbox-disabled.webp',base),
  '--skin-toggle-off':url('assets/theme-ui/toggles/toggle-off.webp',base),
  '--skin-slider-track':url('assets/theme-ui/sliders/slider-track-empty.webp',base),
  '--skin-check-empty':kit('checkboxes',`checkbox-${c}-empty`),
  '--skin-check-checked':kit('checkboxes',`checkbox-${c}-checked`),
  '--skin-radio-empty':kit('radio',`radio-${c}-empty`),
  '--skin-radio-checked':kit('radio',`radio-${c}-checked`),
  '--skin-toggle-on':kit('toggles',`toggle-${c}-on`),
  '--skin-slider-thumb':kit('sliders',`slider-thumb-${c}-normal`),
  '--zg-deal-duration':`${MOTION.dealMs}ms`,
  '--zg-flip-duration':`${MOTION.flipMs}ms`,
  '--zg-mismatch-duration':`${MOTION.mismatchMs}ms`,
  '--zg-match-duration':`${MOTION.matchMs}ms`,
  '--zg-result-duration':`${MOTION.resultMs}ms`,
  '--zg-sort-wrong-duration':`${MOTION.sortWrongMs}ms`,
 } as CSSProperties;
}
export function themeAttributes(id:ThemeId){
 const t=THEMES[id];
 return {'data-theme':id,'data-card-style':t.cards.kind,'data-scene-motion':t.scene.motion,'data-toolbar-art':t.toolbarArt?'illustrated':'kit'} as const;
}
export function soundFile(id:ThemeId,event:string):string{
 return event==='match'?'combo-1.mp3':event==='wrong'?'wrong.mp3':event==='win'?'success.mp3':event==='lose'?'failure.mp3':id==='space'?'click-space.mp3':'click.mp3';
}

/** Scene art and presentation stay outside the game rules. All layers share a canvas. */
export const TRANSFORMATION_SCENES:Record<ThemeId,{kind:'flip'|'depth'|'rays';background?:string;back?:string;glass?:string;frame?:string}>={
 'children-room':{kind:'flip',back:'assets/themes/neutral/back.webp',frame:'assets/themes/neutral/front.webp'},
 neutral:{kind:'flip',back:'assets/themes/neutral/back.webp',frame:'assets/themes/neutral/front.webp'},
 winter:{kind:'depth',frame:'assets/flashcards/tree-hollow.webp'},
 spring:{kind:'depth',frame:'assets/flashcards/tree-hollow.webp'},
 summer:{kind:'depth',frame:'assets/flashcards/tree-hollow.webp'},
 autumn:{kind:'depth',frame:'assets/flashcards/tree-hollow.webp'},
 forest:{kind:'depth',frame:'assets/flashcards/tree-hollow.webp'},
 space:{kind:'rays',background:'assets/flashcards/space-laboratory.webp',back:'assets/flashcards/camera-back.webp',glass:'assets/flashcards/camera-glass.webp',frame:'assets/flashcards/camera-frame.webp'}
};



