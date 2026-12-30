import type {GameObjects,Scene} from 'phaser';
import {ambientStar} from '../design-system/ambientGeometry.ts';
import {MOTION,SCENE_MOTION_DEFAULTS} from '../design-system/motion.ts';
import type {SceneSprite} from '../design-system/themes.ts';

export type SpaceScenery={sprites:readonly SceneSprite[];stars:number;comets:number};

// Resolve the same lengths the theme supplies to the CSS preview.
function length(value:string|undefined,axis:number,width:number,height:number):number{
 if(!value)return 0;
 if(value.startsWith('min(')){
  return Math.min(...value.slice(4,-1).split(',').map(part=>length(part.trim(),axis,width,height)));
 }
 const number=parseFloat(value);
 if(value.endsWith('cqw'))return number*width/100;
 if(value.endsWith('cqh'))return number*height/100;
 return value.endsWith('%')?number*axis/100:number;
}
const cycle=(time:number,duration:number)=>duration?Math.max(0,time)%duration/duration:0;
const wave=(progress:number)=>(1-Math.cos(2*Math.PI*progress))/2;
const ease=(progress:number)=>(1-Math.cos(Math.PI*progress))/2;
const clamp=(progress:number)=>Math.max(0,Math.min(1,progress));

export function mountSpaceScenery(scene:Scene,config:SpaceScenery,load:(src:string)=>Promise<HTMLImageElement|null>,celebrating:()=>boolean=()=>false){
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const sprites:{spec:SceneSprite;image:GameObjects.Image}[]=[];
 const stars=Array.from({length:config.stars},(_,index)=>{
  const placement=ambientStar(index);
  const object=scene.add.star(0,0,5,placement.size*.2,placement.size/2,0xfff0bd).setDepth(-.2);
  return {...placement,object};
 });
 const cometTexture=config.comets?scene.textures.createCanvas('space-comet',150,4):undefined;
 if(cometTexture){
  const ctx=cometTexture.getContext(),gradient=ctx.createLinearGradient(0,0,150,0);
  gradient.addColorStop(0,'transparent');gradient.addColorStop(.55,'#bddcff88');gradient.addColorStop(1,'#fff5df');
  ctx.fillStyle=gradient;ctx.fillRect(0,1,150,2);ctx.fillStyle='#fff7e5';ctx.fillRect(148,0,2,4);
 }
 const comets=cometTexture?Array.from({length:config.comets},(_,index)=>
  scene.add.image(0,0,cometTexture).setOrigin(1,.5).setDepth(-.1).setAngle(index%2?155:24)):[];

 let disposed=false,time=0;
 const draw=()=>{
  const {width,height}=scene.scale,animate=!motion.matches,clock=animate?time:0;
  for(const {spec,image} of sprites){
   const w=length(spec.width,width,width,height),h=w*image.height/image.width;
   const x=spec.right===undefined?length(spec.left,width,width,height):width-length(spec.right,width,width,height)-w;
   const y=spec.bottom===undefined?length(spec.top,height,width,height):height-length(spec.bottom,height,width,height)-h;
   const elapsed=clock-(spec.delayMs??0);
   const duration=spec.durationMs??SCENE_MOTION_DEFAULTS[spec.motion];
   const phase=cycle(elapsed,duration),pulse=animate?wave(phase):0;
   let dx=0,dy=0,scale=1,opacity=spec.opacity??1;
   if(animate&&elapsed>=0){
    if(spec.motion==='float')dy=12*pulse;
    if(spec.motion==='breathe')scale=1+.04*pulse;
    if(spec.motion==='twinkle'){
     scale=.85+.27*pulse;
     opacity*=.7+.7*pulse;
    }
    if(spec.motion==='cloud'){
     const progress=ease(Math.floor(elapsed/duration)%2?1-phase:phase);
     dx=w*(-.05+.14*progress);dy=h*(-.04+.11*progress);scale=1+.15*progress;
    }
   }
   image.setPosition(x+w/2+dx,y+h/2+dy).setDisplaySize(w*scale,h*scale).setAlpha(opacity)
    .setAngle(spec.spinMs?360*cycle(clock,spec.spinMs):0);
  }
  for(const {x,y,size,object,swayOffset,twinkleDelay} of stars){
   const sway=animate?wave(cycle(clock+swayOffset,MOTION.ambientSwayMs)):0;
   const twinkle=cycle(clock-twinkleDelay,MOTION.ambientTwinkleMs);
   const glow=animate?Math.max(0,1-Math.abs(twinkle-.82)/.12):0;
   const celebration=animate&&celebrating()?wave(cycle(clock+twinkleDelay,MOTION.ambientCelebrateMs)):0;
   object.setPosition(x*width/100+size/2,y*height/100+size/2).setAngle(animate?-10+20*sway:0).setAlpha(animate ? .3+.2*glow+.45*celebration : .5).setScale(1+.25*celebration);
  }
  comets.forEach((comet,index)=>{
   const second=index%2===1,delay=second?MOTION.cometDelayMs:0;
   const phase=cycle(clock-delay,second?MOTION.cometTwoMs:MOTION.cometOneMs);
   const progress=clamp((phase-.5)/.32);
   const x=second?1.1-1.35*progress:-.25+1.35*progress;
   const y=second ? .15+.65*progress : .1+.55*progress;
   const alpha=(second ? .55 : .65)*Math.min(clamp((phase-.5)/.03),clamp((.82-phase)/.06));
   comet.setVisible(animate&&alpha>0).setAlpha(alpha).setPosition(x*width+150,y*height);
  });
 };
 const update=(_time:number,delta:number)=>{
  if(document.hidden||motion.matches)return;
  time+=delta;
  draw();
 };
 for(const [index,spec] of config.sprites.entries())void load(spec.src).then(source=>{
  if(disposed||!source)return;
  const texture=scene.textures.exists(spec.src)?scene.textures.get(spec.src):scene.textures.addImage(spec.src,source);
  if(!texture)return;
  const image=scene.add.image(0,0,texture).setDepth(-.8+.1*(spec.layer??1)+index*.001);
  sprites.push({spec,image});
  draw();
 });
 scene.scale.on('resize',draw);
 scene.events.on('update',update);
 motion.addEventListener('change',draw);
 scene.events.once('shutdown',()=>{
  disposed=true;scene.scale.off('resize',draw);scene.events.off('update',update);motion.removeEventListener('change',draw);
 });
 draw();
}
