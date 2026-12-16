const colors=['#d85251','#377ecc','#e9b830','#67aa55','#a872c6','#ed8c46','#298f98','#df769a'];

export const backColor=(index=0)=>colors[index%colors.length];

// All silhouettes occupy the same 100 × 100 square, independent of font metrics.
const shapes=[
 <polygon points="50,0 64,36 100,38 72,63 81,100 50,79 19,100 28,63 0,38 36,36"/>,
 <circle cx="50" cy="50" r="50"/>,
 <polygon points="50,0 100,100 0,100"/>,
 <polygon points="50,0 100,50 50,100 0,50"/>,
 <path d="M50 100C40 87 0 59 0 29C0 0 31 -12 50 16C69 -12 100 0 100 29C100 59 60 87 50 100Z"/>,
 <rect width="100" height="100" rx="4"/>,
 <g>{[0,45,90,135,180,225,270,315].map(angle=><ellipse key={angle} cx="50" cy="25" rx="13" ry="25" transform={'rotate('+angle+' 50 50)'}/>)}</g>,
 <polygon points="25,0 75,0 100,50 75,100 25,100 0,50"/>
];
export function BackMark({index=0}:{index?:number}){
 return <span className="v-back-shape" aria-hidden="true"><svg viewBox="0 0 100 100" fill="currentColor">{shapes[index%shapes.length]}</svg></span>;
}
