const colors=['#d85251','#377ecc','#e9b830','#67aa55','#a872c6','#ed8c46','#298f98','#df769a'];
const shapes=['★','●','▲','◆','♥','■','✿','⬟'];
export function BackMark({kind,index=0}:{kind:'colors'|'shapes';index?:number}){
 return kind==='colors'?<span className="v-back-color" style={{backgroundColor:colors[index%colors.length]}}/>:<span className="v-back-shape">{shapes[index%shapes.length]}</span>;
}
