export type Box={x:number;y:number;width:number;height:number};
/** Optical zoom about the pair itself; never pan it towards the screen centre. */
export function pairCamera(field:{width:number;height:number},cards:Box[],padding=16){
 if(cards.length!==2||field.width<=padding*2||field.height<=padding*2)return {scale:1,x:0,y:0};
 const left=Math.min(...cards.map(c=>c.x)),top=Math.min(...cards.map(c=>c.y));
 const right=Math.max(...cards.map(c=>c.x+c.width)),bottom=Math.max(...cards.map(c=>c.y+c.height));
 const cx=(left+right)/2,cy=(top+bottom)/2;
 const inset=Math.max(0,Math.min(padding,left,top,field.width-right,field.height-bottom));
 const scale=Math.max(1,Math.min((cx-inset)/(cx-left),(field.width-inset-cx)/(right-cx),(cy-inset)/(cy-top),(field.height-inset-cy)/(bottom-cy)));
 return {scale,x:(1-scale)*cx,y:(1-scale)*cy};
}
