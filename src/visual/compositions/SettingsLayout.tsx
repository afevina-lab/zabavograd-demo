import {Children,cloneElement,isValidElement,useEffect,useId,useMemo,useState,type ComponentProps,type ReactElement,type ReactNode} from 'react';
import {SettingsTitle} from './SettingsTitle.tsx';
import {QuantitySlider} from '../../QuantitySlider.tsx';
import {SelectControl} from '../../design-system/SelectControl.tsx';
import {Button,IconButton} from '../primitives/Buttons.tsx';
import {AlbumTabs,type AlbumTab} from './AlbumTabs.tsx';
import {TaskTiles} from './TaskTiles.tsx';
import {TaskSearch} from '../../TaskSearch.tsx';
import type {TaskPreset} from '../../task-presets.ts';
import {useTaskCatalog} from '../../design-system/useTaskCatalog.ts';
import {loadTaskCatalog} from '../../design-system/catalog-client.ts';
import {useScopedTopicPresets} from '../../design-system/useScopedTopicPresets.ts';
import {requestLibrary} from '../../useLibrary.ts';
import {libraryNeededForLearning,libraryMaskForLearning} from '../../library-requirements.ts';
import {runtimeHasMask} from '../../design-system/runtime-worker-client.ts';
import type {Mechanic} from '../../exercise-types.ts';
import {buildTaskCatalog,combineTaskPresets,sharedTaskTitle,presetPath,type CatalogNode} from '../../settings/task-catalog.ts';
import {worldTopic,isDefaultOffTopic} from '../../settings/topic-navigation.ts';
import {topicLearningTitle} from '../../settings/learning-directions.ts';
import {useSettingsAlbum,MaterialEditorContext} from '../../settings/SettingsAlbumContext.tsx';
import type {MaterialDifficulty} from '../../material-difficulty-profile.ts';
import {MATERIAL_DIFFICULTY_LABELS,DIFFICULTY_LABELS,type Difficulty} from '../../settings/difficulty.ts';
export type SettingsSlots={title:string;taskSearch?:ReactNode;headerActions?:ReactNode;headerLeading?:ReactNode;leading?:ReactNode;body?:ReactNode;primary?:ReactNode;material?:ReactNode;exclusions?:ReactNode;task?:ReactNode;rules?:ReactNode;secondary?:ReactNode;appearance?:ReactNode;footer:ReactNode;supplementary?:ReactNode};
export type SettingsClasses={backdrop:string;frame:string;heading:string;actions:string;workspace:string;content:string;columns:string;column:string;notes:string;appearance:string;toggle:string;appearanceScroll:string;expanded:string;footer:string};
export type SettingsLayoutProps=SettingsSlots&{classNames?:SettingsClasses;heading?:ReactNode;contentAs?:'main'|'div'|'aside'|'section';contentClassName?:string;overlay?:ReactNode};
type NodeProps={children?:ReactNode;className?:string;disabled?:boolean;'data-setup-section'?:string;'data-size'?:string;size?:string};
function lockLaunch(nodes:ReactNode,locked:boolean):ReactNode{return Children.map(nodes,n=>{if(!isValidElement<NodeProps>(n))return n;if(n.props['data-size']==='launch'||n.props.size==='launch')return cloneElement(n,{disabled:n.props.disabled||locked});return n.props.children?cloneElement(n,{},lockLaunch(n.props.children,locked)):n})}
function DifficultyField({label,value,onChange}:{label:string;value:Difficulty|null;onChange:(n:Difficulty)=>void}){
 return <fieldset className={'v-difficulty'+(value===null?' is-required':'')} aria-invalid={value===null}><QuantitySlider sliderOnly label={label} value={value??1} min={1} max={6} valueText={value===null?'Выберите уровень':DIFFICULTY_LABELS[value-1]} unselected={value===null} onChange={n=>onChange(n as Difficulty)}/></fieldset>;
}

