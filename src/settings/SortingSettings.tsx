import {compatibleFormatOptions} from './format-compatibility.ts';
import {basicFaceFormats} from './format-registry.ts';
import {MaterialExclusions} from '../MaterialExclusions.tsx';
import {exerciseVariableFaces,withExerciseChoiceFormat} from '../task-registry.ts';
import {exerciseViews} from './exerciseViews.ts';
import {MaterialSummary} from '../design-system/MaterialSummary.tsx';
import {formatViews,fixedFormatViews} from '../visual/compositions/SamplePicker.tsx';
import {GameSample} from '../visual/compositions/GameSample.tsx';
import { ToggleGroup } from "../visual/primitives/ToggleGroup.tsx";
import { SelectControl } from "../design-system/SelectControl.tsx";
import { SettingsWindow } from "../design-system/SettingsWindow.tsx";
import { SetupPreview } from "../design-system/SetupPreview.tsx";
import { SetupAddButton } from "../design-system/SetupAddButton.tsx";
import { TextDisplaySettings } from "../TextDisplaySettings.tsx";
import { QuantitySlider } from "../QuantitySlider.tsx";
import React from "react";
import { MaterialSettings } from "../MaterialSettings.tsx";
import { defaultFilters } from "../model.ts";
import { initialLearning } from "../learning.ts";
import { changeCount, groupTitle, newGroup, updateGroup, makeSorting, sortingPools } from "../sorting.ts";
import { Icon } from "../visual/primitives/Icon.tsx";
import { ThemePicker } from "../design-system/ThemePicker.tsx";
import { ChallengeSettings as Challenges } from "../design-system/ChallengeSettings.tsx";
import type {useSortingController} from '../game-controllers/SortingController.tsx';
export default function SortingSettings({context}:{context:ReturnType<typeof useSortingController>}){
 const {roundPlan,words,loadError,actionError,setError,error,groups,setGroups,exclusions,setExclusions,theme,setTheme,categoryStep,setCategoryStep,pictures,setPictures,checkingMode,setCheckingMode,display,setDisplay,lifeCount,setLifeCount,timed,setTimed,seconds,setSeconds,withLives,setWithLives,remaining,lives,setLives,items,setItems,placements,setPlacements,selected,setSelected,wrong,setWrong,running,setRunning,paused,setPaused,result,setResult,sound,setSound,lifeMode,setLifeMode,instant,captions,setCaptions,previewOverride,setPreviewOverride,picker,setPicker,chosen,setChosen,search,setSearch,editName,setEditName,checking,setChecking,verdict,setVerdict,stars,setStars,score,setScore,drag,root,undo,clock,pools,preparation,selectionError,previewItems,candidates,applyManual,audio,loadRound,start,place,check,remainingItems,visible,bankLayout}=context;
 const formats=React.useMemo(()=>{
  const lexical=groups.filter(g=>g.learning.mode!=='exercise');
  if(!lexical.length||lexical.every(g=>g.learning.mode==='math'))return [];
  return compatibleFormatOptions(lexical.filter(g=>g.learning.mode!=='math').map(g=>g.learning),lexical.some(g=>g.learning.mode==='math')?['word']:basicFaceFormats,id=>{
   const pools=sortingPools(words,groups,exclusions,id==='image');
   return pools.every((pool,i)=>pool.length>=groups[i].count);
  });
 },[words,groups,exclusions]);
 const selectFormat=(id:string)=>setPictures(id==='image');
 const groupViews=React.useMemo(()=>{
  const sameExercise=groups.every(g=>g.learning.mode==='exercise'&&g.learning.exercise?.task===groups[0].learning.exercise?.task);
  return groups.flatMap((group,index)=>{
   const exercise=group.learning.exercise;
   if(group.learning.mode!=='exercise'||!exercise||sameExercise&&index>0)return [];
   const affected=groups.map((g,i)=>({g,i})).filter(({i})=>sameExercise||i===index);
   const patch=(current:typeof groups,id:Parameters<typeof withExerciseChoiceFormat>[1])=>current.map((item,i)=>!affected.some(a=>a.i===i)||!item.learning.exercise?item:{
    ...item,learning:{...item.learning,exercise:withExerciseChoiceFormat(item.learning.exercise,id)},
    edited:[...new Set([...item.edited,'learning.exercise'])]
   });
   const views=affected.map(({g,i})=>exerciseViews(words,g.filters,g.learning,()=>{},g.count,'prompt',pools[i]?.[0])!);
   const variable=affected.every(({g})=>exerciseVariableFaces(g.learning.exercise!).includes('prompt'));
   return views[0].map((option,i)=>{
    let reason=views.map(v=>v.find(o=>o.id===option.id)?.reason).find(Boolean);
    if(variable&&!reason){
     try{const candidate=patch(groups,option.id);makeSorting(sortingPools(words,candidate,exclusions,pictures),candidate.map(g=>g.count),()=>.5);}
     catch(error){reason=error instanceof Error?error.message:'Недостаточно материала для всех групп';}
    }
    return {...option,reason,selected:views.every(v=>v.find(o=>o.id===option.id)?.selected),
     choose:()=>{if(variable&&!reason)setGroups(current=>patch(current,option.id))},
     ...sameExercise?{}:{divider:i===0,label:(index+1)+'. '+groupTitle(group)+' · '+option.label}
    };
   });
  });
 },[words,groups,exclusions,pictures,pools,setGroups]);
 const resizeGroups=(n:number)=>setGroups(gs=>Array.from({length:n},(_,i)=>gs[i]||{...newGroup(i),count:gs[0].count,learning:structuredClone(gs[0].learning),filters:structuredClone(gs[0].filters)}));
 const traySide=(side:number)=><div className="v-sort-side">{groups.map((g,i)=>i%2===side&&<section key={i} className="v-sort-tray">
 <div><button type="button" onClick={()=>openGroup(i,false)}>{groupTitle(g)} ▾</button>
 <button type="button" aria-label={'Переименовать группу '+(i+1)} onClick={()=>openGroup(i,true)}>✎</button>
 {groups.length>2&&<button type="button" aria-label={'Убрать группу '+(i+1)} onClick={()=>removeGroup(i)}>×</button>}</div>
 <div className="v-tray-slots" aria-hidden="true">{Array.from({length:Math.min(4,g.count)},(_,j)=><i key={j}/>)}</div>
 <QuantitySlider sliderOnly label="Элементов" value={g.count} min={2} max={20} onChange={value=>setGroups(gs=>changeCount(gs,i,value))}/></section>)}</div>;
 function openGroup(i:number,rename:boolean){
  setEditName(rename?i:null);
  requestAnimationFrame(()=>{const target=document.getElementById('sort-group-'+i) as HTMLDetailsElement|null;if(!target)return;target.open=true;target.scrollIntoView({block:'nearest'});target.querySelector<HTMLElement>(rename?'input':'summary')?.focus()})
 }
 function removeGroup(i:number){if(groups.length<=2)return;setGroups(gs=>gs.filter((_,j)=>j!==i));setEditName(null);setCategoryStep(null)}
 const [target,setTarget]=React.useState(0);
 const [grouping,setGrouping]=React.useState<{learning:typeof initialLearning;filters:typeof defaultFilters;count:number}|null>(null);
 const groupingOptions=React.useMemo(()=>{
  if(!grouping)return [];
  const {learning:l,filters,count}=grouping;
  const make=(learnings:(typeof initialLearning)[],names?:string[])=>learnings.map((learning,index)=>({...newGroup(index),count,filters:structuredClone(filters),learning,...(names?{name:names[index]}:{}),edited:['learning.sounds','learning.rules','learning.mode','learning.categoryPaths',...(names?['name']:[])]}));
  const options:{label:string;bins:typeof groups}[]=[];
  if(l.sounds.length>1)options.push({label:'По звукам',bins:make(l.sounds.map(sound=>({...l,sounds:[sound],rules:l.rules[sound]?{[sound]:l.rules[sound]}:{},preferShared:false,sharedSoundPreference:undefined})))});
  if(l.categoryPaths&&l.categoryPaths.length>1&&l.categoryPaths.length<=6)options.push({label:'По лексическим категориям',bins:make(l.categoryPaths.map(path=>({...l,categoryPaths:[path]})),l.categoryPaths)});
  if(l.sounds.length===1){const sound=l.sounds[0];options.push({label:'По позиции звука',bins:make(['начало','середина','конец'].map(position=>({...l,rules:{...l.rules,[sound]:{...l.rules[sound],positions:[position],clusters:l.rules[sound]?.clusters??null}}})),['В начале','В середине','В конце'])});}
  return options.map(option=>{let reason='';try{makeSorting(sortingPools(words,option.bins,exclusions,pictures),option.bins.map(g=>g.count),()=>.5)}catch(e){reason=e instanceof Error?e.message:'Недостаточно материала'}return {...option,reason}});
 },[grouping,words,exclusions,pictures]);
 function applyGrouping(bins:typeof groups){setGroups(bins);setPreviewOverride(null);setGrouping(null);}
 const eligible=groups.map((g,i)=>({g,i})).filter(({g})=>!['math','exercise'].includes(g.learning.mode));
 const ruleGroup=eligible.find(({i})=>i===target)??eligible[0];
 return <><SettingsWindow game="Сортировка" layout={{
  materialLearning:ruleGroup?.g.learning??groups[0].learning,
  conditionTarget:eligible.length>1&&<label>Группа для условия<SelectControl value={ruleGroup.i} onChange={e=>setTarget(Number(e.target.value))}>{eligible.map(({g,i})=><option key={i} value={i}>{i+1}. {groupTitle(g)}</option>)}</SelectControl></label>,
  clearTask:()=>{setGroups(gs=>gs.map(g=>({...g,learning:initialLearning,filters:defaultFilters})));setPreviewOverride(null)},
  sample:<div className="v-sort-scene">{traySide(0)}<div><GameSample exerciseOptions={groupViews.length?groupViews:undefined} options={formats.length?formatViews(formats,pictures?'image':'word',selectFormat):groups.every(g=>g.learning.mode==='math')?fixedFormatViews('number',!!previewItems.length):undefined} game="sorting" words={previewItems.length?previewItems.map(i=>i.word):pools.find(pool=>pool.length)?.slice(0,1)||[]} mode={pictures?"pictures":"words"} caption={captions} toggle={pictures?()=>setCaptions(!captions):undefined}/>{groups.length<6&&<button className="v-add-tray" onClick={()=>resizeGroups(groups.length+1)}>＋ Добавить группу</button>}</div>{traySide(1)}</div>,
 taskSearch:{game: 'sorting', words: words, describe: preset=>preset.sorting?.map(g=>g.name).join(' · ')||preset.description, onPick: preset=>{if(!preset.sorting&&['automation','differentiation'].includes(preset.learning.mode)&&preset.learning.sounds.length>0&&preset.learning.sounds.length<=6){setGrouping({learning:preset.learning,filters:preset.filters||defaultFilters,count:groups[0].count});setPictures(preset.presentation==='pictures');return;}if(!preset.sorting&&preset.learning.mode!=='math'){setGroups(gs=>gs.map((g,i)=>i===0?{...g,learning:preset.learning,filters:{...preset.filters||defaultFilters},edited:[...g.edited,'learning.mode']} : g));setPictures(preset.presentation==='pictures');setPreviewOverride(null);return;}const bins=preset.sorting||(preset.learning.math?.kind==='composition'?[preset.learning.math.target||3,(preset.learning.math.target||3)+1]:[Math.max(1,(preset.learning.math?.target||10)-1),preset.learning.math?.target||10]).map(target=>({name:(preset.learning.math?.kind==='composition'?'Состав числа ':'Ответ: ')+target,learning:{...preset.learning,math:{...preset.learning.math,target,answerOnly:true}},count:4,filters:{...defaultFilters}}));setGroups(bins.map((bin,i)=>({...newGroup(i),...bin,filters:{...bin.filters||preset.filters||defaultFilters},edited:[...(bin.learning.mode==='exercise'&&bin.learning.exercise?.target===bin.name?[]:['name']),'count','learning.categoryPaths','learning.math']})));setPictures(preset.presentation==='pictures');setPreviewOverride(null);setExclusions([])}},
 contentAs:"div",contentClassName:"settings sort-settings",
 material:<><section data-setup-section="material" className="v-settings-section v-sort-material settings-block"><div className="v-sort-group-settings sort-group-settings" >{groups.map((g,i)=><details className="v-settings-section settings-block" key={i} id={'sort-group-'+i} open={categoryStep===i||editName===i||undefined}><summary className="v-group-title-edit group-title-edit"><strong>{groupTitle(g)} ▾</strong><button className="v-control-button v-icon-button icon-button" aria-label={'Изменить заголовок группы '+(i+1)} onClick={()=>setEditName(editName===i?null:i)}>✎</button>{groups.length>2&&<button aria-label={"Удалить группу "+(i+1)} onClick={e=>{e.preventDefault();removeGroup(i)}}>×</button>}</summary>{editName===i&&<input aria-label="Подзаголовок" value={g.edited.includes('name')?g.name:groupTitle(g)} onChange={e=>setGroups(gs=>gs.map((v,j)=>j===i?{...v,name:e.target.value,edited:[...new Set([...v.edited,'name','name.manual'])]}:v))}/>}<MaterialSettings game="sorting" conditionTarget={ruleGroup?.i===i} groupIndex={i} singleCategory categoryOpen={categoryStep===i} onCategoryOpenChange={open=>setCategoryStep(current=>open?i:current===i?null:current)} onCategorySelected={()=>{const next=groups.findIndex((other,j)=>j!==i&&(other.learning.mode==='any'||other.learning.mode==='lexical'&&!other.learning.categoryPaths?.length));if(next>=0){setGroups(gs=>gs.map((other,j)=>j===next?{...other,learning:{...initialLearning,mode:'lexical'}}:other));setCategoryStep(next)}}} required={!!selectionError} textDisplayProvided={!pictures||captions} words={words} l={g.learning} f={g.filters} setF={part=>setGroups(gs=>updateGroup(gs,i,'filters',part))} setL={l=>{
 if(i===0&&['automation','differentiation'].includes(l.mode)&&l.sounds.length>0&&l.sounds.length<=6&&JSON.stringify(l.sounds)!==JSON.stringify(g.learning.sounds)){
  setGrouping({learning:l,filters:g.filters,count:g.count});return;
 }
 if(l.contentKinds?.some(k=>k!=='words'))setPictures(false);if(l.mode==='math'){setPictures(false);l={...l,math:{...l.math,answerOnly:true}};}const changed=Object.fromEntries(Object.entries(l).filter(([key,value])=>JSON.stringify(value)!==JSON.stringify((g.learning as any)[key])));setGroups(gs=>gs.map((other,j)=>j===i?{...other,learning:l,edited:[...new Set([...other.edited,...Object.keys(changed).map(key=>'learning.'+key)])]}:other))}}/>{g.learning.mode!=='math'&&g.learning.mode!=='exercise'&&(!pictures||captions)&&<TextDisplaySettings l={g.learning} setL={learning=>setGroups(gs=>gs.map((v,j)=>j===i?{...v,learning}:v))}/>}</details>)}</div></section></>,
 task:<><section className="v-settings-section settings-block" data-setup-section="task"><h2>Задание</h2><fieldset className="v-settings-fieldset group-count-choice"><legend>Количество групп</legend><ToggleGroup label="Количество групп" value={groups.length} options={[2,3,4,5,6].map(n=>({value:n,label:n}))} onChange={resizeGroups}/></fieldset></section><section className="v-settings-section settings-block setup-presentation-options"><section className="v-card-presentation v-settings-section card-presentation settings-block">{formats.length>0&&pictures&&<><h3>Показ карточек</h3>{pictures&&<label className="v-choice check"><input type="checkbox" role="switch" checked={captions} onChange={e=>setCaptions(e.target.checked)}/>С подписями</label>}</>}</section></section></>,
 rules:<><section className="v-settings-section settings-block" data-setup-section="rules"><h2>Правила игры</h2><label>На поле<SelectControl value={display} onChange={e=>setDisplay(e.target.value)}>{[['all','Все сразу'],['row','Одна строка'],['1','Одна карточка'],['3','Три карточки'],['5','Пять карточек']].map(([v,t])=><option key={v} value={v}>{t}</option>)}</SelectControl></label><label>Проверка<SelectControl value={checkingMode} onChange={e=>setCheckingMode(e.target.value)}><option value="instant">Сразу после перемещения</option><option value="correct">Проверить и исправить</option><option value="finish">Проверить и окончить</option></SelectControl></label>{roundPlan.settings(Math.max(1,Math.min(...groups.map(g=>g.count))))}<Challenges lifeCount={lifeCount} setLifeCount={setLifeCount} timed={timed} setTimed={setTimed} seconds={seconds} setSeconds={setSeconds} lives={withLives} setLives={setWithLives} lifeMode={lifeMode} setLifeMode={setLifeMode}/></section></>,
 
 exclusions:<section className="v-settings-section" aria-label="Общие исключения"><MaterialExclusions words={words} rules={exclusions} change={setExclusions} legacy={(x,i)=><section className="v-settings-section settings-block" key={i}><MaterialSettings game="sorting" nested words={words} l={x.learning} f={x.filters} setL={l=>setExclusions(es=>es.map((v,j)=>j===i?{...v,learning:l}:v))} setF={f=>setExclusions(es=>es.map((v,j)=>j===i?{...v,filters:{...v.filters,...f}}:v))}/><button className="v-control-button v-button v-button--secondary secondary" type="button" onClick={()=>setExclusions(es=>es.filter((_,j)=>j!==i))}>Удалить</button></section>}/></section>,
 appearance:<section className="v-settings-section settings-block" data-setup-section="appearance"><h2>Оформление</h2><ThemePicker theme={theme} setTheme={setTheme}/></section>,
 footer:launchDisabled => <><SetupPreview restore={context.restore} actions={<><button type="button" className="v-control-button v-icon-button icon-button" aria-label="Перемешать состав" onClick={()=>setPreviewOverride({source:preparation,items:makeSorting(pools,groups.map(g=>g.count))})} disabled={!!preparation.error}><Icon name="Shuffle"/></button><button type="button" className="v-control-button v-icon-button icon-button" aria-label="Выбрать слова вручную" onClick={()=>{setChosen(previewItems.map(i=>i.word.id));setSearch('');setPicker(true)}} disabled={!candidates.length}><Icon name="Pencil"/></button></>}
 message={error||selectionError||(!previewItems.length?'Нет подходящих карточек. Измените темы или условия групп.':undefined)}>
 <MaterialSummary onRemove={groups.some(g=>['math','exercise'].includes(g.learning.mode))?undefined:i=>context.omit(previewItems[i].word.label)} items={previewItems.map(i=>i.word.label).map(label=>({label}))}/>
 </SetupPreview><button className="v-control-button v-button v-button--primary primary" disabled={launchDisabled || !!error||!!selectionError} data-size="launch" onClick={start}>Начать игру</button></>
 }}/>{grouping&&<div className="v-picker-backdrop" style={{position:'fixed',inset:0,zIndex:1000,display:'grid',placeItems:'center',background:'rgba(0,0,0,.4)'}}><section role="dialog" aria-modal="true" aria-label="По какому признаку распределять?" className="v-picker-dialog v-surface--panel"><h2>По какому признаку распределять?</h2><div className="v-picker-scroll">{groupingOptions.map(option=><div key={option.label}><button type="button" className="v-control-button v-button v-button--secondary" disabled={!!option.reason} title={option.reason} onClick={()=>applyGrouping(option.bins)}>{option.label} · {option.bins.length} группы</button>{option.reason&&<small>{option.reason}</small>}</div>)}</div><div className="v-picker-actions"><button className="v-control-button v-button v-button--secondary" onClick={()=>setGrouping(null)}>Отмена</button></div></section></div>}</>;
}

