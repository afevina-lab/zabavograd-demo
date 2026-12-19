import type {Word} from '../model.ts';
import {CardArtwork} from '../CardArtwork.tsx';
import {Game,Scene,Scale,AUTO} from 'phaser';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {drawOrPass,move,opponent,possible,type Table,type Bone,type Side} from './domino.ts';
import {FitCopy} from '../visual/primitives/FitCopy.tsx';
import {Button} from '../visual/primitives/Buttons.tsx';
import './domino.css';

const dots=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
function Half({n,words}:{n:number;words:Word[]}){
 return <span className="bone-half">{words[n]?.variants?.[0]?<CardArtwork image={words[n].variants![0]} label={words[n].label}/>:words.length?<FitCopy game>{words[n].label}</FitCopy>:
  dots[n].map(i=><i key={i} style={{gridColumn:i%3+1,gridRow:Math.floor(i/3)+1}}/>)}</span>;
}
export function Piece({bone,words}:{bone:Bone;words:Word[]}){
 return <span className="bone"><Half n={bone[0]} words={words}/><Half n={bone[1]} words={words}/></span>;
}
type Props={table:Table;words:Word[];blocked:boolean;change:(t:Table)=>void;mistake:(key:string)=>void};
class DominoScene extends Scene{
 nextMove=0;
 constructor(private live:()=>Props,private attach:(node:HTMLElement)=>void){super('domino')}
 create(){
  const node=document.createElement('div');
  node.className='domino-table';
  const surface=this.add.dom(0,0,node).setOrigin(0);
  const resize=()=>{
   node.style.width=this.scale.width+'px';node.style.height=this.scale.height+'px';surface.updateSize();
  };
  resize();this.scale.on('resize',resize);
  this.events.once('shutdown',()=>this.scale.off('resize',resize));
  this.attach(node);
 }
 update(time:number){
  const {table,change,blocked}=this.live();
  if(blocked||!table.turn||table.winner!==undefined){this.nextMove=0;return}
  if(!this.nextMove)this.nextMove=time+750;
  if(time>=this.nextMove){this.nextMove=0;change(opponent(table))}
 }
 play(index:number,side:Side){
  const {table,blocked,change,mistake}=this.live();
  if(blocked||table.turn)return;
  const next=move(table,index,side);
  if(next===table)mistake(table.line.length+'-'+index+'-'+side);
  else change(next);
 }
}
export function Domino(props:Props){
 const {table:t,words,blocked,change}=props;
 const [node,attach]=useState<HTMLElement>(),[selected,select]=useState<number>(),[error,setError]=useState('');
 const current=useRef(props),scene=useRef<DominoScene|null>(null),host=useRef<HTMLDivElement>(null);
 current.current=props;
 useEffect(()=>{
  const el=host.current!,board=new DominoScene(()=>current.current,attach);
  scene.current=board;
  const game=new Game({type:AUTO,parent:el,width:el.clientWidth,height:el.clientHeight,transparent:true,
   scale:{mode:Scale.RESIZE},dom:{createContainer:true},audio:{noAudio:true},scene:[board]});
  return ()=>{scene.current=null;game.destroy(true)};
 },[]);
 useEffect(()=>{select(undefined);setError('')},[t]);
 const moves=possible(t),locked=blocked||!!t.turn;
 const name=(n:number)=>words[n]?.label??String(n);
 function choose(i:number){
  const valid=moves.filter(m=>m.index===i);
  if(!valid.length){setError('Эта костяшка не подходит. Сравни оба конца.');props.mistake(t.line.length+'-'+i);return}
  if(!t.line.length||valid.length===1){scene.current?.play(i,valid[0].side);return}
  setError('');select(i);
 }
 return <div className="domino-host" ref={host}>{node&&createPortal(<>
  <div className="domino-info">Соперник · {t.hands[1].length}　 Базар · {t.stock.length}</div>
  <div className="domino-line" aria-label="Цепочка домино">{t.line.map((bone,i)=>
   <span key={i} aria-label={bone.map(name).join(' — ')}><Piece bone={bone} words={words}/></span>)}
   {!t.line.length&&<strong>Выложи первую костяшку</strong>}
  </div>
  <div className="domino-actions" aria-live="polite">
   {t.turn?'Ход соперника…':!moves.length?<Button disabled={locked} onClick={()=>change(drawOrPass(t))}>{t.stock.length?'Взять с базара':'Пропустить ход'}</Button>:
    selected!==undefined?<>{(['left','right'] as Side[]).map(side=><Button key={side} disabled={locked} onClick={()=>scene.current?.play(selected,side)}>
     {side==='left'?'В начало · '+name(t.line[0][0]):'В конец · '+name(t.line[t.line.length-1][1])}
    </Button>)}</>:error||(t.line.length?'Открытые концы · '+name(t.line[0][0])+' и '+name(t.line[t.line.length-1][1]):'Твой ход')}
  </div>
  <div className="domino-hand">{t.hands[0].map((bone,i)=>
   <button key={bone.join('-')} disabled={locked} aria-label={bone.map(name).join(' — ')} aria-pressed={selected===i} onClick={()=>choose(i)}>
    <Piece bone={bone} words={words}/>
   </button>)}</div>
 </>,node)}</div>;
}
