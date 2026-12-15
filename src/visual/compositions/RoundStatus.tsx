export function RoundProgress({value,total,label='Прогресс'}:{value:number;total:number;label?:string}){
 const ratio=Math.max(0,Math.min(1,value/Math.max(1,total)));
 return <span className="v-round-progress" role="progressbar" aria-label={label} aria-valuenow={Math.min(total,value)} aria-valuemax={total}>
  {value} / {total}<span><i style={{width:ratio*100+'%'}}/></span>
 </span>;
}
export function RoundTimer({remaining,elapsed}:{remaining:number;elapsed:number}){
 const degrees=360*remaining/Math.max(1,remaining+elapsed);
 const time=Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');
 return <time className="toolbar-timer" role="timer" title={'Осталось '+time} aria-label={'Осталось '+time} dateTime={'PT'+remaining+'S'} data-low={remaining<=10}>
  <i aria-hidden="true" style={{background:'conic-gradient(var(--sand) '+degrees+'deg,#16152088 0)'}}/><b>{time}</b>
 </time>;
}
