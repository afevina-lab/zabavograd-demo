export type Box={x:number;y:number;width:number;height:number};
/** Fit the union, including spring overshoot, then translate its centre to the field centre. */
export function pairCamera(field:{width:number;height:number},cards:Box[],padding=16){
 if(cards.length!==2||field.width<=padding*2||field.height<=padding*2)return {scale:1,x:0,y:0};
 const left=Math.min(...cards.map(c=>c.x)),top=Math.min(...cards.map(c=>c.y));
 const right=Math.max(...cards.map(c=>c.x+c.width)),bottom=Math.max(...cards.map(c=>c.y+c.height));
 const spring=Math.max(...cards.map(c=>Math.max(c.width,c.height)))*.06;
 const scale=Math.min((field.width-padding*2)/(right-left+spring*2),(field.height-padding*2)/(bottom-top+spring*2));
 return {scale,x:field.width/2-scale*(left+right)/2,y:field.height/2-scale*(top+bottom)/2};
}
