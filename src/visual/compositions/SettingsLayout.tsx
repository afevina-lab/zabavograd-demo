import {Children,cloneElement,isValidElement,useEffect,useId,useMemo,useState,type ComponentProps,type ReactElement,type ReactNode} from 'react';
import {SettingsTitle} from './SettingsTitle.tsx';
import {QuantitySlider} from '../../QuantitySlider.tsx';
import {SelectControl} from '../../design-system/SelectControl.tsx';
import {Button,IconButton} from '../primitives/Buttons.tsx';
import {AlbumTabs,type AlbumTab} from './AlbumTabs.tsx';
import {TaskTiles} from './TaskTiles.tsx';
import {TaskSearch} from '../../TaskSearch.tsx';
import {buildTaskPresets,type TaskPreset} from '../../task-presets.ts';
import {buildTaskCatalog,combineTaskPresets,sharedTaskTitle,presetPath,type CatalogNode} from '../../settings/task-catalog.ts';
import {useSettingsAlbum,MaterialEditorContext} from '../../settings/SettingsAlbumContext.tsx';
import {DIFFICULTY_LABELS,type Difficulty} from '../../settings/difficulty.ts';
export type SettingsSlots={title:string;taskSearch?:ReactNode;headerActions?:ReactNode;headerLeading?:ReactNode;leading?:ReactNode;body?:ReactNode;primary?:ReactNode;material?:ReactNode;exclusions?:ReactNode;task?:ReactNode;rules?:ReactNode;secondary?:ReactNode;appearance?:ReactNode;footer:ReactNode;supplementary?:ReactNode};
export type SettingsClasses={backdrop:string;frame:string;heading:string;actions:string;workspace:string;content:string;columns:string;column:string;notes:string;appearance:string;toggle:string;appearanceScroll:string;expanded:string;footer:string};
export type SettingsLayoutProps=SettingsSlots&{classNames?:SettingsClasses;heading?:ReactNode;contentAs?:'main'|'div'|'aside'|'section';contentClassName?:string;overlay?:ReactNode};
type NodeProps={children?:ReactNode;className?:string;disabled?:boolean;'data-setup-section'?:string;'data-size'?:string};
function lockLaunch(nodes:ReactNode,locked:boolean):ReactNode{return Children.map(nodes,n=>{if(!isValidElement<NodeProps>(n))return n;if(n.props['data-size']==='launch')return cloneElement(n,{disabled:n.props.disabled||locked});return n.props.children?cloneElement(n,{},lockLaunch(n.props.children,locked)):n})}
function DifficultyField({label,value,onChange}:{label:string;value:Difficulty|null;onChange:(n:Difficulty)=>void}){
 return <fieldset className={'v-difficulty'+(value===null?' is-required':'')} aria-invalid={value===null}><QuantitySlider sliderOnly label={label} value={value??1} min={1} max={5} valueText={value===null?'Выберите уровень':DIFFICULTY_LABELS[value-1]} unselected={value===null} onChange={n=>onChange(n as Difficulty)}/></fieldset>;
}

