import {useEffect,useRef,useState,type ReactNode} from 'react';
import {PickerTrigger} from './PickerTrigger.tsx';
import {PickerDialog} from './PickerDialog.tsx';
import type {Learning} from '../learning.ts';

export function LearningPicker({value,commit,label,summary,icon,children}:{value:Learning;commit:(next:Learning)=>void;label:string;summary:string;icon:string;children:(draft:Learning,change:(next:Learning)=>void)=>ReactNode}){
 const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const [draft,setDraft]=useState<Learning|null>(null);
 const autoOpen=label==='Выбор звуков'&&['automation','differentiation'].includes(value.mode)&&!value.sounds.length;
 const opened=useRef(false);
 useEffect(()=>{if(!autoOpen){opened.current=false;return;}if(!opened.current&&dialog.current&&!dialog.current.open){opened.current=true;setDraft(value);dialog.current.showModal();}},[autoOpen,value]);
 const close=()=>{dialog.current?.close();setDraft(null);trigger.current?.focus()};
 return <>
  <PickerTrigger ref={trigger} title={label} description={summary} icon={icon} aria-label={label} aria-haspopup="dialog" onClick={()=>{setDraft(value);dialog.current?.showModal()}}/>
  <PickerDialog ref={dialog} className="learning-picker" label={label} onDismiss={close} onCancel={close} onConfirm={()=>{if(draft)commit(draft);close()}}>
   {draft&&children(draft,setDraft)}
  </PickerDialog>
 </>;
}
