import {useEffect,useRef} from 'react';
import {assetUrl,THEMES,type ForestSeason} from './themes.ts';
type Placement={index:number;x:number;ground:number;height:number;anchor:number;mirror?:boolean;phase:number};
const layouts:Record<ForestSeason,Placement[]>={
 summer:[{index:1,x:.27,ground:.018,height:.37,anchor:.50,phase:.7},{index:3,x:.68,ground:.026,height:.40,anchor:.51,phase:1.6},{index:4,x:.035,ground:.185,height:.90,anchor:.17,phase:.2},{index:2,x:.944,ground:.15,height:.81,anchor:.40,mirror:true,phase:2.1}],
 autumn:[{index:1,x:.26,ground:.015,height:.37,anchor:.50,phase:.7},{index:2,x:.68,ground:.026,height:.40,anchor:.50,phase:1.6},{index:4,x:.045,ground:.185,height:.89,anchor:.29,phase:.2},{index:3,x:.96,ground:.15,height:.81,anchor:.53,mirror:true,phase:2.1}],
 winter:[{index:2,x:.26,ground:.016,height:.37,anchor:.49,phase:.7},{index:4,x:.68,ground:.026,height:.40,anchor:.49,phase:1.6},{index:3,x:.035,ground:.185,height:.85,anchor:.30,phase:.2},{index:1,x:.965,ground:.15,height:.80,anchor:.54,mirror:true,phase:2.1}],
 spring:[{index:1,x:.27,ground:.016,height:.37,anchor:.49,phase:.7},{index:4,x:.69,ground:.026,height:.40,anchor:.49,phase:1.6},{index:2,x:.035,ground:.185,height:.83,anchor:.46,phase:.2},{index:3,x:.965,ground:.15,height:.79,anchor:.50,mirror:true,phase:2.1}]
};
// Each layer takes a different time to cross the panorama. Keep the gaps
// within a layer stable while the wind accelerates and slows.
const clouds=[
 {x:70,y:54,width:187,mirror:true,far:true},
 {x:375,y:24,width:282,mirror:false,far:false},
 {x:755,y:54,width:214,mirror:true,far:true},
 {x:1060,y:26,width:242,mirror:true,far:false},
 {x:1440,y:64,width:172,mirror:false,far:true},
];
const wideHorizon:Record<ForestSeason,number>={summer:.545,autumn:.566,winter:.555,spring:.55};
const horizon:Record<ForestSeason,number>={summer:.476,autumn:.474,winter:.465,spring:.448};
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
const path=(s:ForestSeason,n:string)=>assetUrl('assets/themes/seasonal/'+s+'/'+n+'.webp',import.meta.env.BASE_URL);
function load(src:string):Promise<HTMLImageElement>{return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(new Error(src));i.src=src;});}
function silhouette(img:HTMLImageElement,season:ForestSeason){
 const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
 const g=c.getContext('2d');if(!g)return c;
 g.filter='blur(3px)';g.drawImage(img,0,0);g.filter='none';g.globalCompositeOperation='source-in';g.fillStyle=season==='winter'?'#55769c':'#465b39';g.fillRect(0,0,c.width,c.height);return c;
}
// Trace the top edge of the canopy once in the illustration's own coordinates.
function skyOutline(image:HTMLImageElement){
 const sample=document.createElement('canvas');
 sample.width=image.width;sample.height=Math.ceil(image.height*.19);
 const ctx=sample.getContext('2d')!;
 ctx.drawImage(image,0,0);
 const pixels=ctx.getImageData(0,0,sample.width,sample.height).data;
 const sky=new Path2D();
 sky.moveTo(0,0);
 for(let x=0;x<sample.width;x+=2){
  let y=0;
  for(;y<sample.height;y++){
   const k=4*(y*sample.width+x);
   if(pixels[k+2]<207||pixels[k+2]-pixels[k]<24)break;
  }
  sky.lineTo(x,y);
 }
 sky.lineTo(sample.width,0);sky.closePath();
 return sky;
}
type Particle={x:number;y:number;vx:number;vy:number;size:number;angle:number;spin:number;kind:number;age:number;life:number};
export const PORTRAIT_SCENE_QUERY='(aspect-ratio < 1/1)';

