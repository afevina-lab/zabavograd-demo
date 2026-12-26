import {fittedGrid} from './visual/games/geometry.ts';
export function matchingLayout(width:number,height:number,count:number,longest=0,wordBank=false){
 let best={direction:'column' as 'row'|'column',fraction:.5,score:-1};
 for(const direction of (width<600&&height>width?['column']:['row','column']) as ('row'|'column')[])for(const fraction of [.35,.5,.65]){
  const bw=direction==='row'?width*fraction:width,bh=direction==='row'?height:height*fraction;
  const gw=direction==='row'?width*(1-fraction):width,gh=direction==='row'?height:height*(1-fraction);
  const bank=fittedGrid(count,bw,bh,Math.max(280,longest*12),false,wordBank?4:1);
  const groups=fittedGrid(count,gw,gh,500,true);
  const readability=wordBank?bank.size/Math.max(1,longest*.56)/18:bank.size/100;
  const score=Math.min(readability,groups.size/120);
  if(score>best.score)best={direction,fraction,score};
 }
 return best;
}
