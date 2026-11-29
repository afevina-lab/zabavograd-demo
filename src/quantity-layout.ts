export function quantityLayout(count:number,seed=0){
 const n=Math.max(0,Math.min(100,Math.trunc(count))),cols=Math.ceil(Math.sqrt(n)),rows=Math.ceil(n/cols),gap=.015;
 if(n===0)return [];
 if(n===1)return [{x:0,y:0,width:1,height:1}];
 if(n===2)return [{x:0,y:seed%2?.5:0,width:.5,height:.5},{x:.5,y:seed%2?0:.5,width:.5,height:.5}];
 return Array.from({length:n},(_,i)=>{
  const row=Math.floor(i/cols),length=Math.min(cols,n-row*cols),col=i%cols;
  const width=(1-gap*(length-1))/length,height=(1-gap*(rows-1))/rows;
  const inset=((i+seed)%3)*.002;
  return {x:col*(width+gap)+inset,y:row*(height+gap)+inset,width:width-inset*2,height:height-inset*2};
 });
}
