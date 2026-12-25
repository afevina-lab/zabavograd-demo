import {isCatalogTask} from '../../settings/task-catalog.ts';
import {languages,type Language} from '../../settings/attributes.ts';
import {supported,objectiveId,describe,section,subtaskLabel,subtaskGroup} from '../../settings/pedagogy.ts';
import {HoverPanel} from './HoverPanel.tsx';
import {RestorePrompt} from '../../gamePreferences.tsx';
import {catalogFor,sceneNames} from '../../settings/sceneTasks.ts';
import {useSetting} from '../../gamePreferences.tsx';
import {SavedPickerContext} from '../../settings/SettingsAlbumContext.tsx';
import {Children,cloneElement,isValidElement,useEffect,useId,useRef,useMemo,useState,type ComponentProps,type ReactElement,type ReactNode} from 'react';
import {SettingsTitle,PanelTitle} from './SettingsTitle.tsx';
import {QuantitySlider} from '../../QuantitySlider.tsx';
import {SelectControl} from '../../design-system/SelectControl.tsx';
import {Button,IconButton} from '../primitives/Buttons.tsx';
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
import {buildTaskCatalog,combineTaskPresets,sharedTaskTitle,presetPath,transferTaskPreset,type CatalogNode} from '../../settings/task-catalog.ts';
import {isDefaultOffTopic} from '../../settings/topic-navigation.ts';
import {topicLearningTitle} from '../../settings/learning-directions.ts';
import {useSettingsAlbum,ConditionContext} from '../../settings/SettingsAlbumContext.tsx';
import type {MaterialDifficulty} from '../../material-difficulty-profile.ts';
import {MATERIAL_DIFFICULTY_LABELS,DIFFICULTY_LABELS,type Difficulty} from '../../settings/difficulty.ts';
export type SettingsSlots={title:string;conditionTarget?:ReactNode;materialLearning?:TaskPreset['learning'];clearTask?:()=>void;sample?:ReactNode;taskSearch?:ReactNode;headerActions?:ReactNode;headerLeading?:ReactNode;leading?:ReactNode;body?:ReactNode;primary?:ReactNode;material?:ReactNode;exclusions?:ReactNode;task?:ReactNode;rules?:ReactNode;secondary?:ReactNode;appearance?:ReactNode;footer:ReactNode;supplementary?:ReactNode};
export type SettingsClasses={backdrop:string;frame:string;heading:string;actions:string;workspace:string;content:string;columns:string;column:string;notes:string;appearance:string;toggle:string;appearanceScroll:string;expanded:string;footer:string};
export type SettingsLayoutProps=SettingsSlots&{classNames?:SettingsClasses;heading?:ReactNode;contentAs?:'main'|'div'|'aside'|'section';contentClassName?:string;overlay?:ReactNode};
type NodeProps={children?:ReactNode;className?:string;disabled?:boolean;'data-setup-section'?:string;'data-size'?:string;size?:string};
function lockLaunch(nodes:ReactNode,locked:boolean):ReactNode{return Children.map(nodes,n=>{if(!isValidElement<NodeProps>(n))return n;if(n.props['data-size']==='launch'||n.props.size==='launch')return cloneElement(n,{disabled:n.props.disabled||locked});return n.props.children?cloneElement(n,{},lockLaunch(n.props.children,locked)):n})}
function DifficultyField({label,value,onChange}:{label:string;value:Difficulty|null;onChange:(n:Difficulty)=>void}){
 return <fieldset className={'v-difficulty'+(value===null?' is-required':'')} aria-invalid={value===null}><QuantitySlider sliderOnly label={label} value={value??1} min={1} max={6} valueText={value===null?'Выберите уровень':DIFFICULTY_LABELS[value-1]} unselected={value===null} onChange={n=>onChange(n as Difficulty)}/></fieldset>;
}

