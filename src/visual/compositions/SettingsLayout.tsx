import {Children,cloneElement,isValidElement,useEffect,useId,useMemo,useState,type ComponentProps,type ReactElement,type ReactNode} from 'react';
import {SettingsTitle} from './SettingsTitle.tsx';
import {QuantitySlider} from '../../QuantitySlider.tsx';
import {SelectControl} from '../../design-system/SelectControl.tsx';
import {Button,IconButton} from '../primitives/Buttons.tsx';
import {CardArtwork} from '../../CardArtwork.tsx';
import {TaskSearch} from '../../TaskSearch.tsx';
import {buildTaskPresets,type TaskPreset} from '../../task-presets.ts';
import {buildTaskCatalog,type CatalogNode} from '../../settings/task-catalog.ts';
import {useSettingsAlbum,MaterialEditorContext} from '../../settings/SettingsAlbumContext.tsx';
import {DIFFICULTY_LABELS,type Difficulty} from '../../settings/difficulty.ts';
export type SettingsSlots={title:string;taskSearch?:ReactNode;headerActions?:ReactNode;leading?:ReactNode;body?:ReactNode;primary?:ReactNode;material?:ReactNode;exclusions?:ReactNode;task?:ReactNode;rules?:ReactNode;secondary?:ReactNode;appearance?:ReactNode;footer:ReactNode;supplementary?:ReactNode};
export type SettingsClasses={backdrop:string;frame:string;heading:string;actions:string;workspace:string;content:string;columns:string;column:string;notes:string;appearance:string;toggle:string;appearanceScroll:string;expanded:string;footer:string};
export type SettingsLayoutProps=SettingsSlots&{classNames?:SettingsClasses;heading?:ReactNode;contentAs?:'main'|'div'|'aside'|'section';contentClassName?:string;overlay?:ReactNode};
type NodeProps={children?:ReactNode;className?:string;disabled?:boolean;'data-setup-section'?:string;'data-size'?:string};
function lockLaunch(nodes:ReactNode,locked:boolean):ReactNode{return Children.map(nodes,n=>{if(!isValidElement<NodeProps>(n))return n;if(n.props['data-size']==='launch')return cloneElement(n,{disabled:n.props.disabled||locked});return n.props.children?cloneElement(n,{},lockLaunch(n.props.children,locked)):n})}
function DifficultyField({label,value,onChange}:{label:string;value:Difficulty|null;onChange:(n:Difficulty)=>void}){
 return <fieldset className={'v-difficulty'+(value===null?' is-required':'')} aria-invalid={value===null}><QuantitySlider sliderOnly label={label} value={value??1} min={1} max={5} valueText={value===null?'Выберите уровень':DIFFICULTY_LABELS[value-1]} unselected={value===null} onChange={n=>onChange(n as Difficulty)}/></fieldset>;
}

