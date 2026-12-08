import {useEffect,useRef} from 'react';
import {assetUrl} from './themes.ts';

export type ForestSeason='summer'|'spring'|'autumn'|'winter';
export const forestSeason=(id:string):ForestSeason|null=>id==='forest'?'summer':id==='forest-spring'?'spring':id==='forest-autumn'?'autumn':id==='forest-winter'?'winter':null;
type Placement={index:number;x:number;ground:number;height:number;anchor:number;mirror?:boolean;phase:number};
const layouts:Record<ForestSeason,Placement[]>={
 summer:[{index:1,x:.27,ground:.018,height:.29,anchor:.50,phase:.7},{index:3,x:.68,ground:.026,height:.32,anchor:.51,phase:1.6},{index:4,x:.035,ground:.185,height:.90,anchor:.17,phase:.2},{index:2,x:.965,ground:.15,height:.81,anchor:.40,mirror:true,phase:2.1}],
 autumn:[{index:1,x:.26,ground:.015,height:.29,anchor:.50,phase:.7},{index:2,x:.68,ground:.026,height:.31,anchor:.50,phase:1.6},{index:4,x:.045,ground:.185,height:.89,anchor:.29,phase:.2},{index:3,x:.96,ground:.15,height:.81,anchor:.53,mirror:true,phase:2.1}],
 winter:[{index:2,x:.26,ground:.016,height:.29,anchor:.49,phase:.7},{index:4,x:.68,ground:.026,height:.31,anchor:.49,phase:1.6},{index:3,x:.035,ground:.185,height:.85,anchor:.30,phase:.2},{index:1,x:.965,ground:.15,height:.80,anchor:.54,mirror:true,phase:2.1}],
 spring:[{index:1,x:.27,ground:.016,height:.29,anchor:.49,phase:.7},{index:4,x:.69,ground:.026,height:.31,anchor:.49,phase:1.6},{index:2,x:.035,ground:.185,height:.83,anchor:.46,phase:.2},{index:3,x:.965,ground:.15,height:.79,anchor:.50,mirror:true,phase:2.1}]
};
const horizon:Record<ForestSeason,number>={summer:.476,autumn:.474,winter:.465,spring:.448};
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
const path=(s:ForestSeason,n:string)=>assetUrl('assets/themes/seasonal/'+s+'/'+n+'.webp',import.meta.env.BASE_URL);
function load(src:string):Promise<HTMLImageElement>{return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(new Error(src));i.src=src;});}
function silhouette(img:HTMLImageElement,season:ForestSeason){
 const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
 const g=c.getContext('2d');if(!g)return c;
 g.filter='blur(3px)';g.drawImage(img,0,0);g.filter='none';g.globalCompositeOperation='source-in';g.fillStyle=season==='winter'?'#55769c':'#465b39';g.fillRect(0,0,c.width,c.height);return c;
}
type Particle={x:number;y:number;vx:number;vy:number;size:number;angle:number;spin:number;kind:number;age:number;life:number};
export function SeasonalScenery({season}:{season:ForestSeason}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current;if(!canvas)return;
  const g=canvas.getContext('2d');if(!g)return;
  let disposed=false,frame=0,last=0,t=0,w=0,h=0,dpr=1,nextSpawn=1.5;
  let bg:HTMLImageElement|null=null,trees:HTMLImageElement[]=[],masks:HTMLCanvasElement[]=[],leaves:HTMLImageElement[]=[];
  let particles:Particle[]=[];
  const mq=window.matchMedia('(prefers-reduced-motion: reduce)');
  const treePath=(i:number)=>path(season,'tree_'+i);
  const loadLeaves=season==='summer'||season==='autumn'?Promise.all(['oak','maple','birch'].map(n=>load(path(season,'leaf_'+n)))).catch(()=>[]):Promise.resolve([]);
  function reset(){
   particles=[];nextSpawn=t+1.5;
   if(season==='winter')for(let i=0;i<32;i++)particles.push({x:Math.random(),y:Math.random(),vx:.013+Math.random()*.018,vy:.035+Math.random()*.055,size:1.3+Math.random()*2.2,angle:0,spin:0,kind:0,age:0,life:1000});
  }
  function resize(){
   const rect=canvas!.getBoundingClientRect();w=Math.max(1,rect.width);h=Math.max(1,rect.height);
   dpr=Math.min(window.devicePixelRatio||1,1.5);canvas!.width=Math.round(w*dpr);canvas!.height=Math.round(h*dpr);draw(0);
  }
  function draw(dt:number){
   if(!bg||!g||!canvas||!w||!h)return;
   g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
   const s=Math.max(w/bg.width,h/bg.height),bw=bg.width*s,bh=bg.height*s;
   const bx=(w-bw)/2,by=clamp(h*.48-bh*horizon[season],h-bh,0),ground=by+bh*horizon[season];
   g.drawImage(bg,bx,by,bw,bh);
   const wind=mq.matches?0:Math.sin(t*.61)*.72+Math.sin(t*1.13)*.28;
   const treeGeometry=layouts[season].map(p=>{const img=trees[p.index-1];const dh=bw*p.height,dw=dh*img.width/img.height;return {p,img,mask:masks[p.index-1],dh,dw,x:bx+bw*p.x,y:ground+bw*p.ground,wind:wind*.72+(mq.matches?0:Math.sin(t*.83+p.phase)*.28)};});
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
   // The illustration already includes rays: only modulate the existing warm light.
   const glow=(season==='winter'?.035:.055)*(mq.matches?.7:.72+.28*Math.sin(t*.32));
   g.save();g.globalCompositeOperation='screen';const lit=g.createLinearGradient(0,0,w*.84,h*.84);lit.addColorStop(0,'rgba(255,235,174,'+glow+')');lit.addColorStop(.7,'rgba(255,235,174,0)');g.fillStyle=lit;g.fillRect(0,0,w,h);g.restore();
   if(mq.matches)return;
   if(season!=='winter'&&t>=nextSpawn){
    const rain=season==='spring',max=rain?5:3;
    nextSpawn=t+(rain?1.7+Math.random()*3:3+Math.random()*5);
    if(particles.length<max)particles.push({x:Math.random()*.95,y:-.04,vx:.025+Math.random()*.035,vy:rain?.65+Math.random()*.35:.085+Math.random()*.07,size:rain?8+Math.random()*6:20+Math.random()*14,angle:Math.random()*6.28,spin:(Math.random()-.5)*1.8,kind:Math.floor(Math.random()*3),age:0,life:rain?2:14});
   }
   for(const p of particles){
    p.age+=dt;p.x+=(p.vx+wind*.014)*dt;p.y+=p.vy*dt;p.angle+=p.spin*dt;
    if(season==='winter'){
     if(p.y>1.03){p.y=-.03;p.x=Math.random();}if(p.x>1.03)p.x=-.03;if(p.x<-.03)p.x=1.03;
     g.fillStyle='rgba(255,255,255,.65)';g.beginPath();g.arc(p.x*w,p.y*h,p.size,0,Math.PI*2);g.fill();
    }else if(season==='spring'){
     g.strokeStyle='rgba(202,225,237,.45)';g.lineWidth=1.15;g.beginPath();g.moveTo(p.x*w,p.y*h);g.lineTo(p.x*w+2,p.y*h+p.size);g.stroke();
    }else if(leaves[p.kind]){
     const img=leaves[p.kind];g.save();g.translate(p.x*w,p.y*h);g.rotate(p.angle);g.globalAlpha=.76;g.drawImage(img,-p.size/2,-p.size/2,p.size,p.size*img.height/img.width);g.restore();
    }
   }
   if(season!=='winter')particles=particles.filter(p=>p.age<p.life&&p.x<1.10&&p.y<1.10);
  }
  function loop(now:number){
   if(disposed)return;frame=requestAnimationFrame(loop);
   if(mq.matches||!bg||document.hidden){last=now;return;}
   if(now-last<33)return;const dt=last?Math.min(.075,(now-last)/1000):0;last=now;t+=dt;draw(dt);
  }
  const motion=()=>{reset();draw(0);};
  const observer=new ResizeObserver(resize);observer.observe(canvas);mq.addEventListener('change',motion);
  Promise.all([load(path(season,'background')),Promise.all([1,2,3,4].map(i=>load(treePath(i)))),loadLeaves]).then(([background,images,leafImages])=>{
   if(disposed)return;bg=background;trees=images;masks=images.map(i=>silhouette(i,season));leaves=leafImages;reset();resize();
  }).catch(()=>{/* The underlying theme background remains available on load failure. */});
  frame=requestAnimationFrame(loop);
  return()=>{disposed=true;cancelAnimationFrame(frame);observer.disconnect();mq.removeEventListener('change',motion);};
 },[season]);
 return <div className="v-scene-layers" aria-hidden="true"><canvas ref={ref} style={{display:'block',width:'100%',height:'100%'}}/></div>;
}