export function renderSeasonalScenery(canvas:HTMLCanvasElement,season:ForestSeason,portrait:MediaQueryList){
  const g=canvas.getContext('2d');if(!g)return;
  let disposed=false,last=0,t=0,w=0,h=0,dpr=1,nextSpawn=1.5;
  let trees:HTMLImageElement[]=[],masks:HTMLCanvasElement[]=[],leaves:HTMLImageElement[]=[];
  let particles:Particle[]=[];
  const mq=window.matchMedia('(prefers-reduced-motion: reduce)');
  const treePath=(i:number)=>path(season,'tree_'+i);
  const loadLeaves=season==='summer'||season==='autumn'?Promise.all(['oak','maple','birch'].map(n=>load(path(season,'leaf_'+n)))).catch(()=>[]):Promise.resolve([]);
  function reset(){
   particles=[];nextSpawn=t+1.5;
   if(season==='winter')for(let i=0;i<32;i++)particles.push({x:Math.random(),y:Math.random(),vx:.013+Math.random()*.018,vy:.035+Math.random()*.055,size:1.3+Math.random()*2.2,angle:0,spin:0,kind:0,age:0,life:1000});
  }
  // Match the static, centered cover image behind this transparent animation layer.
  let ground=0,sceneWidth=0;
  let sky:Path2D|undefined,cloud:HTMLImageElement|undefined,requested=false;
  function loadSky(){
   if(requested||portrait.matches)return;
   requested=true;
   Promise.all([load(assetUrl(THEMES[season].scene.background!,import.meta.env.BASE_URL)),load(assetUrl('assets/themes/seasonal/cloud.png',import.meta.env.BASE_URL))]).then(([image,sprite])=>{
    if(disposed)return;
    sky=skyOutline(image);cloud=sprite;draw(0);
   }).catch(()=>{/* The clearing can render without clouds. */});
  }
  function resize(width:number,height:number,pixelRatio=1){
   w=Math.max(1,width);h=Math.max(1,height);dpr=pixelRatio;
   const pixelsWide=Math.round(w*dpr),pixelsHigh=Math.round(h*dpr);
   if(canvas.width!==pixelsWide)canvas.width=pixelsWide;
   if(canvas.height!==pixelsHigh)canvas.height=pixelsHigh;
   loadSky();
   const ratio=portrait.matches?821/1916:1672/941;
   const line=(portrait.matches?horizon:wideHorizon)[season];
   ground=h*.5+(line-.5)*Math.max(h,w/ratio);
   sceneWidth=portrait.matches?Math.max(w,h*ratio):w;
   draw(0);
  }
  function draw(dt:number){
   if(!trees.length||!g||!canvas||!w||!h)return;
   g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
   if(!portrait.matches&&sky&&cloud){
    const scale=Math.max(w/1672,h/941);
    g.save();g.translate((w-1672*scale)/2,(h-941*scale)/2);g.scale(scale,scale);g.clip(sky);
    const clock=mq.matches?0:t;
    const nearDrift=clock*7+17*Math.sin(clock*.16);
    const farDrift=clock*4.8+12*Math.sin(clock*.21);
    for(const c of clouds){
     const x=(c.x+288+(c.far?farDrift:nearDrift))%1960-288;
     g.save();g.globalAlpha=c.far?.63:.8;
     g.translate(x+(c.mirror?c.width:0),c.y);g.scale(c.mirror?-1:1,1);
     g.drawImage(cloud,0,0,c.width,c.width*cloud.height/cloud.width);
     g.restore();
    }
    g.restore();
   }
   const wind=mq.matches?0:Math.sin(t*.61)*.72+Math.sin(t*1.13)*.28;
   const treeGeometry=layouts[season].map((p,i)=>{
    const img=trees[p.index-1],near=i>=2;
    const scale=Math.min(sceneWidth,h*(near?1.15:1.28));
    const dh=scale*p.height,dw=dh*img.width/img.height;
    const x=w*(near?p.x:p.x+(i===0?-.085:.135));
    const y=ground+scale*(p.ground+(near?0:.052));
    return {p,img,mask:masks[p.index-1],dh,dw,x,y,wind:wind*.72+(mq.matches?0:Math.sin(t*.83+p.phase)*.28)};
   });
   // Draw all shadows first, on the ground, using the same wind phase as the tree.
   function warped(source:CanvasImageSource,sw:number,sh:number,dw:number,dh:number,anchor:number,amount:number){
    const count=mq.matches?1:24,step=sh/count;
    for(let i=0;i<count;i++){
     const y=i*step,hh=Math.min(step+1,sh-y),u=Math.max(0,1-(y+hh/2)/sh-.14)/.86,dx=amount*u*u;
     g!.drawImage(source,0,y,sw,hh,-dw*anchor+dx,-dh*.96+y/sh*dh,dw,hh/sh*dh+.25);
    }
   }
   for(const a of treeGeometry){
    const {p,img,mask,dh,dw,x,y}=a,mirror=p.mirror?-1:1,amount=a.wind*dh*.014*mirror;
    g.save();g.translate(x,y);
    const rx=dw*.23,ry=Math.max(4,dw*.045);
    g.save();g.scale(rx,ry);const contact=g.createRadialGradient(0,0,0,0,0,1);contact.addColorStop(0,season==='winter'?'rgba(75,105,145,.24)':'rgba(55,75,31,.27)');contact.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=contact;g.fillRect(-1,-1,2,2);g.restore();
    g.globalAlpha=season==='winter'?.13:.16;g.transform(.82,0,-.43,-.14,0,0);g.scale(mirror,1);warped(mask,img.width,img.height,dw,dh,p.anchor,amount);g.restore();
   }
   for(const a of treeGeometry){
    const {p,img,dh,dw,x,y}=a,mirror=p.mirror?-1:1;
    g.save();g.translate(x,y);g.scale(mirror,1);warped(img,img.width,img.height,dw,dh,p.anchor,a.wind*dh*.014*mirror);g.restore();
   }
   if(mq.matches)return;
   if(season!=='winter'&&t>=nextSpawn){
    const rain=season==='spring',max=rain?5:3;
    nextSpawn=t+(rain?1.7+Math.random()*3:3+Math.random()*5);
    if(particles.length<max)particles.push({x:Math.random()*.95,y:-.04,vx:.025+Math.random()*.035,vy:rain?.65+Math.random()*.35:.085+Math.random()*.07,size:rain?8+Math.random()*6:.8+Math.random()*.4,angle:Math.random()*6.28,spin:(Math.random()-.5)*1.8,kind:Math.floor(Math.random()*3),age:0,life:rain?2:14});
   }
   for(const p of particles){
    p.age+=dt;p.x+=(p.vx+wind*.014)*dt;p.y+=p.vy*dt;p.angle+=p.spin*dt;
    if(season==='winter'){
     if(p.y>1.03){p.y=-.03;p.x=Math.random();}if(p.x>1.03)p.x=-.03;if(p.x<-.03)p.x=1.03;
     g.fillStyle='rgba(255,255,255,.65)';g.beginPath();g.arc(p.x*w,p.y*h,p.size,0,Math.PI*2);g.fill();
    }else if(season==='spring'){
     g.strokeStyle='rgba(202,225,237,.45)';g.lineWidth=1.15;g.beginPath();g.moveTo(p.x*w,p.y*h);g.lineTo(p.x*w+2,p.y*h+p.size);g.stroke();
    }else if(leaves[p.kind]){
     const img=leaves[p.kind],width=clamp(Math.min(w,h)*.062,36,82)*p.size,height=width*img.height/img.width;
     g.save();g.translate(p.x*w,p.y*h);g.rotate(p.angle);g.globalAlpha=.9;g.drawImage(img,-width/2,-height/2,width,height);g.restore();
    }
   }
   if(season!=='winter')particles=particles.filter(p=>p.age<p.life&&p.x<1.10&&p.y<1.10);
  }
  function advance(now:number){
   if(disposed)return;
   if(mq.matches||!trees.length||document.hidden){last=now;return;}
   if(now-last<33)return;const dt=last?Math.min(.075,(now-last)/1000):0;last=now;t+=dt;draw(dt);
  }
  const motion=()=>{reset();draw(0);};
  mq.addEventListener('change',motion);
  Promise.all([Promise.all([1,2,3,4].map(i=>load(treePath(i)))),loadLeaves]).then(([images,leafImages])=>{
   if(disposed)return;trees=images;masks=images.map(i=>silhouette(i,season));leaves=leafImages;reset();draw(0);
  }).catch(()=>{/* The underlying theme background remains available on load failure. */});
  return {resize,advance,destroy(){disposed=true;mq.removeEventListener('change',motion);}};
}

export function SeasonalScenery({season}:{season:ForestSeason}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current;if(!canvas)return;
  const portrait=matchMedia(PORTRAIT_SCENE_QUERY);
  const scenery=renderSeasonalScenery(canvas,season,portrait);if(!scenery)return;
  const resize=()=>{
   const {width,height}=canvas.getBoundingClientRect();
   scenery.resize(width,height,Math.min(window.devicePixelRatio||1,2));
  };
  const observer=new ResizeObserver(resize);observer.observe(canvas);
  portrait.addEventListener('change',resize);
  resize();
  let frame=requestAnimationFrame(function loop(now){
   scenery.advance(now);frame=requestAnimationFrame(loop);
  });
  return()=>{
   cancelAnimationFrame(frame);scenery.destroy();observer.disconnect();
   portrait.removeEventListener('change',resize);
  };
 },[season]);
 return <div className="v-scene-layers" aria-hidden="true"><canvas ref={ref} style={{display:'block',width:'100%',height:'100%'}}/></div>;
}
