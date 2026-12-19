export type Bone=[number,number];
export type Side='left'|'right';
export type Table={line:Bone[];hands:[Bone[],Bone[]];stock:Bone[];turn:0|1;winner?:0|1|2;passes:number};
export function deal(random=Math.random):Table{
 const deck:Bone[]=[];
 for(let a=0;a<=6;a++)for(let b=a;b<=6;b++)deck.push([a,b]);
 for(let i=deck.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1));
  [deck[i],deck[j]]=[deck[j],deck[i]];
 }
 return {line:[],hands:[deck.splice(0,7),deck.splice(0,7)],stock:deck,turn:0,passes:0};
}
export function fits(line:Bone[],bone:Bone,side:Side){
 return !line.length||bone.includes(side==='left'?line[0][0]:line[line.length-1][1]);
}
export function move(table:Table,index:number,side:Side):Table{
 const {line,hands,turn}=table,bone=hands[turn][index];
 if(table.winner!==undefined||!bone||!fits(line,bone,side))return table;
 const flip=line.length&&(side==='left'?bone[1]!==line[0][0]:bone[0]!==line[line.length-1][1]);
 const placed:Bone=flip?[bone[1],bone[0]]:bone;
 const next:[Bone[],Bone[]]=[...hands];
 next[turn]=hands[turn].filter((_,i)=>i!==index);
 return {...table,line:side==='left'?[placed,...line]:[...line,placed],hands:next,passes:0,
  turn:turn===0?1:0,winner:next[turn].length?undefined:turn};
}
export function possible(table:Table){
 return table.hands[table.turn].flatMap((bone,index)=>
  (['left','right'] as Side[]).filter(side=>fits(table.line,bone,side)).map(side=>({index,side})));
}
export function drawOrPass(t:Table):Table{
 if(t.winner!==undefined||possible(t).length)return t;
 if(t.stock.length){
  const hands:[Bone[],Bone[]]=[...t.hands];
  hands[t.turn]=[...hands[t.turn],t.stock[0]];
  return {...t,hands,stock:t.stock.slice(1)};
 }
 const [a,b]=t.hands.map(hand=>hand.reduce((sum,[x,y])=>sum+x+y,0));
 return {...t,turn:t.turn===0?1:0,passes:t.passes+1,winner:t.passes===0?undefined:a===b?2:a<b?0:1};
}
export function opponent(t:Table){
 const moves=possible(t);
 const weight=(i:number)=>t.hands[1][i][0]+t.hands[1][i][1];
 const best=moves.sort((a,b)=>weight(b.index)-weight(a.index))[0];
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
  const unit=Math.max(1,Math.min(96,(width-8)/(max-min),(height-8)/(y+2.6)));
  const position=(p:{x:number;y:number})=>({left:width/2+(p.x-(min+max)/2)*unit,top:height/2+(p.y-y/2)*unit});
  return {unit,tiles:tiles.map(t=>({...t,...position(t)})),ends:ends.map(position)};
 }
 let best=layout(60);
 for(let span=4;span<line.length*2;span++){
  const candidate=layout(span);
  if(candidate.unit>best.unit)best=candidate;
 }
 return best;
}