const gameNames:Record<string,string>={maze:'Лабиринт',memory:'Мемори',sorting:'Сортировка',matching:'Соотнесение',conveyor:'Конвейер',transformations:'Превращения'};
const instructions:Record<string,string>={maze:'Пройди к цели по подходящим клеткам или следуй стрелкам снизу.',memory:'Открывай карточки и находи пары.',sorting:'Разложи карточки по подходящим группам.',matching:'Подбери к каждому заданию ответ.',conveyor:'Рассмотри карточку и выбери ответ.',transformations:'Рассмотри задание и назови ответ.'};
export function SettingsLayout({title,taskSearch,headerActions,headerLeading,leading,body,primary,secondary,material,task,rules,exclusions,appearance,footer,supplementary,contentAs:Content='div',contentClassName='',overlay}:SettingsLayoutProps){
 const album=useSettingsAlbum(),titleId=useId(),[tab,setTab]=useState<AlbumTab>('material'),[catalog,setCatalog]=useState(true),[editor,setEditor]=useState<'main'|'additional'|'exclusions'>('main'),[chosen,setChosen]=useState(''),[note,setNote]=useState('');
 const [compact,setCompact]=useState(()=>matchMedia('(max-width:780px)').matches);
 useEffect(()=>{const media=matchMedia('(max-width:780px)'),change=()=>{setCompact(media.matches);if(!media.matches&&(tab==='preview'||tab==='appearance'))setTab('material')};media.addEventListener('change',change);return()=>media.removeEventListener('change',change)},[tab]);
 const [step,setStep]=useState<{nodes:CatalogNode[];selected:string[];picked:TaskPreset[];title:string}|null>(null),[history,setHistory]=useState<NonNullable<typeof step>[]>([]),[selectedLabels,setSelectedLabels]=useState<string[]>([]),[chosenId,setChosenId]=useState(''),[pendingEditor,setPendingEditor]=useState<'sounds'|'letters'|null>(null);
 const search=isValidElement(taskSearch)?taskSearch as ReactElement<ComponentProps<typeof TaskSearch>>:null;
 const words=album?.words||search?.props.words||[];
 const presets=useMemo(()=>buildTaskPresets(words,album?.game||search?.props.game||'memory').filter(search?.props.accept||(()=>true)),[words,album?.game,search?.props.accept]);
 const tree=useMemo(()=>words.length?buildTaskCatalog(presets,words):{id:'',title:'Загружаем учебные задачи…',children:[] as CatalogNode[]},[presets,words]);
 const current=step||{nodes:tree.children,selected:[],picked:[],title:tree.title};
 const available=current.nodes.filter(n=>n.preset||n.children.length);
 const multipleTopics=available.every(n=>n.id.startsWith('Окружающий мир/')||(n.id.startsWith('Грамота и чтение/Чтение/')&&(!n.preset||n.preset.kind==='topic')));
 const singleChoice=!multipleTopics||available.length===1||available.every(n=>n.preset&&n.preset.kind!=='topic');
 const toggle=(node:CatalogNode)=>{if(singleChoice){advanceCatalog([node]);return;}setStep({...current,selected:current.selected.includes(node.id)?current.selected.filter(id=>id!==node.id):[...current.selected,node.id]})};
 const learning=album?.learning,hasTask=Boolean(chosen||learning&&learning.mode!=='any');
 const ready=hasTask&&(!album||album.material!==null&&album.play!==null);
 const materialSections=material??body??primary,taskSections=task??secondary,ruleSections=rules;
 const openEditor=(next:'main'|'additional'|'exclusions'='main')=>{setTab('material');setCatalog(false);setEditor(next)};
 const choose=(p:TaskPreset)=>{search?.props.onPick(structuredClone(p));album?.taskSelected();setChosen(p.title);setChosenId(p.id);setSelectedLabels([]);setNote('');setCatalog(false);setEditor('main');setTab('material');setPendingEditor(p.editor==='sounds'||p.editor==='letters'?p.editor:null)};
 useEffect(()=>{if(!pendingEditor||catalog)return;const frame=requestAnimationFrame(()=>{const trigger=document.querySelector<HTMLButtonElement>(pendingEditor==='sounds'?'.sound-picker-trigger':'.letter-picker-trigger');if(trigger){trigger.click();setPendingEditor(null)}});return()=>cancelAnimationFrame(frame)},[pendingEditor,catalog,learning?.mode]);
 const taskTitle=chosen||(learning?.mode==='automation'?'Автоматизация звуков':learning?.mode==='reading'?'Чтение':learning?.mode==='lexical'?'Лексическая тема':learning?.mode==='math'?'Математика':learning?.mode==='exercise'?'Учебное задание':learning?.mode==='structure'?'Слоговая структура':'Выберите учебную задачу');
 const advanceCatalog=(nodes=current.nodes.filter(n=>current.selected.includes(n.id)),state=current)=>{if(!nodes.length)return;
 const picked=[...state.picked,...nodes.filter(n=>!n.children.length&&n.preset).map(n=>n.preset!)],children=nodes.flatMap(n=>n.children);
 if(children.length){const next={nodes:children,selected:[],picked,title:sharedTaskTitle(nodes,state.title)};setHistory(h=>[...h,state]);setStep(next);const active=children.filter(n=>n.preset||n.children.length);if(active.length===1)advanceCatalog(active,next);return;}
 const label=picked.length===1&&nodes.length===1?nodes[0].title:sharedTaskTitle(picked.map(p=>({id:presetPath(p).join('/'),title:p.title,children:[]})),current.title),preset=combineTaskPresets(picked,label);
 if(preset){choose(preset);setChosen(label);setSelectedLabels(picked.map(p=>p.title));return;}
 setHistory(h=>[...h,current]);setStep({nodes:picked.map(p=>({id:p.id,title:p.title,preset:p,children:[],picture:current.nodes.find(n=>n.preset?.id===p.id)?.picture||tree.picture})),selected:[],picked:[],title:'Выберите учебную задачу'});
 };
 useEffect(()=>{const raw=sessionStorage.getItem('zg-settings-task-transfer');if(!raw||!search||!album||!words.length)return;sessionStorage.removeItem('zg-settings-task-transfer');try{const data=JSON.parse(raw) as {id:string;learning:TaskPreset['learning'];filters:TaskPreset['filters'];material:Difficulty|null;play:Difficulty|null;title?:string;labels?:string[]};const preset=presets.find(p=>p.id===data.id);if(!preset){setNote('Для этой игры выберите совместимую учебную задачу.');return;}search.props.onPick({...preset,learning:data.learning,filters:data.filters});album.taskSelected();setChosen(data.title||preset.title);setChosenId(preset.id);setSelectedLabels(data.labels||[]);setNote('Учебная задача сохранена при смене игры.');if(data.material)album.chooseMaterial(data.material);if(data.play)album.choosePlay(data.play);}catch{setNote('Выберите учебную задачу для этой игры.');}},[Boolean(search),Boolean(album),words.length]);
 const changeGame=(game:string)=>{if(game===album?.game)return;const preset=presets.find(p=>p.id===chosenId)||presets.find(p=>p.title===chosen)||presets.find(p=>JSON.stringify(p.learning)===JSON.stringify(learning));if(preset&&album)sessionStorage.setItem('zg-settings-task-transfer',JSON.stringify({id:preset.id,title:chosen,labels:selectedLabels,learning,filters:album.filters,material:album.material,play:album.play}));const url=new URL(location.href);url.searchParams.set('game',game);location.assign(url)};

 const finishMissing=()=>{if(!hasTask){setTab('material');setCatalog(true);return;}if(compact)setTab('preview');requestAnimationFrame(()=>document.querySelector<HTMLInputElement>(album?.material===null?'input[aria-label="Сложность материала"]':'input[aria-label="Сложность игры"]')?.focus())};
 const lesson=(<div className="v-lesson-details">
      <label className="v-game-switch">Игра<SelectControl icon="match" aria-label="Игра" value={album?.game||'memory'} onChange={e=>changeGame(e.target.value)}>{Object.entries(gameNames).map(([id,label])=><option key={id} value={id}>{label}</option>)}</SelectControl></label>
      <Button tone="quiet" type="button" className="v-lesson-task" onClick={()=>{setTab('material');setCatalog(true)}}><small>Учебная задача</small><strong>{taskTitle}</strong>{selectedLabels.length>1&&<span className="v-selected-subtopics">{selectedLabels.join(' · ')}</span>}</Button>
      {album&&<><DifficultyField label="Сложность материала" value={album.material} onChange={album.chooseMaterial}/><DifficultyField label="Сложность игры" value={album.play} onChange={album.choosePlay}/></>}
      <section className="v-lesson-parameters"><h3>Основные параметры</h3>
       {!!learning?.sounds.length&&<Button tone="quiet" type="button" onClick={()=>openEditor()}>Звуки: {learning.sounds.map(s=>s.toUpperCase()).join(', ')} ›</Button>}
       {!!learning?.sounds.length&&<Button tone="quiet" type="button" onClick={()=>openEditor()}>Позиция звука: {new Set(learning.sounds.flatMap(s=>learning.rules[s]?.positions||[])).size>=5?'Все позиции':[...new Set(learning.sounds.flatMap(s=>learning.rules[s]?.positions||[]))].join(', ')||'любая'} ›</Button>}
       {album&&album.filters.types.length<14&&<Button tone="quiet" type="button" onClick={()=>openEditor()}>Слоговые типы: {album.filters.types.join(', ')||'не выбраны'} ›</Button>}
       {!!learning?.categoryPaths?.length&&<Button tone="quiet" type="button" onClick={()=>openEditor()}>Темы: {learning.categoryPaths.map(p=>p.split('/').at(-1)).join(', ')} ›</Button>}
       {!!learning?.excludedSounds?.length&&<Button tone="quiet" type="button" onClick={()=>openEditor('exclusions')}>Исключения: {learning.excludedSounds.join(', ')} ›</Button>}
       {album&&<Button tone="quiet" type="button" onClick={()=>setTab('task')}>Количество: {album.quantity} ›</Button>}
      </section>
      <section className="v-lesson-instruction"><h3>Задание</h3><p>{instructions[album?.game||'memory']}</p></section>
      <Button tone="quiet" type="button" className="v-lesson-status" onClick={()=>setTab('rules')}><span className={album?.lives?'is-on':'is-off'}>♥ {album?.lives?album.lifeCount:'выкл.'}</span><span className={album?.timed?'is-on':'is-off'}>◷ {album?.timed?Math.floor(album.seconds/60)+':'+String(album.seconds%60).padStart(2,'0'):'выкл.'}</span></Button>
     </div>);
 return <div className="v-settings-backdrop">
  <section className="v-settings v-settings-album" role="dialog" aria-modal="true" aria-labelledby={titleId} data-settings-game={album?.game}>
   <header className="v-settings-heading"><div className="v-settings-heading-start"><div id={titleId} className="v-settings-label"><SettingsTitle title="Настройки"/></div>{headerLeading}</div><div className="v-action-row">{headerActions}<IconButton size="heading" label="Полный экран" icon="Sight" onClick={()=>{if(document.fullscreenElement)void document.exitFullscreen();else void document.documentElement.requestFullscreen().catch(()=>setNote('Полный экран недоступен'))}}/></div></header>
   <div className="v-settings-workspace">
    {!compact&&<aside className="v-lesson-card v-surface--panel" aria-label="Карточка занятия"><div className="v-lesson-scroll">{lesson}</div></aside>}
    <div className="v-album-editor">
     <AlbumTabs value={tab} onChange={setTab} compact={compact} id={titleId}/>
     <div className="v-album-page v-surface--panel">
     <Content id={titleId+'-page'} className={'v-settings-scroll '+contentClassName} role="tabpanel" aria-labelledby={titleId+'-'+tab}>
      <div className="v-settings-body" onClickCapture={e=>{const node=(e.target as HTMLElement).closest('.v-quantity');if(node&&tab==='task'&&!node.querySelector('label')?.textContent?.includes('раунд'))album?.markManualGame('quantity')}} onChangeCapture={e=>{const node=e.target as HTMLElement;if(tab==='task'&&node.closest('.v-quantity')&&!node.closest('.v-quantity')?.querySelector('label')?.textContent?.includes('раунд'))album?.markManualGame('quantity');if(tab==='rules'&&node.closest('label')?.textContent?.includes('Скорость конвейера'))album?.markManualGame('speed')}}>
       {tab==='material'&&<>
        <div className="v-album-page-heading"><h2>{catalog?current.title:editor==='main'?'Учебная задача':editor==='additional'?'Дополнительные условия':'Исключения'}</h2>{search&&cloneElement(search,{onPick:choose})}</div>
        {catalog?<section className="v-task-catalog" aria-label="Выбор учебной задачи">
         {history.length>0&&<nav className="v-task-path" aria-label="Путь учебных задач"><Button tone="quiet" onClick={()=>{setStep(null);setHistory([])}}>Все задачи</Button>{history.slice(1).map((h,i)=><Button tone="quiet" key={i} onClick={()=>{setStep(h);setHistory(history.slice(0,i+1))}}>{h.title}</Button>)}</nav>}
         <TaskTiles nodes={current.nodes} selected={current.selected} onToggle={toggle}/>
         {!!current.selected.length&&<p className="v-topic-selection" role="status">{current.nodes.filter(n=>current.selected.includes(n.id)).map(n=>n.title).join(' · ')}</p>}
        </section>:<>
         <nav className="v-album-subnav"><Button tone="quiet" type="button" onClick={()=>editor==='main'?setCatalog(true):setEditor('main')}>‹ {editor==='main'?'К выбору задачи':'К параметрам материала'}</Button></nav>
         <MaterialEditorContext.Provider value={editor}>{leading}{materialSections}{editor==='exclusions'&&exclusions}</MaterialEditorContext.Provider>
         {editor==='main'&&!['math','exercise'].includes(learning?.mode||'')&&<div className="v-material-editor-links"><Button tone="secondary" type="button" onClick={()=>setEditor('additional')}>＋ Дополнительные условия</Button><Button tone="secondary" type="button" onClick={()=>setEditor('exclusions')}>− Исключения</Button></div>}
         {supplementary&&<div className="v-settings-notes">{supplementary}</div>}
        </>}
       </>}
       {tab==='task'&&taskSections}
       {tab==='rules'&&ruleSections}
       {tab==='preview'&&lesson}
       {tab==='appearance'&&appearance}
      </div>
     </Content>
     <footer className="v-settings-footer">{lockLaunch(footer,!ready||catalog)}{(catalog||!ready)&&<Button tone="primary" size="launch" className="v-album-next" disabled={catalog&&!current.selected.length} onClick={()=>catalog?advanceCatalog():finishMissing()}>Далее</Button>}</footer>
     <div className="v-album-notice" role="status">{note}</div>
     </div>
    </div>
    {appearance&&!compact&&<aside className="v-settings-appearance v-surface--panel" aria-label="Оформление игры"><div className="v-appearance-scroll">{appearance}</div></aside>}
   </div>
  </section>{overlay}
 </div>;
}
