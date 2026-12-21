export const shapeSides:Record<string,number>={circle:0,oval:0,triangle:3,square:4,rectangle:4,rhombus:4,trapezoid:4,pentagon:5,hexagon:6};
export const geometryRules={four:'Четырёхугольники',angles:'Фигуры с углами',round:'Фигуры без углов'};
export function shapeMatches(shape:string,rule:string){
 const n=shapeSides[shape];
 return rule==='four'?n===4:rule==='angles'?n>0:rule==='round'?n===0:false;
}
export const languages={en:'Английский',de:'Немецкий',fr:'Французский',es:'Испанский'};
export type Language=keyof typeof languages;
export const contrasts=['с-ш','з-ж','с-з','ш-ж','р-л','б-п','д-т','г-к','в-ф','с-ц','ч-щ','ч-ц','ч-ш','ш-щ',...[...'бвгдзклмнпрстфх'].map(s=>s+'-'+s+"'")];
export function contrastSide(tokens:string[]|null|undefined,pair:string){
 const [a,b]=pair.split('-');
 if(!tokens?.length||!a||!b||tokens.includes(a)===tokens.includes(b))return 0;
 return tokens.includes(a)?1:-1;
}
export function contrastOptions(rows:{phonemes?:string[]|null}[],minimum:number){
 return contrasts.flatMap(p=>[p,p.split('-').reverse().join('-')]).filter(pair=>{
  let yes=0,no=0;
  for(const row of rows){
   const side=contrastSide(row.phonemes,pair);
   if(side===1)yes++;else if(side===-1)no++;
   if(yes>=minimum&&no)return true;
  }
  return false;
 });
}