const gameNames:Record<string,string>={memory:'Мемори',sorting:'Сортировка',matching:'Соотнесение',conveyor:'Конвейер',transformations:'Превращения'};
const instructions:Record<string,string>={memory:'Открывай карточки и находи пары.',sorting:'Разложи карточки по подходящим группам.',matching:'Подбери к каждому заданию ответ.',conveyor:'Рассмотри карточку и выбери ответ.',transformations:'Рассмотри задание и назови ответ.'};
export function SettingsLayout({title,taskSearch,headerActions,leading,body,primary,secondary,material,task,rules,exclusions,appearance,footer,supplementary,contentAs:Content='div',contentClassName='',overlay}:SettingsLayoutProps){
 const album=useSettingsAlbum(),titleId=useId(),[tab,setTab]=useState<'material'|'task'|'rules'>('material'),[catalog,setCatalog]=useState(true),[path,setPath]=useState<string[]>([]),[editor,setEditor]=useState<'main'|'additional'|'exclusions'>('main'),[chosen,setChosen]=useState(''),[note,setNote]=useState('');
 const [summaryOpen,setSummaryOpen]=useState(false);
 const search=isValidElement(taskSearch)?taskSearch as ReactElement<ComponentProps<typeof TaskSearch>>:null;
 const words=album?.words||search?.props.words||[];
 const presets=useMemo(()=>buildTaskPresets(words,album?.game||search?.props.game||'memory').filter(search?.props.accept||(()=>true)),[words,album?.game,search?.props.accept]);
 const tree=useMemo(()=>words.length?buildTaskCatalog(presets,words):{id:'',title:'Загружаем учебные задачи…',children:[] as CatalogNode[]},[presets,words]);
 let folder=tree;const crumbs:CatalogNode[]=[tree];for(const id of path){const next=folder.children.find(n=>n.id===id);if(!next)break;folder=next;crumbs.push(next);}
 const learning=album?.learning,hasTask=Boolean(chosen||learning&&learning.mode!=='any');
 const ready=hasTask&&(!album||album.material!==null&&album.play!==null);
 const materialSections=material??body??primary,taskSections=task??secondary,ruleSections=rules;
 const openEditor=(next:'main'|'additional'|'exclusions'='main')=>{setTab('material');setCatalog(false);setEditor(next)};
 const choose=(p:TaskPreset)=>{search?.props.onPick(structuredClone(p));album?.taskSelected();setChosen(p.title);setNote('');setCatalog(false);setEditor('main');setTab('material')};
 const taskTitle=chosen||(learning?.mode==='automation'?'Автоматизация звуков':learning?.mode==='reading'?'Чтение':learning?.mode==='lexical'?'Лексическая тема':learning?.mode==='math'?'Математика':learning?.mode==='exercise'?'Учебное задание':learning?.mode==='structure'?'Слоговая структура':'Выберите учебную задачу');
 useEffect(()=>{const raw=sessionStorage.getItem('zg-settings-task-transfer');if(!raw||!search||!album||!words.length)return;sessionStorage.removeItem('zg-settings-task-transfer');try{const data=JSON.parse(raw) as {id:string;learning:TaskPreset['learning'];filters:TaskPreset['filters'];material:Difficulty|null;play:Difficulty|null};const preset=presets.find(p=>p.id===data.id);if(!preset){setNote('Для этой игры выберите совместимую учебную задачу.');return;}search.props.onPick({...preset,learning:data.learning,filters:data.filters});album.taskSelected();setChosen(preset.title);setNote('Учебная задача сохранена при смене игры.');if(data.material)album.chooseMaterial(data.material);if(data.play)album.choosePlay(data.play);}catch{setNote('Выберите учебную задачу для этой игры.');}},[Boolean(search),Boolean(album),words.length]);
 const changeGame=(game:string)=>{if(game===album?.game)return;const preset=presets.find(p=>p.title===chosen)||presets.find(p=>JSON.stringify(p.learning)===JSON.stringify(learning));if(preset&&album)sessionStorage.setItem('zg-settings-task-transfer',JSON.stringify({id:preset.id,learning,filters:album.filters,material:album.material,play:album.play}));const url=new URL(location.href);url.searchParams.set('game',game);location.assign(url)};
 useEffect(()=>{if(tab!=='material'||!catalog)return;document.querySelector<HTMLElement>('.v-task-catalog h2')?.focus()},[tab,catalog,path.join('|')]);
 const finishMissing=()=>{if(!hasTask){setTab('material');setCatalog(true);return;}setSummaryOpen(true);requestAnimationFrame(()=>document.querySelector<HTMLInputElement>(album?.material===null?'input[aria-label="Сложность материала"]':'input[aria-label="Сложность игры"]')?.focus())};
 return <div className="v-settings-backdrop">
  <section className="v-settings v-settings-album" role="dialog" aria-modal="true" aria-labelledby={titleId} data-settings-game={album?.game}>
   <header className="v-settings-heading"><div id={titleId}><SettingsTitle title="Настройка"/></div><div className="v-action-row">{headerActions}<IconButton size="heading" label="Полный экран" icon="Sight" onClick={()=>{if(document.fullscreenElement)void document.exitFullscreen();else void document.documentElement.requestFullscreen().catch(()=>setNote('Полный экран недоступен'))}}/></div></header>
   <div className="v-settings-workspace">
    <aside className={'v-lesson-card v-surface--panel'+(summaryOpen?' is-expanded':'')} aria-label="Карточка занятия">
     <Button tone="quiet" type="button" className="v-lesson-toggle" aria-expanded={summaryOpen} onClick={()=>setSummaryOpen(v=>!v)}>{title} · {taskTitle}<span aria-hidden="true">⌄</span></Button>
     <div className="v-lesson-details">
      <label className="v-game-switch">Игра<SelectControl icon="match" aria-label="Игра" value={album?.game||'memory'} onChange={e=>changeGame(e.target.value)}>{Object.entries(gameNames).map(([id,label])=><option key={id} value={id}>{label}</option>)}</SelectControl></label>
      <Button tone="quiet" type="button" className="v-lesson-task" onClick={()=>{setTab('material');setCatalog(true)}}><small>Учебная задача</small><strong>{taskTitle}</strong></Button>
      {album&&<><DifficultyField label="Сложность материала" value={album.material} onChange={album.chooseMaterial}/><DifficultyField label="Сложность игры" value={album.play} onChange={album.choosePlay}/></>}
      <section className="v-lesson-parameters"><h3>Основные параметры</h3>
       {!!learning?.sounds.length&&<Button tone="quiet" type="button" onClick={()=>openEditor()}>Звуки: {learning.sounds.map(s=>s.toUpperCase()).join(', ')} ›</Button>}
       {!!learning?.sounds.length&&<Button tone="quiet" type="button" onClick={()=>openEditor()}>Позиция звука: {[...new Set(learning.sounds.flatMap(s=>learning.rules[s]?.positions||[]))].join(', ')||'любая'} ›</Button>}
       {album&&album.filters.types.length<14&&<Button tone="quiet" type="button" onClick={()=>openEditor()}>Слоговые типы: {album.filters.types.join(', ')||'не выбраны'} ›</Button>}
       {!!learning?.categoryPaths?.length&&<Button tone="quiet" type="button" onClick={()=>openEditor()}>Темы: {learning.categoryPaths.map(p=>p.split('/').at(-1)).join(', ')} ›</Button>}
       {!!learning?.excludedSounds?.length&&<Button tone="quiet" type="button" onClick={()=>openEditor('exclusions')}>Исключения: {learning.excludedSounds.join(', ')} ›</Button>}
       {album&&<Button tone="quiet" type="button" onClick={()=>setTab('task')}>Количество: {album.quantity} ›</Button>}
      </section>
      <section className="v-lesson-instruction"><h3>Задание</h3><p>{instructions[album?.game||'memory']}</p></section>
      <Button tone="quiet" type="button" className="v-lesson-status" onClick={()=>setTab('rules')}><span className={album?.lives?'is-on':'is-off'}>♥ {album?.lives?album.lifeCount:'выкл.'}</span><span className={album?.timed?'is-on':'is-off'}>◷ {album?.timed?Math.floor(album.seconds/60)+':'+String(album.seconds%60).padStart(2,'0'):'выкл.'}</span></Button>
     </div>
    </aside>
    <div className="v-album-editor v-surface--panel">
     <nav className="v-album-tabs" aria-label="Разделы настройки" role="tablist">{([['material','Материал'],['task','Задание'],['rules','Правила']] as const).map(([id,label])=><Button tone="quiet" type="button" key={id} role="tab" id={titleId+'-'+id} aria-selected={tab===id} aria-controls={titleId+'-page'} onClick={()=>setTab(id)}>{label}</Button>)}</nav>
     <Content id={titleId+'-page'} className={'v-settings-scroll '+contentClassName} role="tabpanel" aria-labelledby={titleId+'-'+tab}>
      <div className="v-settings-body" onClickCapture={e=>{const node=(e.target as HTMLElement).closest('.v-quantity');if(node&&tab==='task'&&!node.querySelector('label')?.textContent?.includes('раунд'))album?.markManualGame('quantity')}} onChangeCapture={e=>{const node=e.target as HTMLElement;if(tab==='task'&&node.closest('.v-quantity')&&!node.closest('.v-quantity')?.querySelector('label')?.textContent?.includes('раунд'))album?.markManualGame('quantity');if(tab==='rules'&&node.closest('label')?.textContent?.includes('Скорость конвейера'))album?.markManualGame('speed')}}>
       {tab==='material'&&<>
        <div className="v-album-page-heading"><h2>{catalog?'Выбор учебного материала':editor==='main'?'Параметры материала':editor==='additional'?'Дополнительные условия':'Исключения'}</h2>{search&&cloneElement(search,{onPick:choose})}</div>
        {catalog?<section className="v-task-catalog" aria-label="Выбор учебной задачи">
         <nav className="v-task-path" aria-label="Путь учебных задач">{crumbs.map((n,i)=><Button tone="quiet" type="button" key={n.id} onClick={()=>setPath(path.slice(0,i))}>{i===0?'Все задачи':n.title}{i<crumbs.length-1?' ›':''}</Button>)}</nav>
         <h2 tabIndex={-1}>{folder.title}</h2>
         {folder.preset&&<Button tone="quiet" type="button" className="v-control-button v-button v-button--secondary" onClick={()=>choose(folder.preset!)}>Выбрать раздел целиком</Button>}
         <div className="v-task-tiles">{folder.children.map(n=><Button tone="quiet" className="v-task-tile" type="button" key={n.id} onClick={()=>n.children.length?setPath([...path,n.id]):n.preset&&choose(n.preset!)}>{n.picture&&<span className="v-task-tile-picture"><CardArtwork image={n.picture.image} label=""/></span>}<strong>{n.title}</strong><span>{n.children.length?'Открыть ›':'Выбрать'}</span></Button>)}</div>
         {words.length>0&&!folder.children.length&&<p>Для этой игры пока нет доступных заданий в разделе.</p>}
         <Button tone="quiet" type="button" className="v-control-button v-button v-button--secondary" data-settings-open-editor onClick={()=>openEditor()}>Настроить параметры вручную</Button>
        </section>:<>
         <nav className="v-album-subnav"><Button tone="quiet" type="button" onClick={()=>editor==='main'?setCatalog(true):setEditor('main')}>‹ {editor==='main'?'К выбору задачи':'К параметрам материала'}</Button></nav>
         <MaterialEditorContext.Provider value={editor}>{leading}{materialSections}{editor==='exclusions'&&exclusions}</MaterialEditorContext.Provider>
         {editor==='main'&&!['math','exercise'].includes(learning?.mode||'')&&<div className="v-material-editor-links"><Button tone="quiet" type="button" onClick={()=>setEditor('additional')}>＋ Дополнительные условия</Button><Button tone="quiet" type="button" onClick={()=>setEditor('exclusions')}>− Исключения</Button></div>}
         {supplementary&&<div className="v-settings-notes">{supplementary}</div>}
        </>}
       </>}
       {tab==='task'&&<><h2>Задание и предъявление</h2>{taskSections}</>}
       {tab==='rules'&&<><h2>Правила игры</h2>{ruleSections}</>}
      </div>
     </Content>
     <footer className="v-settings-footer">{lockLaunch(footer,!ready)}{!ready&&<Button tone="quiet" className="v-album-next v-control-button v-button v-button--primary" type="button" onClick={finishMissing}>Далее</Button>}</footer>
     <div className="v-album-notice" role="status">{note}</div>
    </div>
    {appearance&&<aside className="v-settings-appearance v-surface--panel" aria-label="Оформление игры"><div className="v-appearance-scroll">{appearance}</div></aside>}
   </div>
  </section>{overlay}
 </div>;
}
