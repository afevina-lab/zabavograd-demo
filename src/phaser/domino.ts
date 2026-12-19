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
