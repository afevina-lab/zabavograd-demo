import {useEffect,useMemo,useRef,useState} from 'react';
import {AUTO,Game,Scene,Scale, type GameObjects} from 'phaser';
import {newRound,flip,defaultFilters,type Card,type Round,type Word} from '../model.ts';
import {initialLearning,learningPool,balancedPick} from '../learning.ts';
import {MATERIAL_DIFFICULTY_LABELS} from '../settings/difficulty.ts';
import type {MaterialDifficulty} from '../material-difficulty-profile.ts';
import {useLibrary} from '../useLibrary.ts';
import {availableMaterial,distinctCaptions} from '../material-policy.ts';
import {memoryLayout} from '../board-layout.ts';
import {MOTION} from '../design-system/motion.ts';
import {THEMES,THEME_IDS,assetUrl,type ThemeId} from '../design-system/themes.ts';
import {GameScreen,GameStage} from '../design-system/GameShell.tsx';
import {playGameSound,setGameSound} from '../design-system/game-audio.ts';
import {framePair} from './framePair.ts';

type ViewCard={card:Card;node:GameObjects.Container;back:GameObjects.Image;front:GameObjects.Image;art:GameObjects.Image|GameObjects.Text;size:number;gone:boolean};
type Report={matched:number;total:number;done:boolean};
const url=(path:string)=>assetUrl(path,import.meta.env.BASE_URL);
class MemoryPilotScene extends Scene{
 private round:Round;
 private views:ViewCard[]=[];
 private busy=false;
 private calm=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 private ready=false;
 constructor(words:Word[],private theme:ThemeId,private report:(value:Report)=>void,private quiet:boolean){
  super('memory-pilot');
  this.round=newRound(words,false,null,null,'image-image');
 }
 preload(){
  const cards=THEMES[this.theme].cards;
  this.load.image('spark',url('assets/space/star.webp'));
  this.load.image('skin-back',url(cards.back||'assets/themes/neutral/back.webp'));
  this.load.image('skin-front',url(cards.front||'assets/themes/neutral/front.webp'));
  for(const [i,c] of this.round.deck.entries())this.load.image('art-'+i,url(c.image!.src));
 }
 create(){
  for(const [i,card] of this.round.deck.entries()){
   const back=this.add.image(0,0,'skin-back').setDisplaySize(100,100);
   const front=this.add.image(0,0,'skin-front').setDisplaySize(100,100).setVisible(false);
   const artKey='art-'+i;
   let art:ViewCard['art'];
   if(this.textures.exists(artKey)){
    const image=this.add.image(0,0,artKey);
    const fit=Math.min(76/image.width,76/image.height);
    image.setScale(fit);art=image;
   }else{
    art=this.add.text(0,0,card.word.label,{fontFamily:'sans-serif',fontSize:'12px',color:'#384738',align:'center',wordWrap:{width:76}}).setOrigin(.5);
   }
   art.setVisible(false);
   const node=this.add.container(0,0,[front,art,back]).setSize(100,100).setInteractive({useHandCursor:true});
   const view:ViewCard={card,node,front,back,art,size:100,gone:false};
   this.views.push(view);
   node.on('pointerdown',()=>{if(this.ready&&!this.busy&&!view.gone)this.choose(view);});
  }
  playGameSound('deal',this.theme,!this.quiet);
  this.ready=true;
  this.layout();
  this.scale.on('resize',this.onResize,this);
  this.events.once('shutdown',()=>this.scale.off('resize',this.onResize,this));
  this.reportState();
  if(!this.calm){
   this.views.forEach((v,i)=>{
    const y=v.node.y;
    v.node.setAlpha(0).setY(y+Math.min(24,v.size*.2));
    this.tweens.add({targets:v.node,y,alpha:1,duration:MOTION.layoutMs,delay:i*40,ease:'Cubic.easeOut'});
   });
   this.setBusy(true);this.time.delayedCall(MOTION.layoutMs+this.views.length*40,()=>{this.setBusy(false);this.layout();});
  }
 }
 private setBusy(busy:boolean){this.busy=busy;this.game.canvas.dataset.phaserState=busy?'busy':'ready';}
 private onResize(){if(this.ready&&!this.busy)this.layout();}
 private layout(){
  const w=this.scale.width,h=this.scale.height;
  if(w<40||h<40)return;
  const {cols,width}=memoryLayout(this.views.length,w,h);
  const rows=Math.ceil(this.views.length/cols),size=Math.max(1,width),gap=12;
  const camera=this.cameras.main;
  camera.setSize(w,h).setZoom(1).setScroll(0,0);
  this.views.forEach((v,i)=>{
   const row=Math.floor(i/cols),col=i%cols,count=Math.min(cols,this.views.length-row*cols);
   v.size=size;
   v.node.setPosition(w/2+(col-(count-1)/2)*(size+gap),h/2+(row-(rows-1)/2)*(size+gap));
   if(!v.gone)v.node.setScale(size/100).setAlpha(1);
  });
  // Read-only rendered geometry for browser checks; no game-state injection.
  const canvas=this.game.canvas;
  canvas.dataset.phaserState=this.busy?'busy':'ready';
  canvas.dataset.cardCenters=JSON.stringify(this.views.map(v=>({x:v.node.x/w,y:v.node.y/h})));
  canvas.dataset.openCount=String(this.round.open.length);
  canvas.dataset.matchedCount=String(this.round.matched.length);
 }
 private reportState(){this.report({matched:this.round.matched.length,total:this.round.deck.length/2,done:this.round.phase==='won'});}
 private face(v:ViewCard,open:boolean,done:()=>void){
  const show=()=>{v.back.setVisible(!open);v.front.setVisible(open);v.art.setVisible(open);};
  if(this.calm){show();done();return;}
  const scale=v.size/100;
  this.tweens.add({targets:v.node,scaleX:scale*.025,duration:MOTION.flipMs/2,ease:'Sine.easeIn',onComplete:()=>{
   show();
   this.tweens.add({targets:v.node,scaleX:scale,duration:MOTION.flipMs/2,ease:'Sine.easeOut',onComplete:done});
  }});
 }
 private choose(v:ViewCard){
  const previous=this.round,next=flip(previous,v.card.key);
  if(next===previous)return;
  this.round=next;this.setBusy(true);
  const matched=next.matched.length>previous.matched.length;
  playGameSound(matched?'match':next.open.length===2?'wrong':'flip',this.theme,!this.quiet);
  this.face(v,true,()=>{
   if(matched){
    const pair=this.views.filter(x=>x.card.word.id===v.card.word.id);
    this.animatePair(pair);return;
   }
   if(next.open.length===2){
    const pair=this.views.filter(x=>next.open.includes(x.card.key));
    if(!this.calm)for(const card of pair)this.tweens.add({targets:card.node,angle:3,duration:90,yoyo:true,repeat:1,ease:'Sine.easeInOut',onComplete:()=>{card.node.setAngle(0);}});
    this.time.delayedCall(this.calm?500:MOTION.flipBackMs,()=>{
     let pending=pair.length;
     pair.forEach(card=>this.face(card,false,()=>{if(--pending===0){this.round={...this.round,open:[]};this.setBusy(false);this.layout();}}));
    });return;
   }
   this.setBusy(false);this.layout();
  });
 }
 private animatePair(pair:ViewCard[]){
  const camera=this.cameras.main,w=this.scale.width,h=this.scale.height;
  const phone=Math.min(window.innerWidth,window.innerHeight)<=600;
  const finish=()=>{
   pair.forEach(v=>{v.gone=true;v.node.disableInteractive().setVisible(false);});
   if(this.round.phase==='won')playGameSound('win',this.theme,!this.quiet);
   this.setBusy(false);this.layout();this.reportState();
  };
  if(this.calm){finish();return;}
  const target=framePair({width:w,height:h},pair.map(v=>({x:v.node.x,y:v.node.y,size:v.size})));
  pair.forEach(v=>v.node.setDepth(10));
  const duration=MOTION.matchMs;
  this.tweens.add({targets:camera,...target,duration:duration*.28,ease:'Cubic.easeInOut'});
  const cx=pair.reduce((n,v)=>n+v.node.x,0)/2,cy=pair.reduce((n,v)=>n+v.node.y,0)/2;
  this.time.delayedCall(duration*.33,()=>{
   for(const v of pair){
    const s=v.size/100;
    this.tweens.add({targets:v.node,scaleX:s*1.04,scaleY:s*1.04,duration:duration*.10,yoyo:true,ease:'Sine.easeInOut'});
   }
  });
  this.time.delayedCall(duration*.56,()=>{
   if(!phone&&this.textures.exists('spark')){
    const width=this.textures.get('spark').getSourceImage().width;
    for(const v of pair){
     const emitter=this.add.particles(v.node.x,v.node.y,'spark',{frequency:-1,lifespan:480,speed:{min:30,max:90},scale:{start:10/width,end:0},alpha:{start:.9,end:0}}).setDepth(11);
     emitter.explode(8);this.time.delayedCall(500,()=>emitter.destroy());
    }
   }
   for(const v of pair){
    const destination=phone?{x:cx,y:cy}:{};
    this.tweens.add({targets:v.node,...destination,scaleX:0.01,scaleY:0.01,alpha:0,duration:duration*.22,ease:'Back.easeIn'});
   }
  });
  this.time.delayedCall(duration*.80,()=>{
   pair.forEach(v=>v.node.setVisible(false));
   this.tweens.add({targets:camera,zoom:1,scrollX:0,scrollY:0,duration:duration*.20,ease:'Cubic.easeInOut',onComplete:finish});
  });
 }
}

