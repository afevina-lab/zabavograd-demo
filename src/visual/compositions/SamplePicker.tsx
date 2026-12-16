import {useEffect,useRef,useId,useState} from 'react';
export type ViewOption={label:string;selected:boolean;choose:()=>void};
export function viewOption(label:string,selected:boolean,choose:()=>void):ViewOption{return {label,selected,choose}}
export function pictureOptions(pictures:boolean,change:(pictures:boolean)=>void){
 return [viewOption('Картинки',pictures,()=>change(true)),viewOption('Слова',!pictures,()=>change(false))];
}
export function SamplePicker({options,name}:{options:ViewOption[];name:string}){
 const id=useId(),trigger=useRef<HTMLButtonElement>(null),panel=useRef<HTMLDivElement>(null);
 const delay=useRef<number|undefined>(undefined),[open,setOpen]=useState(false);
 const cancel=()=>window.clearTimeout(delay.current);
 useEffect(()=>()=>cancel(),[]);
 function close(){cancel();panel.current?.hidePopover()}
 useEffect(()=>{
  if(!open)return;
  let frame=0;
  function follow(){
   const button=trigger.current,menu=panel.current;
   if(!button||!menu?.matches(':popover-open'))return;
   position(button,menu);
   frame=requestAnimationFrame(follow);
  }
  follow();
  return ()=>cancelAnimationFrame(frame);
 },[open]);
 function show(){
  cancel();
  const button=trigger.current,menu=panel.current;
  if(!button||!menu||!button.isConnected)return;
  menu.style.left='0px';menu.style.top='0px';
  menu.showPopover();
  position(button,menu);
 }
 function position(button:HTMLButtonElement,menu:HTMLDivElement){
  const r=button.getBoundingClientRect(),width=menu.offsetWidth,height=menu.offsetHeight;
  const x=Math.min(innerWidth-width-8,Math.max(8,r.left+(r.width-width)/2));
  const y=r.bottom+height+10<innerHeight?r.bottom+2:r.top-height-2;
  const left=Math.round(x)+'px',top=Math.round(Math.max(8,Math.min(innerHeight-height-8,y)))+'px';
  if(menu.style.left!==left)menu.style.left=left;
  if(menu.style.top!==top)menu.style.top=top;
 }
 if(!options.length)return null;
 return <>
  <button type="button" className="v-face-trigger" aria-label={name} ref={trigger} aria-expanded={open} aria-controls={id}
   onPointerEnter={e=>{cancel();if(e.pointerType==='mouse'&&innerWidth>780)delay.current=window.setTimeout(show,160)}}
   onPointerLeave={e=>{cancel();if(e.pointerType==='mouse'&&innerWidth>780)delay.current=window.setTimeout(close,240)}}
   onClick={e=>{e.preventDefault();e.stopPropagation();if(open&&e.detail===0)close();else show()}}/>
  <div ref={panel} id={id} role="group" aria-label="Вид карточки" className="v-face-menu" popover="auto"
   onToggle={e=>setOpen(e.newState==='open')} onPointerEnter={cancel}
   onPointerLeave={e=>{cancel();if(e.pointerType==='mouse'&&innerWidth>780)delay.current=window.setTimeout(close,180)}}
   onKeyDown={e=>{if(e.key==='Escape'){close();trigger.current?.focus()}}}>
   <strong>{name==='Рубашка карточки'?'Рубашка':name}</strong>
   {options.map(o=><button type="button" key={o.label} aria-pressed={o.selected} onClick={e=>{e.preventDefault();e.stopPropagation();close();o.choose()}}>{o.label}</button>)}
  </div>
 </>
}