// The controller survives the settings screen unmount, but not a fresh page navigation.
// Keep its task metadata in the same lifetime; session storage is only for explicit game transfers.
const taskMetadata=new Map<string,{id:string;title:string;labels:string[];parts:TaskPreset[];topic?:TaskPreset}>();
const gameNames:Record<string,string>={...sceneNames,maze:'Лабиринт',memory:'Мемори',sorting:'Сортировка',matching:'Соотнесение',conveyor:'Конвейер',transformations:'Превращения'};
export function SettingsLayout({title,conditionTarget,materialLearning,clearTask,sample,taskSearch,headerActions,headerLeading,leading,body,primary,secondary,material,task,rules,exclusions,appearance,footer,supplementary,contentAs:Content='div',contentClassName='',overlay}:SettingsLayoutProps){
 const [supportsSaved,setSupportsSaved]=useState(false),[savedOpen,setSavedOpen]=useState(false);
 const album=useSettingsAlbum(),route=album?.route??album?.game??'sudoku',titleId=useId(),[catalog,setCatalog]=useState(false),[parts,setParts]=useSetting<TaskPreset[]>('parts',()=>taskMetadata.get(route)?.parts||[]),[chosen,setChosen]=useSetting('chosen',()=>taskMetadata.get(route)?.title||''),[note,setNote]=useState('');
 const [topicContext,setTopicContext]=useSetting<TaskPreset|undefined>('topicContext',()=>album?taskMetadata.get(route)?.topic:undefined);
 const [step,setStep]=useState<{nodes:CatalogNode[];selected:string[];picked:TaskPreset[];title:string;anchor?:string;topicLabels?:string[]}|null>(null),[history,setHistory]=useState<NonNullable<typeof step>[]>([]),[selectedLabels,setSelectedLabels]=useSetting<string[]>('selectedLabels',()=>album?taskMetadata.get(route)?.labels||[]:[]),[chosenId,setChosenId]=useSetting('chosenId',()=>taskMetadata.get(route)?.id||''),[gameChange,setGameChange]=useState<{game:string;targetId:string|null;compatible:boolean;removed:string[]}|null>(null);
 const search=isValidElement(taskSearch)?taskSearch as ReactElement<ComponentProps<typeof TaskSearch>>:null;
 const words=album?.words||search?.props.words||[];
 const game=album?.game||search?.props.game||'memory',catalogData=useTaskCatalog(game);
 const presets=useMemo(()=>catalogData.data?.presets.filter(p=>isCatalogTask(p)&&supported(route,p)&&(!search?.props.accept||search.props.accept(p)))||[],[catalogData.data,search?.props.accept,route]);
 const searchPresets=useMemo(()=>{
  // Sound shortcuts preselect the sound. The level is still edited with the same checkboxes.
  const shortcuts=catalogData.data?.presets.filter(p=>p.kind==='phonetic'&&p.learning.contentKinds?.includes('words')&&supported(route,p)&&(!search?.props.accept||search.props.accept(p)))||[];
  return [...presets,...shortcuts.map(p=>({...p,title:p.title.replace(/ в словах$/,'')}))];
 },[catalogData.data,presets,route,search?.props.accept]);
 const [ruleHost,setRuleHost]=useState<HTMLDivElement|null>(null);
 const [condition,setCondition]=useState<((p:TaskPreset)=>void)|null>(null);
 const rawTree=useMemo(()=>catalogData.data?(search?.props.accept?buildTaskCatalog(presets,words,game):catalogData.data.tree):{id:'',title:catalogData.error||'Загружаем учебные задачи…',children:[] as CatalogNode[]},[catalogData.data,catalogData.error,presets,search?.props.accept,words,game]);
 const tree=useMemo(()=>{
  function playable(node:CatalogNode):CatalogNode{
   const children=node.children.filter(n=>route!=='odd'||n.title!=='Называние по теме').map(playable).filter(child=>child.preset||child.children.length);
   const preset=node.preset&&supported(route,node.preset)?node.preset:undefined;
   return {...node,preset,children};
  }
  function compact(node:CatalogNode):CatalogNode{
   const children=node.children.map(compact);
   const options=children.flatMap(child=>child.preset&&!child.children.length?[child.preset]:[]);
   if(!node.preset&&options.length&&options.length===children.length&&options.every(p=>section(p)===node.title||
     node.title==='Звуковой анализ'&&section(p)==='Фонематические процессы')){
    const preset=options.find(p=>p.id==='setup:arithmetic'||p.id==='setup:automation'||p.id==='setup:differentiation')||options[0];
    return {...node,preset,children:[]};
   }
   if(node.title==='Звуковой анализ'){
    const all=(n:CatalogNode):TaskPreset[]=>n.preset?[n.preset]:n.children.flatMap(all);
    const list=all(node);
    if(list.length&&list.every(p=>section(p)==='Фонематические процессы'))return {...node,title:'Фонематические процессы',preset:list[0],children:[]};
   }
   return {...node,children};
  }
  return compact(playable(rawTree));
 },[rawTree,route]);
 const conditionNodes=useMemo(()=>{
  function compatible(nodes:CatalogNode[]):CatalogNode[]{
   return nodes.flatMap(node=>{
    const children=compatible(node.children);
    const preset=node.preset&&!['exercise','math','any'].includes(node.preset.learning.mode)?node.preset:undefined;
    return children.length||preset?[{...node,preset,children}]:[];
   });
  }
  return compatible(tree.children);
 },[tree]);
 const current:NonNullable<typeof step>=step||{nodes:condition?conditionNodes:tree.children,selected:[],picked:[],title:tree.title};
 const available=current.nodes.filter(n=>n.preset||n.children.length);
 const multipleTopics=available.some(n=>n.topic);
 const singleChoice=!multipleTopics||available.filter(n=>n.topic).length===1;
 const toggle=(node:CatalogNode)=>{if(singleChoice||!node.topic){advanceCatalog([node]);return;}setStep({...current,selected:current.selected.includes(node.id)?current.selected.filter(id=>id!==node.id):[...current.selected,node.id]})};
 const learning=materialLearning??album?.learning,hasTask=Boolean(chosen||learning&&(learning.selectionMode==='approved'&&learning.approvedWordIds?.length||learning.mode==='lexical'&&learning.categoryPaths?.length||['automation','differentiation','search'].includes(learning.mode)&&learning.sounds.length||['math','reading','exercise','structure'].includes(learning.mode)));
 const requiresLibrary=game==='sorting'||libraryNeededForLearning(learning),requiredMask=libraryMaskForLearning(learning,game),waitingLibrary=hasTask&&requiresLibrary&&!runtimeHasMask(words,requiredMask);
 useEffect(()=>{if(hasTask&&requiresLibrary)requestLibrary(requiredMask)},[hasTask,requiresLibrary,requiredMask]);
 const manualWords=album?.manualSelection||learning?.selectionMode==='approved'&&!!learning.approvedWordIds?.length;const ready=album?.standalone||hasTask&&!waitingLibrary&&!album?.materialBusy&&!album?.materialError&&(!album||(manualWords||album.material!==null||!!learning?.materialDifficulty)&&(album.game==='maze'||album.play!==null||!!learning?.gameDifficulty));
 useEffect(()=>{if(chosenId)taskMetadata.set(route,{id:chosenId,title:chosen,labels:selectedLabels,parts,topic:topicContext})},[album?.game,chosenId,chosen,selectedLabels,topicContext,parts]);
 const materialSections=material??body??primary,taskSections=task??secondary,ruleSections=rules;
 const choose=(p:TaskPreset,list=[p])=>{setCondition(null);setParts(list);setStep(null);setHistory([]);if(game==='sorting'||libraryNeededForLearning(p.learning))requestLibrary(libraryMaskForLearning(p.learning,game));setTopicContext(p.kind==='topic'&&p.learning.mode==='lexical'?p:undefined);search?.props.onPick(structuredClone(p));album?.taskSelected();setChosen(p.title);setChosenId(p.id);setSelectedLabels([]);setNote('');setCatalog(false);};

 const scoped=useScopedTopicPresets(topicContext,presets,words,!catalog);
 const topicActions=topicContext?.learning.namingLanguage?[]:scoped.filter(p=>supported(route,p,album?.arrowRoute)&&p.count>0);
 const currentGoal=hasTask&&learning?album?.odd?.sound&&!album.odd.figures?{goal:album.odd.rules.find(r=>r.id===album.odd?.sound)?.label||(album.odd.sound.includes('-')?'Дифференциация звуков':'Наличие звука'),method:'Исключить одно слово по звуковому условию',secondary:['Фонематическое сравнение','Избирательное внимание']}:describe(objectiveId(learning,chosenId),route,learning.mode==='exercise'?learning.exercise:undefined,album?.arrowRoute,album?.conveyorCheck):null;
 const basePreset=presets.find(p=>p.id===chosenId);
 const group=basePreset&&section(basePreset);
 const variants=topicContext?topicActions:route==='odd'?[]:group?presets.filter(p=>section(p)===group&&supported(route,p,album?.arrowRoute)):[];
 const grouped=new Map<string,TaskPreset[]>();
 for(const variant of variants){
  const key=subtaskGroup(variant);
  grouped.set(key,[...(grouped.get(key)||[]),variant]);
 }
 const odd=album?.odd;
 const switchSubtask=(id:string)=>{
  if(topicContext&&id.startsWith('lang:')){
   const p={...topicContext,learning:{...topicContext.learning,namingLanguage:id.slice(5) as Language}};
   requestLibrary(libraryMaskForLearning(p.learning,game));search?.props.onPick(structuredClone(p));album?.taskSelected();setChosenId(p.id);return;
  }
  if(odd){odd.select(id==='overview'?'':id);return}
  const p=id==='overview'?topicContext:variants.find(x=>x.id===id);
  if(!p)return;
  if(!topicContext){
   choose(p);
   setChosen(group||p.title);
   return;
  }
  requestLibrary(libraryMaskForLearning(p.learning,game));
  search?.props.onPick(structuredClone(p));album?.taskSelected();setChosen(topicContext.title);setChosenId(p.id);
 };
 const taskTitle=chosen||(learning?.mode==='automation'?'Автоматизация звуков':learning?.mode==='reading'?'Чтение':learning?.mode==='lexical'?'Лексическая тема':learning?.mode==='math'?'Математика':learning?.mode==='exercise'?'Учебное задание':learning?.mode==='structure'?'Слоговая структура':'Выберите учебную задачу');
 const advanceCatalog=(nodes=current.nodes.filter(n=>current.selected.includes(n.id)),state=current)=>{if(!nodes.length)return;

 const picked=[...state.picked,...nodes.filter(n=>!n.children.length&&n.preset).map(n=>n.preset!)],children=nodes.flatMap(n=>n.children);
 if(children.length){const next={nodes:children,selected:[],picked,title:sharedTaskTitle(nodes,state.title)};setHistory(h=>[...h,{...state,anchor:nodes[0].id}]);setStep(next);const active=children.filter(n=>n.preset||n.children.length);if(children.length===1&&active.length===1&&active[0].topic)advanceCatalog(active,next);return;}
 const label=picked.length===1&&nodes.length===1?nodes[0].title:sharedTaskTitle(picked.map(p=>({id:presetPath(p).join('/'),title:p.title,children:[]})),current.title),preset=combineTaskPresets(picked,label);
 if(preset&&condition){condition(structuredClone(preset));dismiss();requestLibrary();return;}
 if(preset){choose(preset,picked);setChosen(label);setSelectedLabels(state.topicLabels||picked.map(p=>p.title));return;}
 setHistory(h=>[...h,current]);setStep({nodes:picked.map(p=>({id:p.id,title:p.title,preset:p,children:[],picture:current.nodes.find(n=>n.preset?.id===p.id)?.picture||tree.picture})),selected:[],picked:[],title:'Выберите учебную задачу'});
 };
 const selectAllTopics=()=>{const found:TaskPreset[]=[];const visit=(nodes:CatalogNode[])=>nodes.forEach(n=>{if(isDefaultOffTopic(n.id))return;if(n.preset)found.push(n.preset);else visit(n.children)});visit(current.nodes.filter(n=>n.topic));const unique=[...new Map(found.map(p=>[p.id,p])).values()];if(!unique.length)return;const label=sharedTaskTitle(unique.map(p=>({id:presetPath(p).join('/'),title:p.title,children:[]})),current.title),preset=combineTaskPresets(unique,label);if(preset&&condition){condition({...structuredClone(preset),title:label});dismiss();requestLibrary();return;}if(preset){choose({...preset,title:label},unique);setChosen(label);setSelectedLabels(unique.map(p=>p.title));}};
 useEffect(()=>{const raw=sessionStorage.getItem('zg-settings-task-transfer');if(!raw||!search||!album||!catalogData.data)return;sessionStorage.removeItem('zg-settings-task-transfer');try{const data=JSON.parse(raw) as {game?:string;id:string;learning:TaskPreset['learning'];filters:TaskPreset['filters'];material:MaterialDifficulty|null;play:Difficulty|null;title?:string;labels?:string[]};if(data.game&&data.game!==route)return;const preset=presets.find(p=>p.id===data.id);if(!preset){setCatalog(true);if(data.play)album.choosePlay(data.play);setNote('');return;}const transferred=transferTaskPreset(preset,data.learning,data.filters);setTopicContext(transferred.kind==='topic'&&transferred.learning.mode==='lexical'?transferred:undefined);search.props.onPick(transferred);album.taskSelected();setChosen(data.title||preset.title);setChosenId(preset.id);setParts([preset]);setSelectedLabels(data.labels||[]);setCatalog(false);setNote('');if(data.material)album.chooseMaterial(data.material);if(data.play)album.choosePlay(data.play);}catch{setNote('');}},[Boolean(search),Boolean(album),Boolean(catalogData.data)]);
 const finishGameChange=(change:NonNullable<typeof gameChange>)=>{if(album)sessionStorage.setItem('zg-settings-task-transfer',JSON.stringify({game:change.game,id:change.targetId||'',title:change.compatible?chosen:'',labels:change.compatible?selectedLabels:[],learning:change.compatible?learning:{mode:'any',sounds:[],rules:{},preferShared:false},filters:change.compatible?album.filters:{},material:change.compatible?album.material:null,play:album.play}));const url=new URL(location.href);url.searchParams.set('game',change.game);location.assign(url)};
 const changeGame=async(game:string)=>{if(game===route)return;let candidates:TaskPreset[];try{candidates=(await loadTaskCatalog(catalogFor(game))).presets.filter(p=>isCatalogTask(p)&&supported(game,p))}catch{setNote('Не удалось загрузить задачи выбранной игры. Повторите попытку.');return}const target=candidates.find(p=>p.id===chosenId)||candidates.find(p=>p.learning.mode==='exercise'&&p.learning.exercise?.task===learning?.exercise?.task&&learning?.mode==='exercise')||candidates.find(p=>p.learning.mode===learning?.mode&&p.learning.mode!=='exercise'&&(p.learning.mode!=='lexical'||p.learning.categoryPaths?.some(t=>learning?.categoryPaths?.includes(t))))||null,compatible=!hasTask||!!target,removed:string[]=[];if(hasTask&&!target){removed.push('Учебная задача: '+taskTitle);if(selectedLabels.length)removed.push('Подтемы: '+selectedLabels.join(', '));if(learning?.sounds.length)removed.push('Звуки: '+learning.sounds.map(s=>s.toUpperCase()).join(', '));const positions=[...new Set((learning?.sounds||[]).flatMap(s=>learning?.rules?.[s]?.positions||[]))];if(positions.length)removed.push('Позиции звуков: '+positions.join(', '));if(album&&album.filters.types.length<15)removed.push('Слоговые типы: '+album.filters.types.join(', '));if(learning?.excludedSounds?.length)removed.push('Исключённые звуки: '+learning.excludedSounds.join(', '));if(learning?.categoryPaths?.length)removed.push('Тематические ограничения: '+learning.categoryPaths.map(p=>p.split('/').at(-1)).join(', '));}const change={game,targetId:target?.id||null,compatible,removed};if(removed.length)setGameChange(change);else finishGameChange(change)};

 const trigger=useRef<HTMLButtonElement>(null),closeTimer=useRef(0);
 const cancelClose=()=>clearTimeout(closeTimer.current);
 const dismiss=()=>{cancelClose();setCatalog(false);if(condition){setCondition(null);setHistory([]);setStep(null)}};
 const openCondition=(apply:(p:TaskPreset)=>void,branch?:string)=>{
  const node=conditionNodes.find(n=>n.id===branch);
  setCondition(()=>apply);
  setHistory(node?[{nodes:conditionNodes,selected:[],picked:[],title:tree.title,anchor:node.id}]:[]);
  setStep(node?{nodes:node.children,selected:[],picked:[],title:node.title}:null);
  requestLibrary();open();
 };
 const open=()=>{
  cancelClose();
  const button=trigger.current,frame=button?.closest<HTMLElement>('.v-settings');
  if(button&&frame)frame.style.setProperty('--catalog-left',button.getBoundingClientRect().right-frame.getBoundingClientRect().left+'px');
  setCatalog(true)
 };
 useEffect(()=>{
  if(!catalog)return;
  const dialog=document.querySelector<HTMLElement>('.v-task-catalog');
  if(!matchMedia('(hover:hover) and (pointer:fine)').matches||document.activeElement===trigger.current)dialog?.querySelector<HTMLButtonElement>('.v-task-path button')?.focus();
  const outside=(e:PointerEvent)=>{if(!dialog?.contains(e.target as Node)&&!trigger.current?.contains(e.target as Node))dismiss()};
  document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside)
 },[catalog]);
 const leave=({pointerType}:{pointerType:string})=>{
  if(condition||pointerType!=='mouse'||innerWidth<=780)return;
  cancelClose();closeTimer.current=window.setTimeout(dismiss,260);
 };
 useEffect(()=>()=>{clearTimeout(closeTimer.current);},[]);
 const goBack=(i:number)=>{if(!history[i])return;setStep(history[i]);setHistory(history.slice(0,i))};
 const rootTitle=useMemo(()=>{
  const preset=parts[0];
  if(!preset)return taskTitle;
  const contains=(node:CatalogNode):boolean=>node.preset?.id===preset.id&&node.title===chosen||node.children.some(contains);
  return tree.children.find(contains)?.title||presetPath(preset)[0];
 },[parts,chosen,tree,taskTitle]);
 const remove=(index:number)=>{
  const left=parts.filter((_,i)=>i!==index);
  if(!left.length){
   clearTask?.();taskMetadata.delete(route);
   setChosen('');setChosenId('');setParts([]);setTopicContext(undefined);setSelectedLabels([]);
   setStep(null);setHistory([]);setNote('');return
  }
  const label=left.length===1?left[0].title:sharedTaskTitle(left.map(p=>({id:presetPath(p).join('/'),title:p.title,children:[]})),chosen);
  const preset=combineTaskPresets(left,label);
  if(preset){choose(preset,left);setSelectedLabels(left.map(p=>p.title))}
 };
 const mark=(node:HTMLElement)=>{if(node.closest('.v-conveyor-speed')){album?.markManualGame('speed');return}const q=node.closest('.v-quantity');if(q&&!q.querySelector('label')?.textContent?.includes('раунд'))album?.markManualGame('quantity')};
 const finishSaved=(name?:string)=>{
  setSavedOpen(false);trigger.current?.focus();
  if(!name)return;
  requestLibrary();
  setParts([]);setTopicContext(undefined);setSelectedLabels([]);setStep(null);setHistory([]);
  setChosen(name);setChosenId('saved:'+name);setNote('');
 };
 const materialScale=album&&(!manualWords||route==='eye')&&!(route==='domino'&&album.standalone)&&<fieldset className="v-difficulty">{album.materialFallback&&<div role="status" className="v-material-difficulty-notice">Из-за недостатка материала добавлены слова более высокой сложности</div>}{manualWords&&route==='eye'&&<small>Для автоподбора. Выбранные вручную слова сохранятся.</small>}<QuantitySlider sliderOnly label="Сложность материала" value={album.material} min={1} max={6} valueText={MATERIAL_DIFFICULTY_LABELS[album.material-1]} onChange={n=>album.chooseMaterial(n as MaterialDifficulty)}/></fieldset>;
 return <div className="v-settings-backdrop" onKeyDown={e=>{if(e.key==='Escape'&&catalog){dismiss();trigger.current?.focus()}}}>
 <section className="v-settings" role="dialog" aria-modal="true" aria-labelledby={titleId} data-settings-game={route}>
 <RestorePrompt/>
 <header className="v-settings-heading">
 <div className="v-settings-heading-start">{headerActions}{headerLeading}</div>
 <div id={titleId}><SettingsTitle title={title}><HoverPanel hover={false} name="Игра" triggerClass="v-game-switch" panelClass="v-face-menu v-game-menu" panelLabel="Выбор игры">{close=><>
  {Object.entries({...gameNames,sudoku:'Судоку'}).map(([id,label])=><button type="button" key={id} aria-pressed={id===route} onClick={()=>{
   close();
   if(id===route)return;
   if(!album){const url=new URL(location.href);url.searchParams.set('game',id);location.assign(url)}else void changeGame(id);
  }}>{label}</button>)}
 </>}</HoverPanel></SettingsTitle></div>
 <div className="v-action-row"><button type="button" className="v-control-button v-icon-button zg-feedback-trigger" data-size="heading" data-zg-feedback="" title="Обратная связь" aria-label="Обратная связь"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4h16v12H9l-5 4z"/><path d="M12 7v4m0 2v.1"/></svg></button><IconButton size="heading" label="Полный экран" icon="Sight" onClick={()=>{if(document.fullscreenElement)void document.exitFullscreen();else void document.documentElement.requestFullscreen().catch(()=>setNote('Полный экран недоступен'))}}/></div></header>
 <div className="v-settings-workspace">
 <section className="v-panel"><PanelTitle>Учебный материал</PanelTitle>
 <Content className={'v-settings-scroll '+contentClassName}>
 {route==='eye'&&materialScale}
 <Button ref={trigger} tone="secondary" className="v-task-trigger" aria-expanded={catalog} onPointerEnter={e=>{if(!condition&&e.pointerType==='mouse'&&innerWidth>780)open()}} onPointerLeave={leave} onClick={open}><strong>{rootTitle}</strong> ▾</Button>
 {hasTask&&<div className="v-selected-subtopics">{chosenId.startsWith("saved:")?<button aria-label={"Убрать "+chosen} onClick={()=>remove(0)}>{chosen} ×</button>:parts.length?parts.map((p,i)=><button key={p.id} aria-label={"Убрать "+p.title} onClick={()=>remove(i)}><span>{parts.length===1?taskTitle:p.title}</span> <b>×</b></button>):<span>{taskTitle}</span>}</div>}
 {search&&cloneElement(search,{key:chosenId,onPick:p=>choose(p),presets:searchPresets})}
 {hasTask&&(topicContext&&(!album?.arrowRoute||!!topicContext.naming?.length)||variants.length>1||odd?.figures||odd?.contrast)&&<label>Подзадача<SelectControl aria-label="Подзадача" value={learning?.namingLanguage?'lang:'+learning.namingLanguage:odd?.sound||((topicContext&&!learning?.exercise)?'overview':chosenId)} onChange={e=>switchSubtask(e.target.value)}>
   {odd?.figures&&<><option value="four">Четырёхугольники</option><option value="angles">Фигуры с углами</option></>}
  {topicContext&&!topicContext.learning.namingLanguage&&<option value="overview">{odd?'Исключение лишнего по теме':topicLearningTitle}</option>}
  {!!topicContext?.naming?.length&&game!=='sorting'&&route!=='odd'&&(route!=='maze'||album?.arrowRoute)&&<optgroup label="Называние по теме">{topicContext.naming.map(lang=><option key={lang} value={'lang:'+lang}>{languages[lang]}</option>)}</optgroup>}
  {odd&&odd.rules.length>0&&<optgroup label="Звуковой и слоговой анализ">{odd.rules.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}</optgroup>}
  {odd&&odd.pairs.length>0&&<optgroup label="Дифференциация звуков">{odd.pairs.map(pair=><option key={pair} value={pair}>{pair.toUpperCase().replace('-',' — ')} · лишний [{pair.split('-')[1].toUpperCase()}]</option>)}</optgroup>}
  {odd&&odd.sounds.length>0&&<optgroup label="Наличие звука">{odd.sounds.map(s=><option key={s} value={s}>Найди слово без [{s.toUpperCase()}]</option>)}</optgroup>}
  {[...grouped].map(([label,items])=><optgroup key={label} label={label}>{items.map(p=><option key={p.id} value={p.id}>{subtaskLabel(p)}</option>)}</optgroup>)}
 </SelectControl></label>}
 <ConditionContext.Provider value={{host:ruleHost,open:openCondition,target:conditionTarget,exclusions,suggestions:conditionNodes.filter(n=>n.children.length)}}>
  {leading}<SavedPickerContext.Provider value={{available:setSupportsSaved,open:savedOpen,finish:finishSaved}}>{materialSections}</SavedPickerContext.Provider>
 </ConditionContext.Provider>
 {currentGoal&&<div className="v-material-editor-links" role="group" aria-label="Дополнительные условия" aria-live="polite">
  <strong>Дополнительные условия</strong>
  <small>{currentGoal.goal} · {currentGoal.method}</small>
  <div className="v-rule-choices">{currentGoal.secondary.map(skill=><span className="v-control-button v-button v-button--secondary v-toggle-choice is-selected" key={skill} role="checkbox" aria-checked="true" aria-readonly="true" aria-disabled="true"><span aria-hidden="true">✓ </span>{skill}</span>)}</div>
 </div>}
 <div ref={setRuleHost} className="v-rule-host"/>
                  {supplementary&&<div className="v-settings-notes">{supplementary}</div>}
 </Content></section>
 <section className="v-stage-panel" aria-label="Предпросмотр">
 <div className="v-settings-scroll v-center">
       {album&&<>{route!=='eye'&&materialScale}<DifficultyField label="Сложность игры" value={album.play} onChange={album.choosePlay}/></>}
 {game==='sorting'&&<div className="v-sort-preview" onClickCapture={e=>mark(e.target as HTMLElement)} onChangeCapture={e=>mark(e.target as HTMLElement)}>{sample}</div>}
 {game!=='sorting'&&<div className="v-sample-stage">{sample}</div>}


 </div></section>
 <aside className="v-settings-appearance">
 <section className="v-panel"><PanelTitle>Правила игры</PanelTitle>
 <div className="v-settings-scroll" onClickCapture={e=>{const node=e.target as HTMLElement;if(!node.closest('.challenge'))mark(node)}} onChangeCapture={e=>{const node=e.target as HTMLElement;if(!node.closest('.challenge'))mark(node);}}>
 {ruleSections}
 <details className="v-sample-editor" onClickCapture={e=>mark(e.target as HTMLElement)} onChangeCapture={e=>mark(e.target as HTMLElement)}>
 <summary>Параметры задания</summary>
 <div className="v-settings-body">{taskSections}</div></details></div></section>
 <section className="v-panel"><PanelTitle>Оформление</PanelTitle>{appearance}</section>
 </aside>
 </div>
      <footer className="v-settings-footer" onClickCapture={e=>{const label=(e.target as HTMLElement).closest("button")?.getAttribute("aria-label");if(label?.includes("вручную")||label?.includes("Выбрать слова"))requestLibrary(requiredMask)}}>{lockLaunch(footer,!ready)}</footer>     <div className="v-settings-notice" role="status">{waitingLibrary?"Загружаем материал выбранной задачи…":album?.materialError||(hasTask&&album?.materialBusy?"Подбираем материал…":note)}</div>
 {catalog&&<section className="v-task-catalog" role="dialog" aria-label={condition?'Добавить условие':'Выбор учебной задачи'} onPointerEnter={cancelClose} onPointerLeave={leave} onKeyDown={e=>{if(e.key==="Tab"){const list=e.currentTarget.querySelectorAll<HTMLButtonElement>("button:enabled");if(e.shiftKey&&e.target===list[0]){e.preventDefault();list[list.length-1]?.focus()}else if(!e.shiftKey&&e.target===list[list.length-1]){e.preventDefault();list[0]?.focus()}}}}>
 <header className="v-catalog-heading"><strong>{condition?'Добавить условие':'Учебная задача'}</strong><button type="button" aria-label="Закрыть выбор задачи" onClick={()=>{dismiss();trigger.current?.focus()}}>×</button></header>
 <nav className="v-task-path" aria-label="Путь учебных задач">
 {!condition&&supportsSaved&&<Button className="v-task-saved" type="button" aria-haspopup="dialog" onClick={()=>{dismiss();setSavedOpen(true)}}>Мои наборы</Button>}
 <Button tone="quiet" onClick={()=>{setStep(null);setHistory([])}}>Все задачи</Button>
 {history.slice(1).map((h,i)=><Button tone="quiet" key={i} onClick={()=>goBack(i+1)}>{h.title}</Button>)}
 <strong>{current.title}</strong>
 {multipleTopics&&<Button tone="secondary" className="v-select-all-topics" onClick={selectAllTopics}>Выбрать всё</Button>}
 </nav>
 {!!current.selected.length&&<p className="v-topic-selection" role="status">{current.nodes.filter(n=>current.selected.includes(n.id)).map(n=>n.title).join(' · ')}</p>}
 <TaskTiles levels={[...history,current]} onBack={goBack} onToggle={toggle} onExplore={n=>{if(!current.selected.length)advanceCatalog([n])}}/>
 <div className="v-catalog-actions"><Button onClick={()=>{if(current.selected.length)advanceCatalog();else{dismiss();trigger.current?.focus()}}}>✓ Готово</Button></div></section>}
 </section>{overlay}{gameChange&&<div className="v-settings-confirm-backdrop"><section className="v-settings-confirm v-surface--panel" role="dialog" aria-modal="true" aria-labelledby={titleId+'-game-change'}><h2 id={titleId+'-game-change'}>При смене игры будут удалены настройки</h2><ul>{gameChange.removed.map((item,i)=><li key={i}>{item}</li>)}</ul><div className="v-settings-confirm-actions"><Button tone="quiet" onClick={()=>setGameChange(null)}>Назад</Button><Button tone="primary" onClick={()=>finishGameChange(gameChange)}>ОК</Button></div></section></div>}
 </div>;
}

