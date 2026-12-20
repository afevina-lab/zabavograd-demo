export type Bone=[number,number];
export type Side='left'|'right';
export type Table={opening?:number;line:Bone[];hands:Bone[][];stock:Bone[];turn:number;winner?:number;passes:number};
export function deal(random=Math.random,players=2):Table{
 const deck:Bone[]=[];
 for(let a=0;a<=6;a++)for(let b=a;b<=6;b++)deck.push([a,b]);
 for(let i=deck.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1));
  [deck[i],deck[j]]=[deck[j],deck[i]];
 }
 if(![2,3,4].includes(players))throw RangeError('Допустимо от двух до четырёх игроков');
 // Choose a nonblank double before dealing. Every seat has the same chance to open.
 const opening=1+Math.floor(random()*6),turn=Math.floor(random()*players);
 const perHand=players===2?7:5;
 const at=deck.findIndex(([a,b])=>a===opening&&b===opening);
 const slot=turn*perHand+Math.floor(random()*perHand);
 [deck[slot],deck[at]]=[deck[at],deck[slot]];
 return {opening,line:[],hands:Array.from({length:players},()=>deck.splice(0,perHand)),stock:deck,turn,passes:0};
}
export function fits(line:Bone[],bone:Bone,side:Side){
 return !line.length?bone[0]===bone[1]:bone.includes(side==='left'?line[0][0]:line[line.length-1][1]);
}
export function move(table:Table,index:number,side:Side):Table{
 const {line,hands,turn}=table,bone=hands[turn][index];
 if(table.winner!==undefined||!bone||(!line.length&&table.opening!==undefined&&bone[0]!==table.opening)||!fits(line,bone,side))return table;
 const flip=line.length&&(side==='left'?bone[1]!==line[0][0]:bone[0]!==line[line.length-1][1]);
 const placed:Bone=flip?[bone[1],bone[0]]:bone;
 const next=[...hands];
 next[turn]=hands[turn].filter((_,i)=>i!==index);
 return {...table,line:side==='left'?[placed,...line]:[...line,placed],hands:next,passes:0,
  turn:(turn+1)%hands.length,winner:next[turn].length?undefined:turn};
}
export function possible(table:Table){
 return table.hands[table.turn].flatMap((bone,index)=>
  (table.line.length?['left','right'] as Side[]:table.opening===undefined||bone[0]===table.opening?['right'] as Side[]:[]).filter(side=>fits(table.line,bone,side)).map(side=>({index,side})));
}
export function drawOrPass(t:Table):Table{
 if(t.winner!==undefined||possible(t).length)return t;
 if(t.stock.length){
  const hands=[...t.hands];
  hands[t.turn]=[...hands[t.turn],t.stock[0]];
  return {...t,hands,stock:t.stock.slice(1)};
 }
 const points=t.hands.map(hand=>hand.reduce((sum,[x,y])=>sum+x+y,0));
 const low=Math.min(...points);
 const winner=points.filter(v=>v===low).length===1?points.indexOf(low):-1;
 return {...t,turn:(t.turn+1)%t.hands.length,passes:t.passes+1,winner:t.passes+1===t.hands.length?winner:undefined};
}
export function opponent(t:Table,level=3){
 const moves=possible(t);
 const hand=t.hands[t.turn];
 const weight=(i:number)=>{
  const [a,b]=hand[i];
  const links=hand.filter(p=>p.includes(a)||p.includes(b)).length;
  return level<=2?a+b+(a===b?3:0):a+b+(a===b?level:0)+(level>=4?links*(level-3):0);
 };
 // A beginner keeps doubles and high pips, leaving the player more time.
 const ranked=moves.sort((a,b)=>weight(b.index)-weight(a.index));
 const best=level<=2?ranked.at(-1):level===3?ranked[Math.floor(ranked.length/2)]:ranked[0];
 return best?move(t,best.index,best.side):drawOrPass(t);
}

// The path uses half-bone units. A vertical connector touches the ends
// of both runs. Doubles sit across the run and never serve as a turn.
export function chainLayout(line:Bone[],width:number,height:number){
 function layout(span:number){
  let x=0,y=0,dir=1,run=0;
  const tiles=line.map(([a,b],i)=>{
   const cross=a===b;
   if(!cross&&run>=span&&i+1<line.length){
    const connector={x:x+dir*.5,y:y+1.1,vertical:true,reverse:false};
    y+=2.2;dir=-dir;run=0;
    return connector;
   }
   const length=cross?1:2;
   const tile={x:x+dir*length/2,y,vertical:cross,reverse:dir<0};
   x+=dir*length;run+=length;
   return tile;
  });
  const ends=[{x:-.75,y:0},{x:x+dir*.75,y}];
  const all=[...tiles,...ends];
  const min=Math.min(...all.map(t=>t.x))-1,max=Math.max(...all.map(t=>t.x))+1;
  const unit=Math.max(1,Math.min(156,(width-8)/(max-min),(height-8)/(y+2.6)));
  const position=(p:{x:number;y:number})=>({left:width/2+(p.x-(min+max)/2)*unit,top:height/2+(p.y-y/2)*unit});
  return {unit,tiles:tiles.map(t=>({...t,...position(t)})),ends:ends.map(position)};
 }
 let best=layout(60);
 for(let span=2;span<line.length*2;span++){
  const candidate=layout(span);
  if(candidate.unit>best.unit)best=candidate;
 }
 return best;
}