function Canvas({words,theme,quiet,report}:{words:Word[];theme:ThemeId;quiet:boolean;report:(r:Report)=>void}){
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const host=ref.current;if(!host)return;
  let game:Game|undefined;
  const observer=new ResizeObserver(()=>{
   if(!game&&host.clientWidth>40&&host.clientHeight>40){
    game=new Game({type:AUTO,parent:host,transparent:true,width:host.clientWidth,height:host.clientHeight,scale:{mode:Scale.RESIZE},scene:[new MemoryPilotScene(words,theme,report,quiet)]});
   }
  });observer.observe(host);
  return()=>{observer.disconnect();game?.destroy(true);host.replaceChildren();};
 },[words,theme,quiet,report]);
 return <div ref={ref} data-phaser-pilot="true" aria-label="Экспериментальное игровое поле Phaser" style={{position:'absolute',inset:0,zIndex:3,overflow:'hidden',touchAction:'none'}}/>;
}

export default function PhaserMemoryPilot(){
 const {words,error}=useLibrary();
 const [theme,setTheme]=useState<ThemeId>('summer'),[count,setCount]=useState(3),[seed,setSeed]=useState(0),[quiet,setQuiet]=useState(false);
 const [report,setReport]=useState<Report>({matched:0,total:3,done:false});
 const [materialLevel,setMaterialLevel]=useState<MaterialDifficulty>(6);
 useEffect(()=>{setGameSound(!quiet);return()=>setGameSound(true);},[quiet]);
 const selected=useMemo(()=>{
  void seed;
  const learning={...initialLearning,materialDifficulty:materialLevel};
  const pool=distinctCaptions(availableMaterial(learningPool(words,defaultFilters,learning),true));
  return balancedPick(pool,Math.min(count,pool.length),learning);
 },[words,count,seed,materialLevel]);
 return <GameScreen theme={theme} style={{display:'flex',flexDirection:'column',height:'100dvh',overflow:'hidden'}}>
  <header style={{display:'flex',alignItems:'center',gap:12,flexWrap:'wrap',padding:12,zIndex:5}}>
   <a href={import.meta.env.BASE_URL}>← К играм</a><strong>Мемори · Phaser / прототип</strong>
   <label>Тема <select value={theme} onChange={e=>{setReport({matched:0,total:count,done:false});setTheme(e.target.value as ThemeId);}}>{THEME_IDS.map(id=><option key={id} value={id}>{THEMES[id].label}</option>)}</select></label>
   <label>Пары <select value={count} onChange={e=>{const n=Number(e.target.value);setCount(n);setReport({matched:0,total:n,done:false});}}>{[3,4,6,8,10].map(n=><option key={n}>{n}</option>)}</select></label>
   <label><input type="checkbox" checked={quiet} onChange={e=>{setQuiet(e.target.checked);setReport({matched:0,total:count,done:false});}}/> Без звука</label>
   <button onClick={()=>{setSeed(n=>n+1);setReport({matched:0,total:count,done:false});}}>Новая игра</button>
   <label>Сложность материала <select value={materialLevel} onChange={e=>{setMaterialLevel(Number(e.target.value) as MaterialDifficulty);setReport({matched:0,total:count,done:false});}}>{MATERIAL_DIFFICULTY_LABELS.map((label,i)=><option key={label} value={i+1}>{label}</option>)}</select></label>
   <span data-phaser-progress="true" aria-live="polite">{report.done?'Все пары найдены!':`Пары: ${report.matched}/${report.total}`}</span>
  </header>
  <GameStage theme={theme} style={{position:'relative',flex:'1 1 0',minHeight:0,overflow:'hidden'}}>{error?<p role="alert">{error}</p>:selected.length===count?<Canvas words={selected} theme={theme} quiet={quiet} report={setReport}/>:<p>{words.length?'Недостаточно подходящих слов. Уменьшите число пар или измените сложность материала.':'Загрузка учебного материала…'}</p>}</GameStage>
 </GameScreen>;
}

