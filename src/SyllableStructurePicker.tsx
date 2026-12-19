import {syllableStructureDescriptions as descriptions,structureRows,longStructure} from './syllable-structure.ts';
import {PopoverTip} from './visual/primitives/PopoverTip.tsx';
import {useRef,useState} from 'react';
import {PickerTrigger} from './design-system/PickerTrigger.tsx';
import {PickerDialog} from './design-system/PickerDialog.tsx';
import {Choice} from './visual/primitives/Choice.tsx';
import {defaultFilters,type Filters,type Word} from './model.ts';

/** Transactional lexical syllable-structure selection: no large inline grid. */
function showHelp(button:HTMLButtonElement,x?:number,y?:number){const tip=button.querySelector<HTMLElement>('[popover]');if(!tip)return;tip.showPopover();const r=button.getBoundingClientRect(),t=tip.getBoundingClientRect();tip.style.left=Math.max(8,Math.min(innerWidth-t.width-8,(x??(r.x+r.width/2))-t.width/2))+'px';tip.style.top=Math.max(8,Math.min(innerHeight-t.height-8,(y??r.bottom)+8+t.height<=innerHeight-8?(y??r.bottom)+8:(y??r.y)-t.height-8))+'px';}
function hideHelp(button:HTMLButtonElement){button.querySelector<HTMLElement>('[popover]')?.hidePopover();}
export function SyllableStructurePicker({filters,onChange,words=[],required=false}:{filters:Filters;onChange:(update:Partial<Filters>)=>void;words?:Word[];required?:boolean}){

 const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const [types,setTypes]=useState<number[]>(filters.types),[untyped,setUntyped]=useState(filters.untyped);
 const allLong=[0,1,2,3,4];
 const [long,setLong]=useState<number[]>([]);
 const open=()=>{setLong(filters.longStructures??(filters.types.length===15&&filters.untyped?allLong:[]));setTypes([...filters.types]);setUntyped(filters.untyped);dialog.current?.showModal();requestAnimationFrame(()=>{const active=document.activeElement;if(active instanceof HTMLButtonElement&&active.classList.contains('syllable-type-option'))showHelp(active)})};
 const close=()=>{dialog.current?.close();trigger.current?.focus()};
 return <>
  <PickerTrigger aria-invalid={required&&!filters.types.length&&!filters.untyped&&!filters.longStructures?.length||undefined} data-field-state={required&&!filters.types.length&&!filters.untyped&&!filters.longStructures?.length?'required':'ready'} className="syllable-picker-trigger" ref={trigger} onClick={open} title="Выберите слоговую структуру" description={filters.types.length===defaultFilters.types.length&&filters.untyped&&(filters.longStructures?.length??5)===5?'Слова любой слоговой структуры':`Выбрано типов: ${filters.types.length+(filters.longStructures?.length??0)}`} icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6"/></svg>}/>
  {required&&!filters.types.length&&!filters.untyped&&!filters.longStructures?.length&&<p role="status">Выберите хотя бы один тип слоговой структуры</p>}
  <PickerDialog ref={dialog} className="syllable-picker-dialog" scrollClassName="syllable-picker-scroll" label="Выбор слоговой структуры" onDismiss={()=>trigger.current?.focus()} onConfirm={()=>{onChange({types,untyped,longStructures:long});close()}} onCancel={close}>
   <div className="v-syllable-body syllable-picker-body"><h2>Слоговая структура</h2>
    <Choice className="v-choice check" label="Выбрать всё" checked={types.length===defaultFilters.types.length&&untyped&&long.length===5} onChange={checked=>{setLong(checked?allLong:[]);setTypes(checked?[...defaultFilters.types]:[]);setUntyped(checked)}}/>
    <div className="structure-scroll"><table className="structure-matrix"><thead><tr><th>Структура</th>{['1 слог','2 слога','3 слога','4 слога','5 и более'].map(label=><th key={label} scope="col">{label}</th>)}</tr></thead><tbody>
    {structureRows.map(([name,...nums],row)=><tr key={name}><th scope="row">{name}</th>{nums.map((n,col)=>{
     if(!n)return <td key={col}>—</td>;
     const description=descriptions[n]||'Тип слоговой структуры '+n;
     const examples=words.filter(w=>w.type===n).slice(0,3).map(w=>w.label).join(', ');
     const selected=types.includes(n);
     return <td key={col}><button type="button" className="v-control-button v-button v-button--secondary v-syllable-option syllable-type-option" aria-pressed={selected} onMouseEnter={e=>showHelp(e.currentTarget,e.clientX,e.clientY)} onMouseMove={e=>showHelp(e.currentTarget,e.clientX,e.clientY)} onMouseLeave={e=>hideHelp(e.currentTarget)} onFocus={e=>showHelp(e.currentTarget)} onBlur={e=>hideHelp(e.currentTarget)} aria-label={`Тип ${n}: ${description}`} onClick={()=>setTypes(v=>selected?v.filter(x=>x!==n):[...v,n])}><b>{n}</b><small>{examples}</small><PopoverTip className="syllable-type-tooltip">{description}{examples&&<small>Например: {examples}</small>}</PopoverTip></button></td>;
    })}<td>{row===5?'—':<button type="button" className="v-outline-option" aria-pressed={long.includes(row)} onClick={()=>setLong(a=>a.includes(row)?a.filter(i=>i!==row):[...a,row])} aria-label={'5 и более слогов · '+name}>5+<small>{words.filter(w=>longStructure(w.label)===row).slice(0,2).map(w=>w.label).join(', ')}</small></button>}</td></tr>)}</tbody></table></div>
    <button type="button" className="v-outline-option" aria-pressed={types.includes(15)} onClick={()=>setTypes(a=>a.includes(15)?a.filter(i=>i!==15):[...a,15])}>Тип 15</button>
    <button type="button" className="v-control-button v-button v-button--secondary v-syllable-option syllable-type-option syllable-untyped" aria-pressed={untyped} onClick={()=>setUntyped(v=>!v)}>Без категории</button>
   </div>
  </PickerDialog>
 </>;
}


