/** Source proportions measured on the approved square WebP frames.
 * The cut includes the whole rounded corner; content stays beyond its inner arc.
 * Insets scale with the shorter rendered edge, never with the parent's width.
 */
export const CARD_FRAMES = {
 seasonal: {slice: .22, safe: .14, straight: .08},
 neutral: {slice: .22, safe: .14, straight: .08},
 space: {slice: .22, safe: .13, straight: .07},
} as const;
export function cardGeometry(width:number,height:number,slice=.22,safe=.14){
 const edge=Math.max(0,Math.min(width,height));
 return {slice:edge*slice,inset:Math.max(edge*safe,Math.min(4,edge*.04)),gap:Math.min(8,edge*.025)};
}
export function mergedSpace(before:number,after:number){return Math.max(0,before,after)}
