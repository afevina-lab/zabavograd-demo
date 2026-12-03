/** Camera framing in world coordinates. Keep the pair's apparent midpoint
 * wherever possible; move it only as much as necessary to avoid clipping. */
export function framePair(view:{width:number;height:number}, cards:{x:number;y:number;size:number}[], maxZoom=1.65){
 const {width:w,height:h}=view;
 if(cards.length!==2||w<=0||h<=0)return {zoom:1,scrollX:0,scrollY:0};
 const l=Math.min(...cards.map(c=>c.x-c.size/2)),r=Math.max(...cards.map(c=>c.x+c.size/2));
 const t=Math.min(...cards.map(c=>c.y-c.size/2)),b=Math.max(...cards.map(c=>c.y+c.size/2));
 const cx=(l+r)/2,cy=(t+b)/2,pad=Math.min(16,w*.04,h*.04);
 const zoom=Math.max(1,Math.min(maxZoom,(w-2*pad)/(r-l),(h-2*pad)/(b-t)));
 const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(n,Math.max(lo,hi)));
 const px=clamp(cx,pad+(r-l)*zoom/2,w-pad-(r-l)*zoom/2);
 const py=clamp(cy,pad+(b-t)*zoom/2,h-pad-(b-t)*zoom/2);
 return {zoom,scrollX:cx-w/2-(px-w/2)/zoom,scrollY:cy-h/2-(py-h/2)/zoom};
}
