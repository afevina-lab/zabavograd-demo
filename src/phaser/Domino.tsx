import {useCardDrag} from '../design-system/useCardDrag.tsx';
import {createSceneCardDrag,type BeginSceneCardDrag} from './sceneCardDrag.ts';
import {chainLayout} from './domino.ts';
import type {CSSProperties} from 'react';
import type {Word} from '../model.ts';
import {SceneArtwork} from './SceneArtwork.tsx';
import {Game,Scene,Scale,AUTO} from 'phaser';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {drawOrPass,move,opponent,possible,type Table,type Bone,type Side} from './domino.ts';
import {FitCopy} from '../visual/primitives/FitCopy.tsx';
import {Button} from '../visual/primitives/Buttons.tsx';
import './domino.css';

const dots=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
function Half({n,words}:{n:number;words:Word[]}){
 return <span className="bone-half" data-value={n}>{words[n]?.variants?.[0]?<SceneArtwork image={words[n].variants![0]} label={words[n].label}/>:words.length?<FitCopy game>{words[n].label}</FitCopy>:
  dots[n].map(i=><i key={i} style={{gridColumn:i%3+1,gridRow:Math.floor(i/3)+1}}/>)}</span>;
}
export function Piece({bone,words}:{bone:Bone;words:Word[]}){
 return <span className="bone"><Half n={bone[0]} words={words}/><Half n={bone[1]} words={words[0]?.numericValue===0?[]:words}/></span>;
}
type Props={computer:boolean;level:number;table:Table;words:Word[];blocked:boolean;change:(t:Table)=>void;mistake:(key:string)=>void};
type ChainLayout=ReturnType<typeof chainLayout>;
type LayoutChain=(line:Bone[])=>ChainLayout;
class DominoScene extends Scene{
 nextMove=0;
 beginCardDrag?:BeginSceneCardDrag;
 private chainObserver?:ResizeObserver;
 constructor(private live:()=>Props,private attach:(node:HTMLElement)=>void,private setChainLayout:(layout:LayoutChain)=>void){super('domino')}
 observeChain(element:HTMLDivElement|null){
  this.chainObserver?.disconnect();
  if(!element)return;
  const publish=(width:number,height:number)=>{
   if(width>0&&height>0)this.setChainLayout(line=>chainLayout(line,width,height));
  };
  this.chainObserver=new ResizeObserver(([entry])=>publish(entry.contentRect.width,entry.contentRect.height));
  this.chainObserver.observe(element);
  publish(element.clientWidth,element.clientHeight);
 }
 create(){
  const node=document.createElement('div');
  node.className='domino-table';
  const surface=this.add.dom(0,0,node).setOrigin(0);
  this.beginCardDrag=createSceneCardDrag(this,node);
  const resize=()=>{
   node.style.width=this.scale.width+'px';node.style.height=this.scale.height+'px';surface.updateSize();
  };
  resize();this.scale.on('resize',resize);
  this.events.once('shutdown',()=>{
   this.beginCardDrag=undefined;
   this.scale.off('resize',resize);
   this.chainObserver?.disconnect();
  });
  this.attach(node);
 }
 update(time:number){
  const {table,change,blocked,computer,level}=this.live();
  if(!computer||blocked||!table.turn||table.winner!==undefined){this.nextMove=0;return}
  if(!this.nextMove)this.nextMove=time+750;
  if(time>=this.nextMove){this.nextMove=0;change(opponent(table,level))}
 }
 play(index:number,side:Side){
  const {table,blocked,change,mistake}=this.live();
  if(blocked||(this.live().computer&&table.turn))return;
  const next=move(table,index,side);
  if(next===table)mistake(table.line.length+'-'+index+'-'+side);
  else change(next);
 }
}
function Chain({line,layout,measure,words,play,interactive,opening,targets}:{line:Bone[];layout?:ChainLayout;measure:(element:HTMLDivElement|null)=>void;words:Word[];play:(side:Side)=>void;interactive:boolean;opening?:number;targets?:Side[]}){
 return <div ref={measure} className="domino-line" data-drop-table="" aria-label="Цепочка домино" style={layout?{'--unit':layout.unit+'px'} as CSSProperties:undefined}>
  {layout&&line.map((bone,i)=>{
   const {vertical,reverse,left,top}=layout.tiles[i];
   return <div className="bone-slot" data-vertical={vertical} key={[...bone].sort().join('-')} style={{left,top}}>
    <Piece bone={reverse?[bone[1],bone[0]]:bone} words={words}/>
   </div>;
  })}
  {line.length?layout&&(['left','right'] as Side[]).map((side,i)=>
   <button type="button" className="domino-end" key={side} style={layout.ends[i]} data-chain-end={side} data-match={targets?.includes(side)||undefined}
    aria-label={i?'В конец цепочки':'В начало цепочки'} disabled={!interactive} onClick={()=>play(side)}>+</button>):
   <div className="domino-first" data-chain-end="right" aria-label="Первая костяшка">{opening!==undefined&&<Piece bone={[opening,opening]} words={words}/>}</div>}
 </div>;
}
export function Domino(props:Props){
 const {table:t,words,blocked,change}=props;
 const [node,attach]=useState<HTMLElement>(),[selected,select]=useState<number>(),[error,setError]=useState('');
 const [layoutChain,setLayoutChain]=useState<LayoutChain>();
 const current=useRef(props),scene=useRef<DominoScene|null>(null),host=useRef<HTMLDivElement>(null);
 const measureChain=useCallback((element:HTMLDivElement|null)=>scene.current?.observeChain(element),[]);
 const layout=useMemo(()=>layoutChain?.(t.line),[layoutChain,t.line]);
 current.current=props;
 useEffect(()=>{
  const el=host.current!,board=new DominoScene(()=>current.current,attach,layout=>setLayoutChain(()=>layout));
  scene.current=board;
  const game=new Game({type:AUTO,parent:el,width:el.clientWidth,height:el.clientHeight,transparent:true,
   scale:{mode:Scale.RESIZE},dom:{createContainer:true},audio:{noAudio:true},scene:[board]});
  return ()=>{scene.current=null;game.destroy(true)};
 },[]);
 useEffect(()=>{select(undefined);setError('')},[t]);
 useEffect(()=>{if(!error)return;const id=setTimeout(()=>setError(''),2100);return ()=>clearTimeout(id)},[error]);
 const computerTurn=props.computer&&t.turn!==0;
 const moves=possible(t),locked=blocked||computerTurn;
 const player=props.computer?0:t.turn;
 const drag=useCardDrag(locked);
 const drop=(i:number,side:Side)=>{
  if(!moves.some(m=>m.index===i&&m.side===side)){
   setError(t.line.length?'Проверь, совпадают ли половинки.':'Начни с подсвеченного дубля');select(undefined);
  }
  scene.current?.play(i,side);
 };
 const name=(n:number)=>words[n]?.label??String(n);
 function choose(i:number){
  const valid=moves.filter(m=>m.index===i);
  if(!valid.length){setError(t.line.length?'Сравни оба конца':'Начни с подсвеченного дубля');props.mistake(t.line.length+'-'+i);return}
  if(!t.line.length||valid.length===1){scene.current?.play(i,valid[0].side);return}
  setError('');select(i);
 }
 return <div className="domino-host" data-play-scene="domino" ref={host}>{node&&createPortal(<>
  <Chain line={t.line} layout={layout} measure={measureChain} opening={t.opening} targets={selected===undefined?undefined:moves.filter(m=>m.index===selected).map(m=>m.side)} words={words} interactive={!locked} play={side=>{
   if(selected===undefined){setError('Сначала выбери костяшку или перетащи её к знаку «+».');return}
   drop(selected,side);
  }}/>
  <div className="domino-actions" aria-live="polite">
   {!computerTurn&&!moves.length?<Button disabled={locked} onClick={()=>change(drawOrPass(t))}>{t.stock.length?'Взять с базара':'Пропустить ход'}</Button>:error}
  </div>
  <div className="domino-hand">{t.hands[player].map((bone,i)=>
   <button data-playable={!locked&&(!t.line.length||props.level<=2)&&moves.some(m=>m.index===i)||undefined} key={bone.join('-')} disabled={locked} aria-label={bone.map(name).join(' — ')} aria-pressed={selected===i} onPointerDown={e=>drag.begin(e,'[data-chain-end],[data-drop-table]',(target,event)=>{
     const explicit=target.dataset.chainEnd as Side|undefined;
     if(explicit)return drop(i,explicit);
     const valid=moves.filter(m=>m.index===i);
     if(valid.length===1)return drop(i,valid[0].side);
     const distance=(side:Side)=>{
      const rect=target.querySelector('[data-chain-end="'+side+'"]')?.getBoundingClientRect();
      return rect?Math.hypot(rect.left+rect.width/2-event.clientX,rect.top+rect.height/2-event.clientY):Infinity;
     };
     drop(i,distance('left')<distance('right')?'left':'right');
    },scene.current?.beginCardDrag)} draggable={false}
    onClick={()=>{if(!drag.suppressClick())choose(i)}}>
    <Piece bone={bone} words={words}/>
   </button>)}</div>
 </>,node)}</div>;
}
