import {useEffect,useLayoutEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import type {GameObjects} from 'phaser';
import {artworkSource,detectedArtworkBounds} from '../CardArtwork.tsx';
import type {ImageVariant} from '../model.ts';
import type {Display} from '../material-types.ts';
import {clientToBoard} from './boardGeometry.ts';
import {createSceneCardMotion,type SceneCardMotionRefresh} from './sceneCardMotion.ts';
import {createSceneCardDrag,type BeginSceneCardDrag,type LiftSceneCard} from './sceneCardDrag.ts';

import {PORTRAIT_SCENE_QUERY,renderSeasonalScenery} from '../design-system/SeasonalScenery.tsx';
import {mountLocationScenery} from './locationScenery.ts';
import {mountSpaceScenery,type SpaceScenery} from './spaceScenery.ts';
import {THEMES,assetUrl,type ThemeId,type ForestSeason} from '../design-system/themes.ts';
import {MOTION} from '../design-system/motion.ts';

type PlayBackdrop={src:string;fill:number;driftMs:number;portraitSrc?:string;season?:ForestSeason;space?:SpaceScenery;location?:string};

/** The same theme configuration drives the approved preview and the live scene. */
export function useSceneBackdrop(theme:ThemeId){
 return useMemo(()=>{
  const scene=THEMES[theme].scene;
  if(!scene.background)return;
  const base=import.meta.env.BASE_URL;
  return {src:assetUrl(scene.background,base),fill:parseInt(scene.fill.slice(1),16),
   driftMs:scene.motion==='drift'?MOTION.backgroundDriftMs:0,season:scene.season,location:scene.location,
   space:theme==='space'?{...scene.effects,sprites:scene.sprites.map(sprite=>({...sprite,src:assetUrl(sprite.src,base)}))}:undefined,
   portraitSrc:scene.portraitBackground?assetUrl(scene.portraitBackground,base):undefined};
 },[theme]);
}
type BoardPainter=(graphics:GameObjects.Graphics,color:(token:string)=>number,radius:number,pulse:number,border:number)=>void;

type BoardRect={left:number;top:number;width:number;height:number};
type BoardLabel=BoardRect&{text:string;color?:string};
type BoardArtwork=BoardRect&{image:ImageVariant;fallback:string};
export type PaletteFace={text:string;image?:ImageVariant;source?:string;display?:Display;caption?:string;material?:true;action?:true;icon?:string;slot?:true;notice?:true;static?:true};
export type PalettePanel={element:HTMLElement;heading:HTMLElement;text:string;hoverOnly?:true;hoverTarget?:HTMLElement;field?:true};
export const paletteSelector='[data-palette-card],[data-palette-action],[data-palette-notice]';

export type PlayRuntime={
 key:string;
 paused?:boolean;
 setPaused?:(paused:boolean)=>void;
 celebrating?:boolean;
 frame:(ms:number)=>void;
 dispatch:((command:()=>void)=>void)|null;
 schedule?:(delayMs:number,command:()=>void)=>()=>void;
 beginCardDrag?:BeginSceneCardDrag;
 beginCardDragImpl?:BeginSceneCardDrag;
 skipCardLayoutMotion?:()=>boolean;
 refreshCardLayout?:SceneCardMotionRefresh;
 placePalette?:(element:HTMLElement,faces:PaletteFace[],panels?:PalettePanel[])=>()=>void;
 placeBoardArtwork?:(element:HTMLElement,artwork:BoardArtwork[])=>()=>void;
 placeBoardLabels?:(element:HTMLElement,labels:BoardLabel[])=>()=>void;
 placeBoardNotice?:(element:HTMLElement,text:string)=>()=>void;
 paintBoard?:(element:HTMLElement,paint:BoardPainter,pulse?:boolean)=>()=>void;
};
export function usePlayScene(key:string,frame:(ms:number)=>void=()=>{}){
 const current=useRef<PlayRuntime>({key,frame,dispatch:null});
 current.current.frame=frame;
 if(!current.current.beginCardDrag){
  current.current.beginCardDrag=(source,x,y)=>{
   let attempts=0;const start=()=>{attempts++;source.dataset.sceneCardDragImplAttempts=String(attempts);const impl=current.current.beginCardDragImpl;source.dataset.sceneCardDragImplReady=String(!!impl);return impl?.(source,x,y)};let active=start(),ended=false,raf=0,lastX=x,lastY=y;
   const tryStart=()=>{
    if(ended||active)return;
    active=start();
    if(active)active.move(lastX,lastY);
    else raf=requestAnimationFrame(tryStart);
   };
   if(!active)raf=requestAnimationFrame(tryStart);
   return {
    move:(nextX,nextY)=>{
     lastX=nextX;lastY=nextY;
     tryStart();
     active?.move(nextX,nextY);
    },
    end:()=>{ended=true;cancelAnimationFrame(raf);active?.end()}
   };
  };
 }
 return current.current;
}
/** Read the board slot and publish geometry through the active scene. */
export function usePlayLayout<T>(runtime:PlayRuntime|undefined,layout:(width:number,height:number)=>T){
 const [element,setElement]=useState<HTMLDivElement|null>(null);
 const [result,setResult]=useState<{element:HTMLDivElement;layout:typeof layout;geometry:T}>();
 useLayoutEffect(()=>{
  if(!element)return;
  const apply=()=>setResult({
   element,layout,geometry:layout(element.clientWidth,element.clientHeight)
  });
  const update=()=>runtime?runtime.dispatch?.(apply):apply();
  const observer=new ResizeObserver(update);
  observer.observe(element);
  update();
  return ()=>observer.disconnect();
 },[runtime,element,layout]);
 return {element,setElement,geometry:result?.element===element&&result.layout===layout?result.geometry:undefined};
}

/** Preserve a partially elapsed turn when the teacher pauses the scene. */
export function useSceneDeadline<Key>(key:Key|null,paused:boolean,duration:number,fire:()=>void,onFrame?:(elapsed:number)=>void){
 const clock=useRef({key,elapsed:0,fired:false});
 if(clock.current.key!==key)clock.current={key,elapsed:0,fired:false};
 return (ms:number)=>{
  const timer=clock.current;
  if(!key||paused||timer.fired)return;
  timer.elapsed=Math.min(duration,timer.elapsed+ms);
  onFrame?.(timer.elapsed);
  if(timer.elapsed>=duration){timer.fired=true;fire()}
 };
}

/** Publish whole seconds to the toolbar while retaining partial seconds in the scene. */
export function useSceneRoundClock(active:boolean,timed:boolean,initialSeconds:number){
 const time=useRef({elapsedMs:0,remainingMs:initialSeconds*1000});
 const activeRef=useRef(active);
 activeRef.current=active;
 function setActive(next:boolean){activeRef.current=next;}
 const [seconds,setSeconds]=useState({elapsed:0,remaining:initialSeconds});
 const read=()=>({elapsed:Math.floor(time.current.elapsedMs/1000),remaining:Math.ceil(time.current.remainingMs/1000)});
 function advance(ms:number){
  // The Phaser frame callback can retain an older render closure. Read the
  // latest active flag through a stable ref before consuming queued frame time.
  if(!activeRef.current)return;
  const before=read();
  const elapsed=timed?Math.min(ms,time.current.remainingMs):ms;
  time.current.elapsedMs+=elapsed;
  if(timed)time.current.remainingMs-=elapsed;
  const next=read();
  if(next.elapsed!==before.elapsed||next.remaining!==before.remaining)setSeconds(next);
 }
 function reset(remaining:number){
  time.current={elapsedMs:0,remainingMs:remaining*1000};
  setSeconds(read());
 }
 function setRemaining(remaining:number){
  time.current.remainingMs=remaining*1000;
  setSeconds(read());
 }
 function addTime(extra:number){
  if(time.current.remainingMs<=0)return;
  time.current.remainingMs+=extra*1000;
  setSeconds(read());
 }
 return {...seconds,advance,reset,setRemaining,addTime,setActive};
}

/** One Phaser scene owns the measured board, commands, animation and update
 * loop. React renders the accessible contents of its DOM game object. */
export function PlayScene({runtime,backdrop,children}:{runtime:PlayRuntime;backdrop?:PlayBackdrop;children:ReactNode}){
 const host=useRef<HTMLDivElement>(null);
 const [root,setRoot]=useState<HTMLElement>();
 useEffect(()=>{
  const el=host.current!;
  let disposed=false,game:import('phaser').Game|undefined;
  // React can remove the scene before its children's effect cleanups run.
  // Dispose external observers and scene resources before destroying Phaser.
  const sceneResources=new Set<()=>void>();
  const ownResource=(release:()=>void)=>{
   const cleanup=()=>{if(sceneResources.delete(cleanup))release()};
   sceneResources.add(cleanup);
   return cleanup;
  };
  const releaseResources=()=>{for(const cleanup of [...sceneResources].reverse())cleanup()};
  void import('phaser').then(({Game,Scene,Scale,CANVAS})=>{
   if(disposed)return;
   class Board extends Scene{
    constructor(){super(runtime.key)}
    create(){
     if(disposed)return;
     const board=document.createElement('div');
     board.className='zg-play-content';
     const surface=this.add.dom(0,0,board).setOrigin(0);
     const toBoard=(x:number,y:number)=>clientToBoard(board.getBoundingClientRect(),this.scale.width,this.scale.height,x,y);
     const size=()=>{
      board.style.width=this.scale.width+'px';
      board.style.height=this.scale.height+'px';
      surface.updateSize();
     };
     size();this.scale.on('resize',size);
     const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
     const alignLayer=(element:HTMLElement,layer:GameObjects.Graphics|GameObjects.Container)=>{
      const rect=element.getBoundingClientRect();
      const origin=toBoard(rect.left,rect.top);
      layer.setPosition(origin.x+element.clientLeft,origin.y+element.clientTop);
     };
     const makeLabel=(x:number,y:number,text:string,styles:CSSStyleDeclaration,color?:string)=>
      this.add.text(x,y,text,{fontFamily:styles.getPropertyValue('--v-font-display').trim(),
       fontStyle:styles.getPropertyValue('--v-reading-weight').trim(),align:'center',color:color??styles.color}).setOrigin(.5);
     const fitLabel=(item:GameObjects.Text,width:number,height:number,fontSize:number,maxLines=2)=>{
      if(disposed||!item.scene)return;
      let size=fontSize;
      item.setWordWrapWidth(width,false).setFontSize(size);
      while(size>8&&item.getWrappedText().length>maxLines)item.setFontSize(--size);
      item.updateText();
      item.setScale(Math.min(1,width/Math.max(1,item.width),height/Math.max(1,item.height)));
     };
     const cssColor=(value:string,fallback:number)=>{
      const match=value.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
      if(match)return (Number(match[1])<<16)|(Number(match[2])<<8)|Number(match[3]);
      const hex=value.trim().replace('#','');
      if(/^[0-9a-f]{6}$/i.test(hex))return Number.parseInt(hex,16);
      return fallback;
     };
     runtime.placeBoardLabels=(element,labels)=>{
      const layer=this.add.container().setDepth(1);
      const styles=getComputedStyle(element);
      const texts=labels.map(label=>{
       const {left,top,width,height,text,color}=label;
       const item=makeLabel(left+width/2,top+height/2,text,styles,color);
       layer.add(item);
       return {item,width:Math.max(1,width-8),height:Math.max(1,height-8)};
      });
      const align=()=>{
       if(disposed||!layer.scene)return;
       alignLayer(element,layer);
       const fontSize=Math.max(1,Math.floor(parseFloat(styles.fontSize)));
       for(const {item,width,height} of texts)fitLabel(item,width,height,fontSize);
      };
      this.scale.on('resize',align);
      document.fonts.addEventListener('loadingdone',align);
      align();
      return ownResource(()=>{
       this.scale.off('resize',align);
       document.fonts.removeEventListener('loadingdone',align);
       layer.destroy();
      });
     };
     runtime.placeBoardNotice=(element,text)=>{
      const layer=this.add.container().setDepth(2);
      const styles=getComputedStyle(element);
      const background=this.add.graphics();
      const label=this.add.text(0,0,text,{fontFamily:styles.fontFamily||styles.getPropertyValue('--v-font-display').trim(),
       fontStyle:styles.fontWeight||styles.getPropertyValue('--v-reading-weight').trim(),
       fontSize:styles.fontSize,align:'center',color:styles.color||'#1e2b38',wordWrap:{width:Math.max(32,element.clientWidth||320),useAdvancedWrap:true}}).setOrigin(.5);
      layer.add([background,label]);
      const radius=Math.max(0,parseFloat(styles.borderRadius)||0);
      const paddingX=(parseFloat(styles.paddingLeft)||0)+(parseFloat(styles.paddingRight)||0);
      const paddingY=(parseFloat(styles.paddingTop)||0)+(parseFloat(styles.paddingBottom)||0);
      const align=()=>{
       if(disposed||!layer.scene)return;
       const rect=element.getBoundingClientRect();
       const origin=toBoard(rect.left,rect.top);
       const width=Math.max(1,rect.width),height=Math.max(1,rect.height);
       layer.setPosition(origin.x+element.clientLeft,origin.y+element.clientTop);
       background.clear().fillStyle(cssColor(styles.backgroundColor,0xffffff),.86).fillRoundedRect(0,0,width,height,radius);
       label.setPosition(width/2,height/2).setWordWrapWidth(Math.max(1,width-paddingX),false).setText(text);
       label.setScale(Math.min(1,Math.max(1,width-paddingX)/Math.max(1,label.width),Math.max(1,height-paddingY)/Math.max(1,label.height)));
      };
      const previous={color:element.style.color,background:element.style.background};
      element.style.color='transparent';
      element.style.background='transparent';
      this.scale.on('resize',align);
      document.fonts.addEventListener('loadingdone',align);
      align();
      return ownResource(()=>{
       this.scale.off('resize',align);
       document.fonts.removeEventListener('loadingdone',align);
       element.style.color=previous.color;
       element.style.background=previous.background;
       layer.destroy();
      });
     };
     const loadedArtwork=new Map<string,Promise<HTMLImageElement|null>>();
     const loadArtwork=(src:string)=>{
      const existing=loadedArtwork.get(src);
      if(existing)return existing;
      const loading=new Promise<HTMLImageElement|null>(resolve=>{
       const image=new Image();
       image.onload=()=>resolve(image);
       image.onerror=()=>resolve(null);
       image.src=src;
      });
      loadedArtwork.set(src,loading);
      return loading;
     };
     if(backdrop?.location)mountLocationScenery(this,backdrop.location,loadArtwork);
     else if(backdrop){
      const base=this.add.rectangle(0,0,1,1,backdrop.fill).setOrigin(0).setDepth(-2);
      const fitBase=()=>base.setSize(this.scale.width,this.scale.height);
      this.scale.on('resize',fitBase);
      this.events.once('shutdown',()=>this.scale.off('resize',fitBase));
      fitBase();
      const portrait=matchMedia(PORTRAIT_SCENE_QUERY);
      const drift=motion&&backdrop.driftMs>0;
      const position={progress:0};
      let picture:GameObjects.Image|undefined;
      const fitPicture=()=>{
       if(!picture)return;
       const {width,height}=this.scale;
       if(drift){
        picture.setDisplaySize(width/.9,height/.9);
        picture.setPosition((width-picture.displayWidth)*(.4+.2*position.progress),
         (height-picture.displayHeight)*(.45+.1*position.progress));
       }else{
        picture.setScale(Math.max(width/picture.width,height/picture.height));
        picture.setPosition((width-picture.displayWidth)/2,(height-picture.displayHeight)/2);
       }
      };
      const currentSource=()=>portrait.matches&&backdrop.portraitSrc?backdrop.portraitSrc:backdrop.src;
      const loadPicture=()=>{
       const src=currentSource();
       void loadArtwork(src).then(source=>{
        if(disposed||!source||src!==currentSource())return;
        const texture=this.textures.exists(src)?this.textures.get(src):this.textures.addImage(src,source);
        if(!texture)return;
        if(picture)picture.setTexture(src);
        else picture=this.add.image(0,0,texture).setOrigin(0).setDepth(-1);
        fitPicture();
       });
      };
      this.scale.on('resize',fitPicture);
      if(backdrop.portraitSrc)portrait.addEventListener('change',loadPicture);
      this.events.once('shutdown',()=>{
       this.scale.off('resize',fitPicture);
       portrait.removeEventListener('change',loadPicture);
      });
      loadPicture();
      if(drift)this.tweens.add({targets:position,progress:1,duration:backdrop.driftMs/2,
       ease:'Sine.easeInOut',yoyo:true,repeat:-1,onUpdate:fitPicture});
      if(backdrop.space)mountSpaceScenery(this,backdrop.space,loadArtwork,()=>runtime.celebrating===true);
      if(backdrop.season){
       const texture=this.textures.createCanvas('seasonal-scenery',1,1);
       const scenery=texture&&renderSeasonalScenery(texture.getCanvas(),backdrop.season,portrait);
       if(texture&&scenery){
        const layer=this.add.image(0,0,texture).setOrigin(0).setDepth(-.5);
        const resize=()=>{
         const {width,height}=this.scale;
         texture.setSize(width,height);
         layer.setSizeToFrame().setDisplaySize(width,height);
         scenery.resize(width,height);
        };
        this.scale.on('resize',resize);
        portrait.addEventListener('change',resize);
        this.events.on('update',scenery.advance);
        this.events.once('shutdown',()=>{
         scenery.destroy();
         this.scale.off('resize',resize);
         portrait.removeEventListener('change',resize);
         this.events.off('update',scenery.advance);
        });
        resize();
       }
      }
     }
     const artworkTexture=(src:string,image:ImageVariant,source:HTMLImageElement)=>{
      const texture=this.textures.exists(src)?this.textures.get(src):this.textures.addImage(src,source);
      if(!texture)return undefined;
      const bounds=image.bounds??detectedArtworkBounds(src,source);
      let frame:string|undefined;
      if(bounds){
       const sx=source.naturalWidth/bounds.sourceWidth,sy=source.naturalHeight/bounds.sourceHeight;
       const x=Math.max(0,Math.floor(bounds.x*sx)),y=Math.max(0,Math.floor(bounds.y*sy));
       const w=Math.min(source.naturalWidth-x,Math.ceil(bounds.width*sx));
       const h=Math.min(source.naturalHeight-y,Math.ceil(bounds.height*sy));
       if(w>0&&h>0){
        frame=[x,y,w,h].join(':');
        if(!texture.has(frame))texture.add(frame,0,x,y,w,h);
       }
      }
      return {texture,frame};
     };
     runtime.placeBoardArtwork=(element,artwork)=>{
      const layer=this.add.container().setDepth(1);
      const cleanups:(()=>void)[]=[];
      let active=true;
      const align=()=>{if(active&&!disposed&&layer.scene)alignLayer(element,layer)};
      this.scale.on('resize',align);
      align();
      for(const {image,left,top,width,height,fallback} of artwork){
       const src=artworkSource(image);
       void loadArtwork(src).then(source=>{
        if(!active||disposed||!layer.scene)return;
        if(!source){
         const cleanup=runtime.placeBoardLabels?.(element,[{left,top,width,height,text:fallback}]);
         if(cleanup)cleanups.push(cleanup);
         return;
        }
        const resolved=artworkTexture(src,image,source);
        if(!resolved)return;
        const {texture,frame}=resolved;
        const item=this.add.image(left+width/2,top+height/2,texture,frame).setOrigin(.5);
        item.setScale(Math.min(width/item.width,height/item.height));
        layer.add(item);
       });
      }
      return ownResource(()=>{
       active=false;
       this.scale.off('resize',align);
       cleanups.forEach(cleanup=>cleanup());
       layer.destroy();
      });
     };
     const paletteDrags=new WeakMap<HTMLElement,()=>ReturnType<LiftSceneCard>>();
     let paletteDragRegistrations=0;
     runtime.placePalette=(element,faces,panels=[])=>{
      const maskShape=this.make.graphics({},false);
      const mask=maskShape.createGeometryMask();
      const buttons=Array.from(element.querySelectorAll<HTMLElement>(paletteSelector));
      let active=true;
      const iconTexture=(src:string,color:string,source:HTMLImageElement)=>{
       const key=src+':'+color;
       if(this.textures.exists(key))return key;
       const texture=this.textures.createCanvas(key,source.naturalWidth*3,source.naturalHeight*3);
       if(!texture)return undefined;
       const ctx=texture.getContext();
       ctx.drawImage(source,0,0,texture.width,texture.height);
       ctx.globalCompositeOperation='source-in';
       ctx.fillStyle=color;
       ctx.fillRect(0,0,texture.width,texture.height);
       texture.refresh();
       return key;
      };
      // Both card faces and group headings use the existing SVG representation.
      // Its viewBox, symbols and colors come from TaskDisplay, not a second geometry engine.
      const schemaTexture=async(svg:SVGSVGElement,styles:CSSStyleDeclaration,ink:string)=>{
       const copy=svg.cloneNode(true) as SVGSVGElement;
       const box=svg.viewBox.baseVal;
       if(!box.width||!box.height)return;
       copy.setAttribute('width',String(box.width*3));copy.setAttribute('height',String(box.height*3));
       const markup=new XMLSerializer().serializeToString(copy)
        .replaceAll('currentColor',ink)
        .replace(/var\((--[\w-]+)\)/g,(_,token)=>styles.getPropertyValue(token).trim()||ink);
       const src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(markup);
       const source=await loadArtwork(src);
       if(!active||disposed||!source)return;
       return this.textures.exists(src)?this.textures.get(src):this.textures.addImage(src,source);
      };
      const panelViews=panels.map(panel=>{
       const styles=getComputedStyle(panel.element),headingStyle=getComputedStyle(panel.heading);
       const graphics=this.add.graphics().setDepth(0);
       const schema=panel.field?null:panel.heading.querySelector<SVGSVGElement>('svg.exercise-schema');
       const label=makeLabel(0,0,schema?'…':panel.text,headingStyle,headingStyle.getPropertyValue('--setup-accent').trim()).setDepth(1);
       return {...panel,styles,headingStyle,graphics,label,schema,art:undefined as GameObjects.Image|undefined};
      });
      const views=buttons.map((button,index)=>{
       const face=faces[index],styles=getComputedStyle(button);
       const layer=this.add.container().setDepth(1).setMask(mask);
       const background=this.add.graphics();
       const d=face.display;
       const graphical=d&&d.kind!=='text'&&d.kind!=='image'&&(d.kind!=='comparison'||!!d.srcs?.length);
       // A graphical task must never reveal its number or scheme as a loading fallback.
       const label=makeLabel(0,0,graphical?'…':face.text,styles,button.matches('.v-card,.v-card-surface')?styles.getPropertyValue('--setup-type').trim()||styles.color:face.material?styles.getPropertyValue('--ui-paper').trim():styles.color);
       if(face.action||face.notice||face.slot)label.setFontFamily(styles.fontFamily).setFontStyle(styles.fontWeight);
       layer.add([background,label]);
       const iconSlot=face.icon?button.querySelector<HTMLElement>('.garden-icon'):null;
       const captionSlot=face.caption?button.querySelector<HTMLElement>('small'):null;
       const caption=captionSlot?makeLabel(0,0,face.caption!,getComputedStyle(captionSlot),styles.getPropertyValue('--setup-type').trim()):undefined;
       if(caption)layer.add(caption);
       // Both renderer branches of BoundedArtwork occupy the same live slot.
       // Re-resolve it on alignment: crop detection can replace IMG with SVG.
       const findMainSlot=()=>face.material?button.querySelector('.exercise-face,.v-bounded-artwork,.v-artwork,.v-game-copy'):null;
       const mainSlot=findMainSlot();
       const view={button,face,iconSlot,styles,layer,background,label,caption,captionSlot,mainSlot,findMainSlot,art:undefined as GameObjects.Image|undefined,parts:[] as {slot:Element;item:GameObjects.Image|GameObjects.Text}[],held:false,width:0,height:0};
       const addParts=async()=>{
        const d=face.display;
        if(!d)return;
        const svg=button.querySelector<SVGSVGElement>('svg.exercise-schema');
        if(svg){
         const texture=await schemaTexture(svg,styles,styles.getPropertyValue('--setup-type').trim()||'#334559');
         if(!texture||!active||disposed||!layer.scene)return;
         const item=this.add.image(0,0,texture).setOrigin(.5);
         layer.add(item);view.parts.push({slot:svg,item});label.setVisible(false);align();
        }else if(d.kind==='quantity'||d.kind==='comparison'&&d.srcs?.length){
         const slots=Array.from(button.querySelectorAll<HTMLElement>('.exercise-quantity>div'));
         const sources=d.srcs??[];
         const plans=slots.map((slot,i)=>{
          const src=sources[(d.kind==='comparison'&&i>=d.left?i-d.left:i)%sources.length];
          return {slot,image:src?{id:src,src}:undefined};
         });
         const loaded=await Promise.all(plans.map(async({slot,image})=>({slot,image,source:image?await loadArtwork(artworkSource(image)):null})));
         if(!active||disposed||!layer.scene||loaded.some(({source})=>!source))return;
         for(const {slot,image,source} of loaded){
          if(!image||!source)continue;
          const resolved=artworkTexture(artworkSource(image),image,source);
          if(!resolved)continue;
          const item=this.add.image(0,0,resolved.texture,resolved.frame).setOrigin(.5);
          layer.add(item);view.parts.push({slot,item});
         }
         const operator=button.querySelector('.exercise-operator');
         if(operator&&d.kind==='comparison'){
          const item=makeLabel(0,0,d.operator||'?',styles,styles.getPropertyValue('--setup-type').trim());
          layer.add(item);view.parts.push({slot:operator,item});
         }
         label.setVisible(false);align();
        }
       };
       if(face.icon){
        const src=face.icon;
        void loadArtwork(src).then(source=>{
         if(!active||disposed||!layer.scene||!source)return;
         const texture=iconTexture(src,styles.color,source);
         if(!texture)return;
         view.art=this.add.image(0,0,texture).setOrigin(.5);
         layer.add(view.art);
         label.setVisible(false);
         align();
        });
       }else if(face.display&&face.display.kind!=='text'&&face.display.kind!=='image'){
        void addParts();
       }else if(face.image||face.display?.kind==='image'){
        const image=face.display?.kind==='image'?{id:face.display.src,src:face.display.src}:face.image!,src=face.source??artworkSource(image);
        void loadArtwork(src).then(source=>{
         if(!active||disposed||!layer.scene||!source)return;
         const resolved=artworkTexture(src,image,source);
         if(!resolved)return;
         view.art=this.add.image(0,0,resolved.texture,resolved.frame).setOrigin(.5);
         layer.add(view.art);
         label.setVisible(false);
         align();
        });
       }
       return view;
      });
      // Expose the position of the actual lifted scene object on its accessible source.
      // No DOM rendering copy is needed for palette cards.
      const showDragCenter=(view:(typeof views)[number])=>{
       if(view.held&&view.layer.visible&&view.layer.alpha>0&&view.layer.depth===10&&!view.layer.mask){
        view.button.dataset.scenePaletteDragCenter=JSON.stringify({
         x:(view.layer.x+view.width/2)/this.scale.width,
         y:(view.layer.y+view.height/2)/this.scale.height
        });
       }else delete view.button.dataset.scenePaletteDragCenter;
      };
      const align=()=>{
       // Conveyor keeps its accessible DOM anchors in layout while Phaser paints
       // the visible cards. Ignore DOM position drift during pause; resume will
       // re-measure on the next scene frame instead of moving the frozen palette.
       if(!active||disposed||runtime.paused)return;
       const rect=element.getBoundingClientRect();
       const start=toBoard(rect.left+element.clientLeft,rect.top+element.clientTop);
       const end=toBoard(rect.left+element.clientLeft+element.clientWidth,rect.top+element.clientTop+element.clientHeight);
       maskShape.clear().fillStyle(0xffffff).fillRect(start.x,start.y,end.x-start.x,end.y-start.y);
       for(const panel of panelViews){
        const {element:slot,heading,styles,headingStyle,graphics,label}=panel;
        const bounds=slot.getBoundingClientRect(),a=toBoard(bounds.left,bounds.top),b=toBoard(bounds.right,bounds.bottom);
        const w=b.x-a.x,h=b.y-a.y,r=parseFloat(styles.borderTopLeftRadius)||0;
        const hovering=(panel.hoverTarget??slot).hasAttribute('data-card-drop-hover');
        const edge=hovering?'--ui-accent':slot.classList.contains('drop-ready')?'--ui-deep':'--ui-field-edge';
        graphics.clear().setPosition(a.x,a.y);
        if(panel.field){
         label.setVisible(false);
         graphics.fillStyle(cssColor(styles.getPropertyValue('--ui-paper'),0xfffdf6),.45).fillRoundedRect(0,0,w,h,r);
         continue;
        }
        if(panel.hoverOnly){
         label.setVisible(false);
         if(hovering){graphics.lineStyle(2,cssColor(styles.getPropertyValue('--ui-accent'),0x635b4a)).strokeRoundedRect(0,0,w,h,r);slot.dataset.scenePaletteHover='true'}else delete slot.dataset.scenePaletteHover;
         continue;
        }
        graphics.fillStyle(cssColor(styles.getPropertyValue(hovering?'--ui-pale':'--ui-paper'),0xfffdf6),hovering?1:.45).fillRoundedRect(0,0,w,h,r);
        graphics.lineStyle(hovering?2:1,cssColor(styles.getPropertyValue(edge),0x635b4a)).strokeRoundedRect(0,0,w,h,r);
        const head=heading.getBoundingClientRect(),p=toBoard(head.left,head.top),q=toBoard(head.right,head.bottom);
        label.setPosition((p.x+q.x)/2,(p.y+q.y)/2);
        fitLabel(label,Math.max(1,q.x-p.x),Math.max(1,q.y-p.y),Math.max(1,parseFloat(getComputedStyle(heading.querySelector('.v-game-copy-text')||heading).fontSize)));
        if(panel.art&&panel.schema){
         const rect=panel.schema.getBoundingClientRect(),a=toBoard(rect.left,rect.top),b=toBoard(rect.right,rect.bottom);
         panel.art.setPosition((a.x+b.x)/2,(a.y+b.y)/2).setScale(Math.min((b.x-a.x)/panel.art.width,(b.y-a.y)/panel.art.height));
         slot.dataset.scenePaletteHeading=JSON.stringify({width:panel.art.displayWidth,height:panel.art.displayHeight,fallback:label.visible});
        }else delete slot.dataset.scenePaletteHeading;
       }
       for(const view of views){
        const {button,face,iconSlot,styles,layer,background,label,art,held}=view;
        if(!layer.scene||!label.scene)continue;
        const rect=button.getBoundingClientRect();
        const start=toBoard(rect.left,rect.top),end=toBoard(rect.right,rect.bottom);
        const width=end.x-start.x,height=end.y-start.y;
        view.width=width;view.height=height;
        if(!held)layer.setPosition(start.x,start.y);
        const disabled=button.matches(':disabled');
        layer.setAlpha(disabled&&!face.slot ? .78 : 1);
        const color=(token:string,fallback:number)=>{
         const hex=styles.getPropertyValue(token).trim();
         return /^#[0-9a-f]{6}$/i.test(hex)?parseInt(hex.slice(1),16):fallback;
        };
        const paper=color('--ui-paper',0xfffdf6);
        const outline=color('--ui-outline',0x635b4a);
        const fill=button.dataset.answer==='negative'?color('--ui-required',outline):face.icon||face.material&&face.action?color('--ui-deep',outline):paper;
        const radius=parseFloat(styles.borderTopLeftRadius)||0;
        const border=held?0:button.clientLeft;
        const insetRadius=face.action?Math.max(0,radius-border):radius;
        background.clear();
        if(face.notice){
         background.fillStyle(paper,.86).fillRoundedRect(0,0,width,height,radius);
         label.setColor(styles.getPropertyValue('--setup-type').trim()||styles.color);
        }else if(face.slot){
         const ink=color('--ui-deep',outline);
         background.fillStyle(paper,.84).fillRoundedRect(0,0,width,height,radius);
         background.lineStyle(2,ink);
         // The same measured response slot owns both its resting and drag-hover outline.
         for(let x=2;x<width-2;x+=10){background.lineBetween(x,1,Math.min(x+5,width-2),1);background.lineBetween(x,height-1,Math.min(x+5,width-2),height-1)}
         for(let y=2;y<height-2;y+=10){background.lineBetween(1,y,1,Math.min(y+5,height-2));background.lineBetween(width-1,y,width-1,Math.min(y+5,height-2))}
         label.setColor(styles.getPropertyValue('--ui-deep').trim());
        }else{
        if(face.action)background.fillStyle(face.icon||face.material?fill:outline).fillRoundedRect(0,0,width,height,radius);
        background.fillStyle(fill).fillRoundedRect(border,border,width-2*border,height-2*border,insetRadius);
        if(!held&&!disabled&&!face.static&&button.matches(':hover'))
         background.fillStyle(face.icon?0xffffff:color('--ui-accent',paper),face.icon ? .08 : .18)
          .fillRoundedRect(border,border,width-2*border,height-2*border,insetRadius);
        }
        if(art&&iconSlot){
         const slot=iconSlot.getBoundingClientRect();
         const topLeft=toBoard(slot.left,slot.top),bottomRight=toBoard(slot.right,slot.bottom);
         art.setPosition(width/2,height/2).setScale(Math.min((bottomRight.x-topLeft.x)/art.width,(bottomRight.y-topLeft.y)/art.height));
         button.dataset.scenePaletteArtwork=JSON.stringify({width:art.displayWidth,height:art.displayHeight,fallback:label.visible,prepared:false});
        }
        else {
         const localBox=(slot:Element|null)=>{
          if(!slot)return {x:4,y:4,w:Math.max(1,width-8),h:Math.max(1,height-8)};
          const box=slot.getBoundingClientRect(),p=toBoard(box.left,box.top),q=toBoard(box.right,box.bottom);
          return {x:p.x-start.x,y:p.y-start.y,w:Math.max(1,q.x-p.x),h:Math.max(1,q.y-p.y)};
         };
         const currentSlot=view.findMainSlot();
         if(currentSlot!==view.mainSlot){
          if(view.mainSlot)observer.unobserve(view.mainSlot);
          view.mainSlot=currentSlot;
          if(currentSlot)observer.observe(currentSlot);
         }
         const content=localBox(currentSlot);
         const scale=face.display?.kind==='image'?(face.display.scale??1):1;
         if(art){art.setPosition(content.x+content.w/2,content.y+content.h/2).setScale(scale*Math.min(content.w/art.width,content.h/art.height));button.dataset.scenePaletteArtwork=JSON.stringify({width:art.displayWidth,height:art.displayHeight,fallback:label.visible,prepared:!!face.source});}
         else{
          label.setPosition(content.x+content.w/2,content.y+content.h/2);
          fitLabel(label,content.w,content.h,Math.max(1,Math.floor(parseFloat(getComputedStyle(button.querySelector('.v-game-copy-text')||button).fontSize))),face.display?.kind==='text'&&face.text.length>45?Infinity:2);
         }
         for(const {slot,item} of view.parts){
          const box=localBox(slot);
          item.setPosition(box.x+box.w/2,box.y+box.h/2);
          if(item.type==='Text')fitLabel(item as GameObjects.Text,box.w,box.h,Math.max(1,Math.floor(parseFloat(styles.fontSize))));
          else item.setScale(Math.min(box.w/item.width,box.h/item.height));
         }
         if(view.parts.length){
          button.dataset.scenePaletteParts=JSON.stringify({images:view.parts.filter(p=>p.item.type==='Image'&&p.item.visible).length,texts:view.parts.filter(p=>p.item.type==='Text'&&p.item.visible).length,fallback:label.visible});
         }else delete button.dataset.scenePaletteParts;
         if(view.caption&&view.captionSlot){
          // While an artwork texture loads, its textual fallback already
          // identifies the item. Never render that same word twice.
          const waitingForArtwork=!!(face.image||face.display?.kind==='image')&&!art;
          view.caption.setVisible(!waitingForArtwork);
          const box=localBox(view.captionSlot);
          view.caption.setPosition(box.x+box.w/2,box.y+box.h/2);
          fitLabel(view.caption,box.w,box.h,Math.max(1,parseFloat(getComputedStyle(view.captionSlot.querySelector('span')||view.captionSlot).fontSize)));
          if(art&&currentSlot&&view.caption.visible){
           // Report real, placed scene object bounds (not a second geometry
           // formula), so a browser probe can assert separation and containment.
           const bounds=(item:GameObjects.Image|GameObjects.Text)=>({
            left:item.x-item.displayWidth/2,top:item.y-item.displayHeight/2,
            right:item.x+item.displayWidth/2,bottom:item.y+item.displayHeight/2
           });
           button.dataset.scenePaletteContentBounds=JSON.stringify({art:bounds(art),caption:bounds(view.caption)});
          }else delete button.dataset.scenePaletteContentBounds;
         }
        }
        const movingFeedback=button.hasAttribute('data-palette-moving')?button.dataset.feedback:undefined;
        const tone=movingFeedback==='wrong'?'--ui-required':movingFeedback==='correct'?'--ui-positive':button.classList.contains('sort-wrong')||button.classList.contains('verdict-bad')?'--ui-required':button.classList.contains('verdict-good')?'--ui-positive':button.classList.contains('chosen')?'--ui-accent':undefined;
        if(tone){
         const phase=Number(button.dataset.paletteFeedback)||0;
         if(movingFeedback&&phase>0&&motion)background.lineStyle(5,color(tone,outline),Math.sin(phase*Math.PI)*.65).strokeRoundedRect(3,3,width-6,height-6,Math.max(2,radius-3));
         background.lineStyle(2,color(tone,outline)).strokeRoundedRect(1,1,width-2,height-2,Math.max(2,radius-1));
        }
        if(button.hasAttribute('data-palette-moving'))button.dataset.scenePalettePosition=String(layer.x);
        button.dataset.scenePalettePaint=JSON.stringify({width,height,kind:face.slot?'slot':face.notice?'notice':face.action?'action':'card',visible:layer.visible&&background.visible&&layer.alpha>0&&background.alpha>0,alpha:layer.alpha*background.alpha});
        showDragCenter(view);
       }
      };
      for(const panel of panelViews)if(panel.schema){
       void schemaTexture(panel.schema,panel.headingStyle,panel.headingStyle.getPropertyValue('--setup-accent').trim()||'#334559').then(texture=>{
        if(!texture||!active||disposed||!panel.label.scene)return;
        panel.art=this.add.image(0,0,texture).setOrigin(.5).setDepth(1).setMask(mask);
        panel.label.setVisible(false);align();
       });
      }
      for(const view of views.filter(({face})=>!face.action&&!face.static&&!face.slot&&!face.notice)){paletteDrags.set(view.button,()=>{
       if(!active||disposed||!view.layer.scene){view.button.dataset.scenePaletteDragLiftState=!active?'inactive':disposed?'disposed':'detached-layer';return;}
       view.button.dataset.scenePaletteDragLiftState='ready';
       view.held=true;
       view.layer.clearMask().setDepth(10);
       align();
       view.button.dataset.scenePaletteDragLifecycle='lift-start';
       view.button.dataset.scenePaletteDragMoves='0';
       return {
        move:(x,y)=>{if(active&&!disposed&&view.layer.scene){view.layer.setPosition(x,y);view.button.dataset.scenePaletteDragMoves=String(Number(view.button.dataset.scenePaletteDragMoves||0)+1);view.button.dataset.scenePaletteDragLastPosition=JSON.stringify({x:view.layer.x,y:view.layer.y,held:view.held,depth:view.layer.depth,visible:view.layer.visible,alpha:view.layer.alpha,masked:!!view.layer.mask});showDragCenter(view)}},
        end:()=>{if(active&&!disposed&&view.layer.scene){view.button.dataset.scenePaletteDragLifecycle='lift-end';view.held=false;view.layer.setMask(mask).setDepth(1);align()}}
       };
      });paletteDragRegistrations++;}
      // Card motion changes position without changing the observed dimensions.
      // Follow the shared scene layout animation, including its final frame.
      let wasMoving=false;
      const syncMoving=()=>{
       const moving=views.some(({button})=>button.hasAttribute('data-scene-card-moving'));
       if(moving||wasMoving)align();
       wasMoving=moving;
      };
      this.events.on('postupdate',syncMoving);
      const observer=new ResizeObserver(align);
      observer.observe(element);
      const disabled=new MutationObserver(align);
      for(const {button,mainSlot,captionSlot} of views){
       observer.observe(button);
       if(mainSlot)observer.observe(mainSlot);
       if(captionSlot)observer.observe(captionSlot);
       disabled.observe(button,{attributes:true,attributeFilter:['disabled','class','aria-pressed']});
       if(button.hasAttribute('data-palette-card')){
        // BoundedArtwork asynchronously replaces the fallback image. The
        // same palette object must follow its new slot without losing drag.
        disabled.observe(button,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','class','aria-pressed']});
        for(const text of button.querySelectorAll('.v-game-copy-text,.v-caption-text span'))disabled.observe(text,{attributes:true,attributeFilter:['style']});
       }
      }
      for(const panel of panelViews){observer.observe(panel.element);observer.observe(panel.heading);for(const text of panel.heading.querySelectorAll('.v-game-copy-text'))disabled.observe(text,{attributes:true,attributeFilter:['style']});disabled.observe(panel.hoverTarget??panel.element,{attributes:true,attributeFilter:['class','data-card-drop-hover']});}
      this.scale.on('resize',align);
      element.addEventListener('scroll',align);
      element.addEventListener('pointerover',align);
      element.addEventListener('pointerout',align);
      document.fonts.addEventListener('loadingdone',align);
      align();
      return ownResource(()=>{
       active=false;
       observer.disconnect();
       disabled.disconnect();
       this.scale.off('resize',align);
       element.removeEventListener('scroll',align);
       element.removeEventListener('pointerover',align);
       element.removeEventListener('pointerout',align);
       document.fonts.removeEventListener('loadingdone',align);
       this.events.off('postupdate',syncMoving);
       for(const {button,layer} of views){delete button.dataset.scenePaletteDragCenter;delete button.dataset.scenePaletteContentBounds;delete button.dataset.scenePaletteParts;delete button.dataset.scenePaletteArtwork;delete button.dataset.scenePalettePaint;delete button.dataset.scenePalettePosition;if(paletteDrags.delete(button))paletteDragRegistrations=Math.max(0,paletteDragRegistrations-1);layer.destroy()}
       for(const panel of panelViews){delete panel.element.dataset.scenePaletteHeading;delete panel.element.dataset.scenePaletteHover;panel.art?.destroy();panel.label.destroy();panel.graphics.destroy()}
       mask.destroy();
       maskShape.destroy();
      });
     };
     runtime.paintBoard=(element,paint,pulse)=>{
      const graphics=this.add.graphics();
      const styles=getComputedStyle(element);
      const colors=new Map<string,number>();
      const color=(token:string)=>{
       const cached=colors.get(token);
       if(cached!==undefined)return cached;
       const hex=styles.getPropertyValue(token).trim();
       const value=/^#[0-9a-f]{6}$/i.test(hex)?parseInt(hex.slice(1),16):0x635b4a;
       colors.set(token,value);
       return value;
      };
      let phase=0;
      const render=()=>{
       if(disposed||!graphics.scene)return;
       graphics.clear();
       const border=element.clientLeft;
       const radius=Math.max(0,parseFloat(styles.borderTopLeftRadius)-border);
       paint(graphics,color,radius,phase,border);
      };
      const align=()=>{
       if(disposed||!graphics.scene)return;
       alignLayer(element,graphics);
       render();
      };
      this.scale.on('resize',align);
      align();
      const tween=pulse&&motion?this.tweens.addCounter({
       from:0,to:1,duration:1100,yoyo:true,repeat:-1,ease:'Sine.easeInOut',
       onUpdate:counter=>{phase=counter.getValue()??0;render()}
      }):undefined;
      return ownResource(()=>{this.scale.off('resize',align);tween?.remove();graphics.destroy()});
     };
     if(motion){
      surface.setAlpha(.2);
      this.tweens.add({targets:surface,alpha:1,duration:190,ease:'Sine.easeOut'});
     }
     const styles=getComputedStyle(el);
     const palette=['--setup-gold','--ui-accent','--ui-positive','--ui-paper'].map(key=>{
      const value=styles.getPropertyValue(key).trim();
      return /^#[0-9a-f]{6}$/i.test(value)?parseInt(value.slice(1),16):0xffc246;
     });
     const ripple=(event:PointerEvent)=>{
      if(!motion||!(event.target as Element).closest('button:enabled,[data-card-drop-hover]'))return;
      const {x,y}=toBoard(event.clientX,event.clientY);
      const ring=this.add.circle(x,y,12).setStrokeStyle(3,0xffcf55);
      for(let i=0;i<8;i++){
       const angle=i*Math.PI/4,distance=24+(i%3)*10;
       const spark=this.add.star(ring.x,ring.y,4,2,5,palette[i%palette.length]);
       this.tweens.add({targets:spark,x:ring.x+distance*Math.cos(angle),y:ring.y+distance*Math.sin(angle),angle:100,scale:.1,alpha:0,duration:450,ease:'Quad.easeOut',onComplete:()=>spark.destroy()});
      }
      this.tweens.add({targets:ring,scale:2.4,alpha:0,duration:300,ease:'Sine.easeOut',onComplete:()=>ring.destroy()});
     };
     board.addEventListener('pointerup',ripple,true);
     this.events.on('play-command',(apply:()=>void)=>apply());
     runtime.dispatch=apply=>{this.events.emit('play-command',apply)};
     runtime.setPaused=paused=>{
      runtime.paused=paused;
      runtime.refreshCardLayout?.setPaused(paused);
      this.tweens.timeScale=paused?0:1;
      this.time.timeScale=paused?0:1;
     };
     runtime.setPaused(runtime.paused??false);
     runtime.beginCardDragImpl=createSceneCardDrag(this,board,source=>{const lift=paletteDrags.get(source);source.dataset.scenePaletteDragSource=source.dataset.paletteId||'missing-id';source.dataset.scenePaletteDragRegisteredCount=String(paletteDragRegistrations);source.dataset.scenePaletteDragLookup=lift?'hit':'miss';return lift?.()});
     runtime.schedule=(delay,command)=>{
      const event=this.time.delayedCall(delay,command);
      return ()=>event.remove(false);
     };
     this.events.once('shutdown',()=>{
      releaseResources();
      this.scale.off('resize',size);board.removeEventListener('pointerup',ripple,true);
     });
     const content=document.createElement('div');
     content.className='zg-play-content';board.className='zg-play-layer';
     board.append(content);
     if(runtime.skipCardLayoutMotion){
      runtime.refreshCardLayout=createSceneCardMotion(this,board,()=>runtime.skipCardLayoutMotion?.()??false);
      runtime.refreshCardLayout.setPaused(runtime.paused??false);
     }
     setRoot(content);
    }
    update(_time:number,delta:number){if(!disposed&&!document.hidden)runtime.frame(Math.min(100,delta))}
   }
   game=new Game({type:CANVAS,parent:el,width:Math.max(1,el.clientWidth),height:Math.max(1,el.clientHeight),
    transparent:true,scale:{mode:Scale.RESIZE},dom:{createContainer:true},audio:{noAudio:true},scene:[new Board()]});
  });
  return ()=>{disposed=true;releaseResources();runtime.dispatch=null;runtime.setPaused=undefined;runtime.schedule=undefined;runtime.beginCardDragImpl=undefined;runtime.refreshCardLayout=undefined;runtime.paintBoard=undefined;runtime.placeBoardLabels=undefined;runtime.placeBoardNotice=undefined;runtime.placeBoardArtwork=undefined;runtime.placePalette=undefined;game?.destroy(true)};
 },[runtime,backdrop]);
 return <div ref={host} className="zg-play-scene" data-play-scene={runtime.key}>{root&&createPortal(children,root)}</div>;
}
