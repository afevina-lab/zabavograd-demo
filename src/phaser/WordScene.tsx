import {CardArtwork} from '../CardArtwork.tsx';
import {Game,Scene,Scale,AUTO} from 'phaser';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {CardButton} from '../visual/primitives/Card.tsx';
import {FitCopy} from '../visual/primitives/FitCopy.tsx';
import {fittedGrid} from '../visual/games/geometry.ts';
import {scatter,type Kind,type Step} from './wordRounds.ts';

type Props={pictures:boolean;kind:Exclude<Kind,'domino'>;step:Step;disabled:boolean;choose:(correct:boolean,key:string)=>void};
type Tile={node:HTMLElement;r:number;c:number;id:string;label:string;step:Step};
class WordScene extends Scene{
 ready=false;
 constructor(private current:()=>Props,private renderTiles:(tiles:Tile[])=>void){super('word-board')}
 create(){
  this.ready=true;
  this.scale.on('resize',this.draw,this);
  this.events.once('shutdown',()=>this.scale.off('resize',this.draw,this));
  this.draw();
 }
 select(tile:Tile){
  const live=this.current();
  if(live.disabled||live.step!==tile.step)return;
  live.choose(tile.id===live.step.answer,tile.r+'-'+tile.c);
 }
 draw(){
  if(!this.ready)return;
  this.children.removeAll(true);
  const {kind,step}=this.current();
  const {width:w,height:h}=this.scale;
  const eye=kind==='eye',portrait=w<h;
  const bw=eye&&!portrait?w/2:w,bh=eye&&portrait?h/2:h;
  const grid=fittedGrid(step.rows[0].length,bw-20,bh-20,320);
  const tiles:Tile[]=[];
  step.rows.forEach((row,r)=>{
   const cx=eye&&!portrait?bw*(r+.5):w/2,cy=eye&&portrait?bh*(r+.5):h/2;
   const points=eye?scatter(bw-24,bh-24,grid.size):[];
   if(eye&&r===0){
    const field=this.add.graphics().fillStyle(0xffffff,.16);
    field.fillRoundedRect(2,2,w-4,h-4,24);
    field.lineStyle(2,0xffffff,.65);
    if(portrait)field.lineBetween(16,h/2,w-16,h/2);
    else field.lineBetween(w/2,16,w/2,h-16);
   }
   row.forEach((word,c)=>{
    const i=c,line=Math.floor(i/grid.columns);
    const length=Math.min(grid.columns,row.length-line*grid.columns);
    const width=eye?points[c].size:grid.size,height=width;
    const x=eye?cx+points[c].x:cx+(i%grid.columns-(length-1)/2)*(width+grid.gap);
    const y=eye?cy+points[c].y:cy+(line-(grid.rows-1)/2)*(height+grid.gap);
    const node=document.createElement('div');
    node.className='word-tile';
    node.style.width=width+'px';node.style.height=height+'px';
    const obj=this.add.dom(x,y,node);
    if(eye)obj.setAngle(points[c].angle);
    tiles.push({node,r,c,id:word.id,label:word.label,step});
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
  return ()=>{scene.current=null;game.destroy(true)};
 },[]);
 useEffect(()=>{scene.current?.draw()},[props.step]);
 useEffect(()=>{if(wrong){const t=setTimeout(()=>setWrong(undefined),500);return ()=>clearTimeout(t)}},[wrong]);
 return <div ref={host} className="word-board">
  {tiles.map(tile=>{
   const image=tile.step.rows[tile.r][tile.c].variants?.[0];
   const face=props.pictures&&image?<CardArtwork image={image} label={tile.label}/>:<FitCopy game>{tile.label}</FitCopy>;
   return createPortal(<CardButton aria-label={tile.label} disabled={props.disabled} feedback={wrong===tile?'wrong':'idle'} onClick={()=>{
    if(tile.id!==tile.step.answer)setWrong(tile);
    scene.current?.select(tile);
   }}>{face}</CardButton>,tile.node,tile.r+'-'+tile.c);
  })}
 </div>;
}
