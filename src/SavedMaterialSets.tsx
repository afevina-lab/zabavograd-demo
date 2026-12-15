import {Icon} from './visual/primitives/Icon.tsx';
import {SavedSetList} from './visual/compositions/SavedSetList.tsx';
import {PickerTrigger} from './design-system/PickerTrigger.tsx';
import {PickerDialog} from './design-system/PickerDialog.tsx';
import {useContext,useEffect,useRef,useState} from 'react';
import {MaterialPresetContext} from './design-system/MaterialPresetContext.tsx';
import type {Learning} from './learning.ts';
import type {Filters,Word} from './material-types.ts';
import {deleteMaterialSet,readMaterialSets,type SavedMaterialSet} from './saved-material-sets.ts';

/** Browser-local material bank: selection is transactional; no duplicate inline settings. */
export function SavedMaterialSets({words,learning,filters,setLearning,setFilters,finish}:{
 finish?:(title?:string)=>void;words:Word[];learning:Learning;filters:Filters;
 setLearning:(value:Learning)=>void;setFilters:(value:Partial<Filters>)=>void;
}){
 const bridge=useContext(MaterialPresetContext);
 const [sets,setSets]=useState<SavedMaterialSet[]>([]);
 const [chosen,setChosen]=useState<string[]>([]);
 const [pendingDelete,setPendingDelete]=useState<string|null>(null);
 const [message,setMessage]=useState('');
 const picker=useRef<HTMLDialogElement>(null),confirmation=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const refresh=()=>{try{setSets(readMaterialSets())}catch(e){setMessage((e as Error).message)}};
 useEffect(()=>{refresh()},[bridge?.revision]);
 const fromCatalog=!!finish;
 useEffect(()=>{if(fromCatalog)picker.current?.showModal()},[fromCatalog]);
 const close=(title?:string)=>{picker.current?.close();finish?.(title);trigger.current?.focus()};
 const open=()=>{refresh();setMessage('');picker.current?.showModal()};
 const apply=()=>{
  const selected=chosen.map(id=>sets.find(s=>s.id===id)).filter((s):s is SavedMaterialSet=>!!s);
  if(!selected.length){setMessage('Отметьте хотя бы один набор.');return;}
  const modes=new Set(selected.map(s=>s.learning.mode));
  if(modes.size>1){setMessage('Для объединения выберите наборы одной учебной задачи.');return;}
  if(selected.length>1&&selected[0].learning.mode==='exercise'){setMessage('Для упражнений применяйте сохранённые наборы по одному: у них могут различаться задания и группы ответов.');return;}
  const first=selected[0],other=selected.slice(1);
  const approved=[...new Set(selected.flatMap(s=>s.learning.approvedWordIds||[]))];
  const learningNext:Learning={...structuredClone(first.learning),
   additional:[...(first.learning.additional||[]),...other.map(s=>({learning:structuredClone(s.learning),filters:structuredClone(s.filters)}))],
   ...(approved.length?{approvedWordIds:approved,selectionMode:'approved' as const}:{})
  };
  setFilters(structuredClone(first.filters));setLearning(learningNext);close(selected.map(s=>s.name).join(' · '));
 };
 const askDelete=(id:string)=>{setPendingDelete(id);confirmation.current?.showModal()};
 const cancelDelete=()=>{confirmation.current?.close();setPendingDelete(null)};
 const confirmDelete=()=>{
  if(!pendingDelete)return;
  try{setSets(deleteMaterialSet(pendingDelete));setChosen(ids=>ids.filter(id=>id!==pendingDelete));setMessage('Набор удалён.');bridge?.refresh();cancelDelete();}
  catch(error){setMessage((error as Error).message);cancelDelete();}
 };
 return <div className="saved-set-picker">
  {!finish&&<PickerTrigger className="saved-set-trigger" ref={trigger} onClick={open} title="Выберите набор" description={chosen.length?'Отмечено: '+chosen.length:'Мои сохранённые учебные наборы'} icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 5h16v15H4zM8 9h8M8 13h8M8 17h5"/></svg>}/>}
  <PickerDialog className="saved-set-dialog" ref={picker} label="Выбрать набор" onDismiss={()=>close()} onConfirm={apply} onCancel={()=>close()} confirmDisabled={!chosen.length} confirmLabel={'Применить · '+chosen.length}>
   <h2>Выберите набор</h2>
   {sets.length===0?<p>Сохранённых наборов пока нет. Настройте учебный материал и нажмите кнопку сохранения в верхней панели.</p>:<SavedSetList items={sets.map(set=>({id:set.id,name:set.name,description:(set.learning.approvedWordIds?.length?'Одобренных слов: '+set.learning.approvedWordIds.length+' · ':'')+new Date(set.updatedAt).toLocaleDateString('ru-RU')}))} selected={chosen} onChange={(id,checked)=>setChosen(ids=>checked?[...ids,id]:ids.filter(value=>value!==id))} onRemove={askDelete}/>}
   {message&&<p role="status">{message}</p>}
   <p className="v-help-copy hint">Можно отметить несколько наборов одной учебной задачи. Содержимое хранится в браузере.</p>
  </PickerDialog>
  <PickerDialog className="saved-set-confirm" ref={confirmation} label="Подтвердить удаление" onDismiss={()=>setPendingDelete(null)} onConfirm={confirmDelete} onCancel={cancelDelete} confirmLabel={<><Icon name="Trash"/> Удалить</>}>
   <h2>Удалить набор?</h2><p>Это действие удалит сохранённые настройки и список слов с этого устройства. Отменить его нельзя.</p>
  </PickerDialog>
 </div>;
}
