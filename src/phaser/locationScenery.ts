import type {Scene} from 'phaser';
import {assetUrl} from '../design-system/themes.ts';
import {compileLocation,type LocationNode} from '../scene-engine/locations.mjs';

const structuralNodes=new Set(['group','mask','anchor','path','zone']);

export function mountLocationScenery(scene:Scene,id:string,load:(src:string)=>Promise<HTMLImageElement|null>){
 const texture=scene.textures.createCanvas('location-scenery',1,1);
 if(!texture)return;
 const ctx=texture.getContext(),layer=scene.add.image(0,0,texture).setOrigin(0).setDepth(-.5);
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const assets=new Map<string,HTMLImageElement|null>();
 let disposed=false,time=0,pendingMs=0;
 const draw=()=>{
  const {width,height}=texture;
  const {nodes,fill}=compileLocation(id,width,height,{time,reducedMotion:motion.matches});
  const byId=new Map(nodes.map(node=>[node.id,node]));
  ctx.resetTransform();ctx.fillStyle=fill;ctx.fillRect(0,0,width,height);
  for(const node of nodes){
   const {source}=node;
   if(!node.visible||structuralNodes.has(source.type))continue;
   const asset=source.asset;
   if(asset&&!assets.has(asset)){
    assets.set(asset,null);
    void load(assetUrl(asset,import.meta.env.BASE_URL)).then(image=>{
     if(disposed||!image)return;
     assets.set(asset,image);
     draw();
    });
   }
   const image=asset&&assets.get(asset);
   if(asset&&!image)continue;
   ctx.save();
   for(let ancestor:LocationNode|undefined=node;ancestor;ancestor=byId.get(ancestor.source.parent??'')){
    const mask=byId.get(ancestor.source.mask??'');
    if(!mask)continue;
    ctx.setTransform(...mask.matrix);
    ctx.beginPath();
    ctx.roundRect(0,0,mask.source.width,mask.source.height,mask.source.radius??0);
    ctx.clip();
   }
   ctx.setTransform(...node.matrix);
   ctx.globalAlpha=node.opacity;
   if(image)ctx.drawImage(image,0,0,source.width,source.height);
   else{
    ctx.fillStyle=source.color??'#b5d1b1';
    ctx.beginPath();
    ctx.roundRect(0,0,source.width,source.height,source.radius??0);
    ctx.fill();
   }
   ctx.restore();
  }
 };
 const resize=()=>{
  const {width,height}=scene.scale;
  texture.setSize(Math.max(1,width),Math.max(1,height));
  layer.setSizeToFrame().setDisplaySize(width,height);
  draw();
 };
 const update=(_time:number,delta:number)=>{
  if(document.hidden||motion.matches)return;
  pendingMs+=delta;
  if(pendingMs<1000/30)return;
  time+=pendingMs/1000;pendingMs=0;
  draw();
 };
 scene.scale.on('resize',resize);
 scene.events.on('update',update);
 motion.addEventListener('change',draw);
 scene.events.once('shutdown',()=>{
  disposed=true;scene.scale.off('resize',resize);scene.events.off('update',update);
  motion.removeEventListener('change',draw);
 });
 resize();
}
