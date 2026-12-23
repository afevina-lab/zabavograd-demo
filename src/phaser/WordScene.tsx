import {ExerciseFace} from '../ExerciseFace.tsx';
import {SceneArtwork} from './SceneArtwork.tsx';
import {autoBounds} from '../CardArtwork.tsx';
import {Game,Scene,Scale,AUTO} from 'phaser';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {CardButton} from '../visual/primitives/Card.tsx';
import {FitCopy} from '../visual/primitives/FitCopy.tsx';
import {fittedGrid} from '../visual/games/geometry.ts';
import {eyeLayout,sceneTextFace,type Kind,type Step} from './wordRounds.ts';
import {displayDescriptor,resolveExerciseFace,type DisplayDescriptor} from '../settings/format-registry.ts';

type Props={pictures:boolean;kind:Exclude<Kind,'domino'>;step:Step;disabled:boolean;choose:(correct:boolean,key:string)=>void};
type Tile={node:HTMLElement;r:number;c:number;id:string;label:string;material?:DisplayDescriptor;step:Step};
class WordScene extends Scene{
 private drawn?:Step;
 private lastWidth=0;
 private lastHeight=0;
 private nodes:HTMLElement[]=[];
 ready=false;
 resolving=false;
 revision=0;
 constructor(private current:()=>Props,private renderTiles:(tiles:Tile[])=>void){super('word-board')}
 create(){
  this.ready=true;
  this.scale.on('resize',this.draw,this);
  this.events.once('destroy',()=>{this.ready=false;this.revision++});
  this.events.once('shutdown',()=>{this.ready=false;this.revision++;this.scale.off('resize',this.draw,this)});
  this.draw();
 }
 select(tile:Tile){
  const live=this.current();
  if(this.resolving||live.disabled||live.step!==tile.step)return;
  const correct=tile.id===live.step.answer,key=tile.r+'-'+tile.c;
  if(!correct||matchMedia('(prefers-reduced-motion: reduce)').matches){live.choose(correct,key);return}
  this.resolving=true;
  const version=this.revision;
  const hits=this.children.list.filter(obj=>obj.name===tile.id);
  for(const hit of hits){
   if('node' in hit&&hit.node instanceof HTMLElement)hit.node.classList.add('scene-hit');
  }
  this.tweens.add({targets:hits,scale:1.13,duration:150,ease:'Sine.easeOut',yoyo:true});
  this.time.delayedCall(335,()=>{
   if(version!==this.revision)return;
   this.resolving=false;
   const now=this.current();
   if(now.step===tile.step&&!now.disabled)now.choose(true,key);
  });
 }
 async draw(){
  if(!this.ready)return;
  const {kind,step,pictures}=this.current();
  const {width:w,height:h}=this.scale;
  if(this.drawn===step&&Math.abs(w-this.lastWidth)<1&&Math.abs(h-this.lastHeight)<1)return;
  this.drawn=step;this.lastWidth=w;this.lastHeight=h;
  this.revision++;this.resolving=false;this.tweens.killAll();for(const node of this.nodes)node.remove();
  this.nodes=[];
  for(const obj of [...this.children.list])obj.destroy();
  const eye=kind==='eye',portrait=w<h;
  const bw=eye&&!portrait?w/2:w,bh=eye&&portrait?h/2:h;
  const grid=fittedGrid(step.rows[0].length,bw-20,bh-20,320);
  const revision=this.revision;
  const aspects=new Map<string,number>();
  if(eye&&pictures){
   await Promise.all(step.rows.flat().map(async word=>{
    const v=word.variants?.[0];if(!v)return;
    const b=v.bounds??await autoBounds(import.meta.env.BASE_URL+v.src.replace(/^\//,''));
    if(b&&b.height>0&&b.width>0)aspects.set(word.id,b.width/b.height);
   }));
   if(!this.ready||this.revision!==revision||!this.sys?.isActive())return;
  }
  const tiles:Tile[]=[];
  const measure=document.createElement('canvas').getContext('2d')!;
  measure.font='700 100px '+getComputedStyle(document.body).fontFamily;
  step.rows.forEach((row,r)=>{
   const cx=eye&&!portrait?bw*(r+.5):w/2,cy=eye&&portrait?bh*(r+.5):h/2;
   const side=Math.max(1,Math.min(bw,bh)*.975);
   const faces=row.map(sceneTextFace);
   const points=eye?eyeLayout(side-Math.min(30,side*.115),row.map((word,c)=>
    pictures?Math.min(2.7,Math.max(.4,aspects.get(word.id)??1)):
     Math.max(1.35,measure.measureText(faces[c].text).width/108)
   ),Math.random,pictures):[];
   if(eye){
    const node=document.createElement('div');this.nodes.push(node);
    node.className='eye-sheet';node.style.width=side+'px';node.style.height=side+'px';node.dataset.sheet=String(r);
    this.add.dom(cx,cy,node).setDepth(-1);
    node.setAttribute("aria-hidden","true");
   }
   row.forEach((word,c)=>{
    const i=c,line=Math.floor(i/grid.columns);
    const length=Math.min(grid.columns,row.length-line*grid.columns);
    const width=eye?points[c].width:grid.size,height=eye?points[c].height:width;
    const x=eye?cx+points[c].x:cx+(i%grid.columns-(length-1)/2)*(width+grid.gap);
    const y=eye?cy+points[c].y:cy+(line-(grid.rows-1)/2)*(height+grid.gap);
    const node=document.createElement('div');this.nodes.push(node);
    node.className='word-tile';
    node.style.width=width+'px';node.style.height=height+'px';
    const obj=this.add.dom(x,y,node).setName(word.id);
    if(!this.current().disabled&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
     obj.setScale(.86).setAlpha(.1);
     this.tweens.add({targets:obj,scale:1,alpha:1,duration:290,delay:24*c,ease:'Back.easeOut'});
    }

    if(eye)obj.setAngle(points[c].angle);
    const face=faces[c];
    tiles.push({node,r,c,id:word.id,label:face.text,material:pictures?undefined:displayDescriptor(face),step});
   });
  });
  this.renderTiles(tiles);
 }
}
export function WordBoard(props:Props){
 const host=useRef<HTMLDivElement>(null),current=useRef(props),scene=useRef<WordScene|null>(null);
 const [tiles,setTiles]=useState<Tile[]>([]),[wrong,setWrong]=useState<Tile>();
 current.current=props;
 useEffect(()=>{
  const el=host.current!;
  const board=new WordScene(()=>current.current,setTiles);
  scene.current=board;
  const game=new Game({type:AUTO,parent:el,transparent:true,width:el.clientWidth,height:el.clientHeight,
   scale:{mode:Scale.RESIZE},dom:{createContainer:true},audio:{noAudio:true},scene:[board]});
  return ()=>{board.ready=false;board.revision++;scene.current=null;game.destroy(true)};
 },[]);
 useEffect(()=>{scene.current?.draw()},[props.step]);
 useEffect(()=>{if(wrong){const t=setTimeout(()=>setWrong(undefined),500);return ()=>clearTimeout(t)}},[wrong]);
 return <div ref={host} className="word-board">
  {tiles.map(tile=>{

   const image=tile.step.rows[tile.r][tile.c].variants?.[0];
   const word=tile.step.rows[tile.r][tile.c];
   const face=resolveExerciseFace(word)?.descriptor.variant==='shape'?<ExerciseFace word={word}/>:props.pictures&&image?<SceneArtwork image={image} label={tile.label}/>:<FitCopy game nowrap={props.kind==='eye'} material={tile.material}>{tile.label}</FitCopy>;
   const choose=()=>{
    if(tile.id!==tile.step.answer)setWrong(tile);
    scene.current?.select(tile);
   };
   if(props.kind==='eye')return createPortal(<button type="button" className="eye-item" data-feedback={wrong===tile?'wrong':'idle'} aria-label={tile.label} disabled={props.disabled} onClick={choose}>{face}</button>,tile.node,tile.r+'-'+tile.c);
   return createPortal(<CardButton aria-label={tile.label} disabled={props.disabled} feedback={wrong===tile?'wrong':'idle'} onClick={choose}>{face}</CardButton>,tile.node,tile.r+'-'+tile.c);
  })}
 </div>;
}