// The controller survives the settings screen unmount, but not a fresh page navigation.
// Keep its task metadata in the same lifetime; session storage is only for explicit game transfers.
const taskMetadata=new Map<string,{id:string;title:string;labels:string[];topic?:TaskPreset}>();
const gameNames:Record<string,string>={maze:'Лабиринт',memory:'Мемори',sorting:'Сортировка',matching:'Соотнесение',conveyor:'Конвейер',transformations:'Превращения'};
const instructions:Record<string,string>={maze:'Пройди к цели по правилу или стрелкам.',memory:'Открывай карточки и находи пары.',sorting:'Разложи карточки по подходящим группам.',matching:'Подбери к каждому заданию ответ.',conveyor:'Рассмотри карточку и выбери ответ.',transformations:'Рассмотри задание и назови ответ.'};
export function SettingsLayout({title,taskSearch,headerActions,headerLeading,leading,body,primary,secondary,material,task,rules,exclusions,appearance,footer,supplementary,contentAs:Content='div',contentClassName='',overlay}:SettingsLayoutProps){
 const album=useSettingsAlbum(),titleId=useId(),[tab,setTab]=useState<AlbumTab>('material'),[catalog,setCatalog]=useState(()=>!album||!taskMetadata.has(album.game)),[editor,setEditor]=useState<'main'|'additional'|'exclusions'>('main'),[chosen,setChosen]=useState(()=>album?taskMetadata.get(album.game)?.title||'':''),[note,setNote]=useState('');
 const [compact,setCompact]=useState(()=>matchMedia('(max-width:780px)').matches);
 useEffect(()=>{const media=matchMedia('(max-width:780px)'),change=()=>{setCompact(media.matches);if(!media.matches&&(tab==='preview'||tab==='appearance'))setTab('material')};media.addEventListener('change',change);return()=>media.removeEventListener('change',change)},[tab]);
 const [topicContext,setTopicContext]=useState<TaskPreset|undefined>(()=>album?taskMetadata.get(album.game)?.topic:undefined);
 const [step,setStep]=useState<{nodes:CatalogNode[];selected:string[];picked:TaskPreset[];title:string;topicLabels?:string[]}|null>(null),[history,setHistory]=useState<NonNullable<typeof step>[]>([]),[selectedLabels,setSelectedLabels]=useState<string[]>(()=>album?taskMetadata.get(album.game)?.labels||[]:[]),[chosenId,setChosenId]=useState(()=>album?taskMetadata.get(album.game)?.id||'':''),[gameChange,setGameChange]=useState<{game:string;targetId:string|null;compatible:boolean;removed:string[]}|null>(null);
 const search=isValidElement(taskSearch)?taskSearch as ReactElement<ComponentProps<typeof TaskSearch>>:null;
 const words=album?.words||search?.props.words||[];
 const game=album?.game||search?.props.game||'memory',catalogData=useTaskCatalog(game);
 const presets=useMemo(()=>catalogData.data?.presets.filter(search?.props.accept||(()=>true))||[],[catalogData.data,search?.props.accept]);
 const tree=useMemo(()=>catalogData.data?(search?.props.accept?buildTaskCatalog(presets,words):catalogData.data.tree):{id:'',title:catalogData.error||'Загружаем учебные задачи…',children:[] as CatalogNode[]},[catalogData.data,catalogData.error,presets,search?.props.accept,words]);
 const current:NonNullable<typeof step>=step||{nodes:tree.children,selected:[],picked:[],title:tree.title};
 const available=current.nodes.filter(n=>n.preset||n.children.length);
 const multipleTopics=available.some(n=>n.topic);
 const singleChoice=!multipleTopics||available.filter(n=>n.topic).length===1;
 const toggle=(node:CatalogNode)=>{if(singleChoice||!node.topic){advanceCatalog([node]);return;}setStep({...current,selected:current.selected.includes(node.id)?current.selected.filter(id=>id!==node.id):[...current.selected,node.id]})};
 const learning=album?.learning,hasTask=Boolean(chosen||learning&&(learning.selectionMode==='approved'&&learning.approvedWordIds?.length||learning.mode==='lexical'&&learning.categoryPaths?.length||['automation','differentiation','search'].includes(learning.mode)&&learning.sounds.length||['math','reading','exercise','structure'].includes(learning.mode)));
 const requiresLibrary=game==='sorting'||libraryNeededForLearning(learning),requiredMask=libraryMaskForLearning(learning,game),waitingLibrary=hasTask&&requiresLibrary&&!runtimeHasMask(words,requiredMask);
 useEffect(()=>{if(hasTask&&requiresLibrary)requestLibrary(requiredMask)},[hasTask,requiresLibrary,requiredMask]);
 const manualWords=album?.manualSelection||learning?.selectionMode==='approved'&&!!learning.approvedWordIds?.length;const ready=hasTask&&!waitingLibrary&&!album?.materialBusy&&!album?.materialError&&(!album||(manualWords||album.material!==null||!!learning?.materialDifficulty)&&(album.game==='maze'||album.play!==null||!!learning?.gameDifficulty));
 useEffect(()=>{if(album&&chosenId)taskMetadata.set(album.game,{id:chosenId,title:chosen,labels:selectedLabels,topic:topicContext})},[album?.game,chosenId,chosen,selectedLabels,topicContext]);
 const materialSections=material??body??primary,taskSections=task??secondary,ruleSections=rules;
 const openEditor=(next:'main'|'additional'|'exclusions'='main')=>{setTab('material');setCatalog(false);setEditor(next)};
 const choose=(p:TaskPreset)=>{if(game==='sorting'||libraryNeededForLearning(p.learning))requestLibrary(libraryMaskForLearning(p.learning,game));setTopicContext(p.kind==='topic'&&p.learning.mode==='lexical'&&worldTopic(p.id.slice('category:'.length))?p:undefined);search?.props.onPick(structuredClone(p));album?.taskSelected();setChosen(p.title);setChosenId(p.id);setSelectedLabels([]);setNote('');setCatalog(false);setEditor('main');setTab('material')};

 const topicActions=useScopedTopicPresets(topicContext,presets,words,!catalog&&editor==='main');
 const activeTopicAction=topicContext&&topicActions.find(p=>p.learning.exercise?.task===learning?.exercise?.task);
 const taskTitle=chosen||(learning?.mode==='automation'?'Автоматизация звуков':learning?.mode==='reading'?'Чтение':learning?.mode==='lexical'?'Лексическая тема':learning?.mode==='math'?'Математика':learning?.mode==='exercise'?'Учебное задание':learning?.mode==='structure'?'Слоговая структура':'Выберите учебную задачу');
 const advanceCatalog=(nodes=current.nodes.filter(n=>current.selected.includes(n.id)),state=current)=>{if(!nodes.length)return;

 const picked=[...state.picked,...nodes.filter(n=>!n.children.length&&n.preset).map(n=>n.preset!)],children=nodes.flatMap(n=>n.children);
 if(children.length){const next={nodes:children,selected:[],picked,title:sharedTaskTitle(nodes,state.title)};setHistory(h=>[...h,state]);setStep(next);const active=children.filter(n=>n.preset||n.children.length);if(active.length===1)advanceCatalog(active,next);return;}
 const label=picked.length===1&&nodes.length===1?nodes[0].title:sharedTaskTitle(picked.map(p=>({id:presetPath(p).join('/'),title:p.title,children:[]})),current.title),preset=combineTaskPresets(picked,label);
 if(preset){choose(preset);setChosen(label);setSelectedLabels(state.topicLabels||picked.map(p=>p.title));return;}
 setHistory(h=>[...h,current]);setStep({nodes:picked.map(p=>({id:p.id,title:p.title,preset:p,children:[],picture:current.nodes.find(n=>n.preset?.id===p.id)?.picture||tree.picture})),selected:[],picked:[],title:'Выберите учебную задачу'});
 };
 const selectAllTopics=()=>{const found:TaskPreset[]=[];const visit=(nodes:CatalogNode[])=>nodes.forEach(n=>{if(isDefaultOffTopic(n.id))return;if(n.preset)found.push(n.preset);else visit(n.children)});visit(current.nodes.filter(n=>n.topic));const unique=[...new Map(found.map(p=>[p.id,p])).values()];if(!unique.length)return;const label=sharedTaskTitle(unique.map(p=>({id:presetPath(p).join('/'),title:p.title,children:[]})),current.title),preset=combineTaskPresets(unique,label);if(preset){choose({...preset,title:label});setChosen(label);setSelectedLabels(unique.map(p=>p.title));}};
 useEffect(()=>{const raw=sessionStorage.getItem('zg-settings-task-transfer');if(!raw||!search||!album||!catalogData.data)return;sessionStorage.removeItem('zg-settings-task-transfer');try{const data=JSON.parse(raw) as {game?:string;id:string;learning:TaskPreset['learning'];filters:TaskPreset['filters'];material:MaterialDifficulty|null;play:Difficulty|null;title?:string;labels?:string[]};if(data.game&&data.game!==album.game)return;const preset=presets.find(p=>p.id===data.id);if(!preset){setCatalog(true);if(data.play)album.choosePlay(data.play);setNote('Для этой игры выберите совместимую учебную задачу.');return;}search.props.onPick({...preset,learning:data.learning,filters:data.filters});album.taskSelected();setChosen(data.title||preset.title);setChosenId(preset.id);setSelectedLabels(data.labels||[]);setCatalog(false);setNote('Учебная задача сохранена при смене игры.');if(data.material)album.chooseMaterial(data.material);if(data.play)album.choosePlay(data.play);}catch{setNote('Выберите учебную задачу для этой игры.');}},[Boolean(search),Boolean(album),Boolean(catalogData.data)]);
 const finishGameChange=(change:NonNullable<typeof gameChange>)=>{if(album)sessionStorage.setItem('zg-settings-task-transfer',JSON.stringify({game:change.game,id:change.targetId||'',title:change.compatible?chosen:'',labels:change.compatible?selectedLabels:[],learning:change.compatible?learning:{mode:'any',sounds:[],rules:{},preferShared:false},filters:change.compatible?album.filters:{},material:change.compatible?album.material:null,play:album.play}));const url=new URL(location.href);url.searchParams.set('game',change.game);location.assign(url)};
 const changeGame=async(game:string)=>{if(game===album?.game)return;let candidates:TaskPreset[];try{candidates=(await loadTaskCatalog(game as Mechanic)).presets}catch{setNote('Не удалось загрузить задачи выбранной игры. Повторите попытку.');return}const target=candidates.find(p=>p.id===chosenId)||candidates.find(p=>p.learning.mode===learning?.mode&&p.learning.mode!=='exercise'&&(p.learning.mode!=='lexical'||p.learning.categoryPaths?.some(t=>learning?.categoryPaths?.includes(t))))||null,compatible=!hasTask||!!target,removed:string[]=[];if(hasTask&&!target){removed.push('Учебная задача: '+taskTitle);if(selectedLabels.length)removed.push('Подтемы: '+selectedLabels.join(', '));if(learning?.sounds.length)removed.push('Звуки: '+learning.sounds.map(s=>s.toUpperCase()).join(', '));const positions=[...new Set((learning?.sounds||[]).flatMap(s=>learning?.rules?.[s]?.positions||[]))];if(positions.length)removed.push('Позиции звуков: '+positions.join(', '));if(album&&album.filters.types.length<15)removed.push('Слоговые типы: '+album.filters.types.join(', '));if(learning?.excludedSounds?.length)removed.push('Исключённые звуки: '+learning.excludedSounds.join(', '));if(learning?.categoryPaths?.length)removed.push('Тематические ограничения: '+learning.categoryPaths.map(p=>p.split('/').at(-1)).join(', '));}const change={game,targetId:target?.id||null,compatible,removed};if(removed.length)setGameChange(change);else finishGameChange(change)};

 const finishMissing=()=>{if(!hasTask){setTab('material');setCatalog(true);return;}if(compact)setTab('preview');requestAnimationFrame(()=>document.querySelector<HTMLInputElement>(!manualWords&&album?.material===null?'input[aria-label="Сложность материала"]':'input[aria-label="Сложность игры"]')?.focus())};
 const lesson=(<div className="v-lesson-details">
      <div className="v-lesson-scroll">
      <label className="v-game-switch">Игра<SelectControl icon="match" aria-label="Игра" value={album?.game||'memory'} onChange={e=>changeGame(e.target.value)}>{Object.entries(gameNames).map(([id,label])=><option key={id} value={id}>{label}</option>)}</SelectControl></label>
      <Button tone="quiet" type="button" className="v-lesson-task" onClick={()=>{setTab('material');setStep(null);setHistory([]);setCatalog(true)}}><small>Учебная задача</small><strong>{taskTitle}</strong>{selectedLabels.length>0&&<span className="v-selected-subtopics">{selectedLabels.join(' · ')}</span>}</Button>
      {album&&<>{!manualWords&&<fieldset className="v-difficulty" style={{position:"relative"}}>{album.materialFallback&&<div role="status" className="v-material-difficulty-notice" style={{position:"absolute",bottom:"100%",left:0,right:0,zIndex:10,padding:"8px 10px",borderRadius:8,background:"#fff4d8",color:"#594516",fontSize:12,boxShadow:"0 2px 8px #0002",pointerEvents:"none"}}>Из-за недостатка материала добавлены слова более высокой сложности</div>}<QuantitySlider sliderOnly label="Сложность материала" value={album.material} min={1} max={6} valueText={MATERIAL_DIFFICULTY_LABELS[album.material-1]} onChange={n=>album.chooseMaterial(n as MaterialDifficulty)}/></fieldset>}<DifficultyField label="Сложность игры" value={album.play} onChange={album.choosePlay}/></>}
      <section className="v-lesson-parameters"><h3>Основные параметры</h3>
       {!!learning?.sounds.length&&<Button tone="quiet" type="button" onClick={()=>openEditor()}>Звуки: {learning.sounds.map(s=>s.toUpperCase()).join(', ')} ›</Button>}
       {!!learning?.sounds.length&&<Button tone="quiet" type="button" onClick={()=>openEditor()}>Позиция звука: {new Set(learning.sounds.flatMap(s=>learning.rules[s]?.positions||[])).size>=5?'Все позиции':[...new Set(learning.sounds.flatMap(s=>learning.rules[s]?.positions||[]))].join(', ')||'любая'} ›</Button>}
       {album&&album.filters.types.length<14&&<Button tone="quiet" type="button" onClick={()=>openEditor()}>Слоговые типы: {album.filters.types.join(', ')||'не выбраны'} ›</Button>}
       {!!album?.filters.topic&&<Button tone="quiet" type="button" onClick={()=>openEditor()}>Тема материала: {album.filters.topic} ›</Button>}
       {!!album?.filters.subcategory&&<Button tone="quiet" type="button" onClick={()=>openEditor()}>Подтема материала: {album.filters.subcategory} ›</Button>}
       {!!album?.filters.position&&<Button tone="quiet" type="button" onClick={()=>openEditor()}>Позиция в слове: {album.filters.position} ›</Button>}
       {album?.filters.noOpposition&&<Button tone="quiet" type="button" onClick={()=>openEditor()}>Без чередования ›</Button>}
       {!!learning?.excludedSounds?.length&&<Button tone="quiet" type="button" onClick={()=>openEditor('exclusions')}>Исключения: {learning.excludedSounds.join(', ')} ›</Button>}
       {album&&<Button tone="quiet" type="button" onClick={()=>setTab('task')}>Количество: {album.quantity} ›</Button>}
      </section>
      </div>
      <section className="v-lesson-instruction"><h3>Задание</h3><p>{instructions[album?.game||'memory']}</p></section>
      <Button tone="quiet" type="button" className="v-lesson-status" onClick={()=>setTab('rules')}><span className={album?.lives?'is-on':'is-off'}>♥ {album?.lives?album.lifeCount:'выкл.'}</span><span className={album?.timed?'is-on':'is-off'}>◷ {album?.timed?Math.floor(album.seconds/60)+':'+String(album.seconds%60).padStart(2,'0'):'выкл.'}</span></Button>
     </div>);
 return <div className="v-settings-backdrop">
  <section className="v-settings v-settings-album" role="dialog" aria-modal="true" aria-labelledby={titleId} data-settings-game={album?.game}>
   <header className="v-settings-heading"><div className="v-settings-heading-start"><div id={titleId} className="v-settings-label"><SettingsTitle title="Настройки"/></div>{headerLeading}</div><div className="v-action-row">{headerActions}<IconButton size="heading" label="Полный экран" icon="Sight" onClick={()=>{if(document.fullscreenElement)void document.exitFullscreen();else void document.documentElement.requestFullscreen().catch(()=>setNote('Полный экран недоступен'))}}/></div></header>
   <div className="v-settings-workspace">
    {!compact&&<aside className="v-lesson-card v-surface--panel" aria-label="Карточка занятия">{lesson}</aside>}
    <div className="v-album-editor">
     <AlbumTabs value={tab} onChange={setTab} compact={compact} id={titleId}/>
     <div className="v-album-page v-surface--panel">
     <Content id={titleId+'-page'} className={'v-settings-scroll '+contentClassName} role="tabpanel" aria-labelledby={titleId+'-'+tab}>
      <div className="v-settings-body" onClickCapture={e=>{const node=(e.target as HTMLElement).closest('.v-quantity');if(node&&tab==='task'&&!node.querySelector('label')?.textContent?.includes('раунд'))album?.markManualGame('quantity')}} onChangeCapture={e=>{const node=e.target as HTMLElement;if(tab==='task'&&node.closest('.v-quantity')&&!node.closest('.v-quantity')?.querySelector('label')?.textContent?.includes('раунд'))album?.markManualGame('quantity');if(tab==='rules'&&node.closest('label')?.textContent?.includes('Скорость конвейера'))album?.markManualGame('speed')}}>
       {tab==='material'&&<>
        <div className="v-album-page-heading"><h2>{catalog?current.title:editor==='main'?'Учебная задача':editor==='additional'?'Дополнительные условия':'Исключения'}</h2>{search&&cloneElement(search,{onPick:choose,presets})}</div>
        {catalog?<section className="v-task-catalog" aria-label="Выбор учебной задачи">
         {history.length>0&&<nav className="v-task-path" aria-label="Путь учебных задач"><div className="v-task-breadcrumbs"><Button tone="quiet" onClick={()=>{setStep(null);setHistory([])}}>Все задачи</Button>{history.slice(1).map((h,i)=><Button tone="quiet" key={i} onClick={()=>{setStep(h);setHistory(history.slice(0,i+1))}}>{h.title}</Button>)}</div>{multipleTopics&&<Button tone="secondary" className="v-select-all-topics" onClick={selectAllTopics}>Выбрать всё</Button>}</nav>}
         <TaskTiles nodes={current.nodes} selected={current.selected} onToggle={toggle}/>
         {!!current.selected.length&&<p className="v-topic-selection" role="status">{current.nodes.filter(n=>current.selected.includes(n.id)).map(n=>n.title).join(' · ')}</p>}
        </section>:<>
         <nav className="v-album-subnav"><Button tone="quiet" type="button" onClick={()=>editor==='main'?setCatalog(true):setEditor('main')}>‹ {editor==='main'?'К выбору задачи':'К параметрам материала'}</Button></nav>
         {editor==='main'&&topicContext&&<label>Задача по теме<SelectControl aria-label="Задача по теме" value={activeTopicAction?.id||'overview'} onChange={e=>{const p=e.target.value==='overview'?topicContext:topicActions.find(x=>x.id===e.target.value);if(!p)return;search?.props.onPick(structuredClone(p));album?.taskSelected();setChosen(e.target.value==='overview'?topicContext.title:topicContext.title+' · '+p.title);setChosenId(p.id);}}><option value="overview">{topicLearningTitle}</option>{topicActions.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</SelectControl></label>}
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
     <footer className="v-settings-footer" onClickCapture={e=>{const label=(e.target as HTMLElement).closest("button")?.getAttribute("aria-label");if(label?.includes("вручную")||label?.includes("Выбрать слова"))requestLibrary(requiredMask)}}>{lockLaunch(footer,!ready)}{(catalog||!ready)&&<Button tone="primary" size="launch" className="v-album-next" disabled={catalog&&!current.selected.length} onClick={()=>catalog?advanceCatalog():finishMissing()}>Далее</Button>}</footer>
     <div className="v-album-notice" role="status">{waitingLibrary?"Загружаем материал выбранной задачи…":album?.materialError||(hasTask&&album?.materialBusy?"Подбираем материал…":note)}</div>
     </div>
    </div>
    {appearance&&!compact&&<aside className="v-settings-appearance v-surface--panel" aria-label="Оформление игры"><div className="v-appearance-scroll">{appearance}</div></aside>}
   </div>
  </section>{overlay}{gameChange&&<div className="v-settings-confirm-backdrop"><section className="v-settings-confirm v-surface--panel" role="dialog" aria-modal="true" aria-labelledby={titleId+'-game-change'}><h2 id={titleId+'-game-change'}>При смене игры будут удалены настройки</h2><ul>{gameChange.removed.map((item,i)=><li key={i}>{item}</li>)}</ul><p>Совместимая учебная задача и выбранные уровни сложности сохранятся.</p><div className="v-settings-confirm-actions"><Button tone="quiet" onClick={()=>setGameChange(null)}>Назад</Button><Button tone="primary" onClick={()=>finishGameChange(gameChange)}>ОК</Button></div></section></div>}
 </div>;
}

