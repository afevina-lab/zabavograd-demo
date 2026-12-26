import {topicDisplayTitle,publicTopicPath} from './settings/topic-navigation.ts';
import {MaterialExclusions} from './MaterialExclusions.tsx';
import type {TaskPreset} from './task-presets.ts';
import {SavedPickerContext,ConditionContext} from './settings/SettingsAlbumContext.tsx';
import {ExerciseSettings} from './ExerciseSettings.tsx';
import {learningModes} from './task-registry.ts';
import {availableExerciseTasks} from './exercise-generator.ts';
import type {Mechanic} from './exercise-types.ts';
import {MaterialRule} from './visual/compositions/MaterialRule.tsx';
import {useContext,useEffect,useState} from 'react';
import {usePresetSource} from './design-system/MaterialPresetContext.tsx';
import {SyllableStructurePicker} from './SyllableStructurePicker.tsx';
import {createPortal} from 'react-dom';
import {RuleHeading,RuleChip} from './visual/compositions/RuleChoices.tsx';
import {GameSelect} from './GameSelect.tsx';
import {MathSettingsPanel} from './MathSettingsPanel.tsx';
import {SoundPicker} from './SoundPicker.tsx';
import {ReadingSettings} from './ReadingSettings.tsx';
import type {ReadingUnitSelection} from './reading.ts';
import {CategoryPicker} from './CategoryPicker.tsx';
import {SavedMaterialSets} from './SavedMaterialSets.tsx';
import {groups,initialLearning,type Learning} from './learning.ts';import {defaultFilters,type Filters,type Word} from './model.ts';
export function MaterialSettings(props:Parameters<typeof MaterialFields>[0]){
 const {game,l,setL,nested}=props;
 const source=l.riddleSource??l;
 if(nested||(game!=='matching'&&game!=='transformations')||
   !['automation','differentiation','search','structure','reading'].includes(source.mode)||
   (source.contentKinds&&!source.contentKinds.includes('words')))return <MaterialFields {...props}/>;
 const withRiddles=(next:Learning):Learning=>({...next,mode:'exercise',riddleSource:next,
  exercise:{task:'riddles',game,presentation:l.exercise?.presentation??'image'}});
 return <>
  <GameSelect label="Задание" value={l.riddleSource?'riddles':'normal'} onChange={v=>setL(v==='riddles'?withRiddles(source):source)}>
   <option value="normal">Слова</option><option value="riddles">Загадки по ответам</option>
  </GameSelect>
  <MaterialFields {...props} l={source} setL={next=>setL(l.riddleSource?withRiddles(next):next)}/>
 </>;
}
function MaterialFields({game='memory',groupIndex=0,conditionTarget=true,words,f,setF,l,setL,nested=false,hideTask=false,textDisplayProvided=false,readingUnits,required=false,singleCategory=false,categoryOpen,onCategoryOpenChange,onCategorySelected}:{singleCategory?:boolean;categoryOpen?:boolean;onCategoryOpenChange?:(open:boolean)=>void;onCategorySelected?:()=>void;required?:boolean;game?:Mechanic;groupIndex?:number;conditionTarget?:boolean;words:Word[];f:Filters;setF:(v:Partial<Filters>)=>void;l:Learning;setL:(v:Learning)=>void;nested?:boolean;hideTask?:boolean;textDisplayProvided?:boolean;readingUnits?:ReadingUnitSelection}){const [usingSaved,setUsingSaved]=useState(false);const saved=useContext(SavedPickerContext),register=saved?.available;
 const supportsSaved=!nested&&game!=='sorting'&&!hideTask;
 useEffect(()=>{if(supportsSaved&&register){register(true);return ()=>register(false)}},[supportsSaved,register]);
 const [editing,setEditing]=useState<number|null>(null);
 usePresetSource({label:l.mode==='lexical'?'Лексика':l.mode==='automation'?'Звуки':l.mode==='reading'?'Чтение':l.mode==='structure'?'Слоговая структура':'Учебный материал',learning:l,filters:f,wordIds:words.map(w=>w.id)},!nested);
 useEffect(()=>{if(l.mode==='math'&&l.math?.kind==='composition'){if(['matching','transformations','conveyor'].includes(game))setL({...l,mode:'exercise',exercise:{task:'composition',game,from:l.math.from,limit:l.math.target,limitManual:l.math.target!==undefined}});else setL({...l,math:{...l.math,kind:'examples'}})}},[l.mode,l.math?.kind,game]);
 const picker=useContext(ConditionContext);
 const add=(preset:TaskPreset)=>{setEditing(preset.learning.mode==='lexical'?null:l.additional?.length??0);setL({...l,additional:[...(l.additional||[]),{title:preset.title,learning:preset.learning,filters:preset.filters??{...defaultFilters}}]});};
 const renderRule=(kind:'additional'|'exclusions',r:NonNullable<Learning['additional']>[number],i:number)=><MaterialRule key={kind+i} title={kind==='additional'?(r.learning.mode==='lexical'?'Лексическая тема':r.title)||'Дополнительное правило':'Исключение'} removeLabel={kind==='additional'?'Удалить правило':'Удалить исключение'} onRemove={()=>{setEditing(null);setL({...l,[kind]:l[kind]!.filter((_,index)=>index!==i)})}}><MaterialSettings game={game} nested hideTask={!!r.title} words={words} f={r.filters} l={r.learning} setF={part=>setL({...l,[kind]:l[kind]!.map((v,n)=>n===i?{...v,filters:{...v.filters,...part}}:v)})} setL={value=>setL({...l,[kind]:l[kind]!.map((v,n)=>n===i?{...v,learning:value,...('title' in v&&v.title&&value.mode==='lexical'&&value.categoryPaths?{title:[...new Set(value.categoryPaths.map(p=>topicDisplayTitle(publicTopicPath(p)||p)))].join(' · ')||'Лексическая тема'}:{})}:v)})}/></MaterialRule>;
 const changeMode=(mode:Learning['mode']|'saved')=>{
  if(mode==='saved'){setUsingSaved(true);return;}
  setUsingSaved(false);setF({topic:'',subcategory:'',noOpposition:false});
  if(mode==='structure')setF({types:[],untyped:false});
  setL({...initialLearning,mode,categoryPaths:mode==='math'?undefined:l.categoryPaths,categoryPathsExact:mode==='math'?undefined:l.categoryPathsExact,materialDifficulty:l.materialDifficulty,...(mode==='exercise'?{exercise:{task:availableExerciseTasks(words,game)[0]?.id||'',game,level:'positions' as const,sound:'с'}}:{}),reading:l.reading?.splitSyllables===undefined?undefined:{splitSyllables:l.reading.splitSyllables}});
 };
 return <div className="v-material-fields setup-material-fields">{!hideTask&&(nested||game==='sorting')&&<GameSelect invalid={required} hideLabel label="Учебная задача" value={usingSaved?'saved':l.mode==='differentiation'?'automation':l.mode} onChange={mode=>changeMode(mode as Learning['mode']|'saved')}>{learningModes.map(([mode,label])=><option key={mode} value={mode}>{label}</option>)}</GameSelect>}{supportsSaved&&saved?.open&&<SavedMaterialSets words={words} learning={l} filters={f} setLearning={setL} setFilters={setF} finish={saved.finish}/> }{usingSaved&&!nested?<SavedMaterialSets words={words} learning={l} filters={f} setLearning={setL} setFilters={setF}/>:<>{l.mode==='exercise'&&<ExerciseSettings previewPresentation={!nested&&['memory','matching','transformations','sorting','conveyor','maze'].includes(game)} words={words} f={f} l={l} setL={setL} game={game} groupIndex={groupIndex} allowTaskSelection={nested||game==='sorting'}/>}
{l.mode==='math'&&<MathSettingsPanel allowComposition={!['memory','sorting'].includes(game)} l={l} setL={setL}/>}
{l.mode==='lexical'?(nested||game==='sorting'||!l.categoryPaths?.length?<CategoryPicker single={singleCategory} open={categoryOpen} onOpenChange={onCategoryOpenChange} words={words} selected={l.categoryPaths||[]} onChange={categoryPaths=>{setL({...l,categoryPaths,categoryPathsExact:true});onCategorySelected?.()}}/>:null):['automation','differentiation'].includes(l.mode)&&<SoundPicker words={words} l={l} setL={setL}/>}
{(l.mode==='reading'||['automation','differentiation'].includes(l.mode))&&<ReadingSettings readingUnits={nested?undefined:readingUnits} textDisplayProvided={textDisplayProvided} words={words} l={l} setL={setL}/>}
{l.mode==='search'&&<details className="v-filter-details filter-details"><summary>Исключаемые звуки: {(l.excludedSounds||[]).map(s=>s.toUpperCase()).join(', ')||'нет'}</summary>{Object.entries(groups).map(([name,sounds])=><details className="v-sound-group sound-group" key={name}><summary>{name}</summary><label className="v-choice check"><input type="checkbox" checked={sounds.filter(s=>!l.sounds.includes(s)).every(s=>l.excludedSounds?.includes(s))} onChange={e=>setL({...l,excludedSounds:e.target.checked?[...new Set([...(l.excludedSounds||[]),...sounds.filter(s=>!l.sounds.includes(s))])]:(l.excludedSounds||[]).filter(s=>!sounds.includes(s))})}/>Выбрать всё</label>{sounds.map(s=><label className="v-choice check" key={s}><input type="checkbox" checked={!!l.excludedSounds?.includes(s)} disabled={l.sounds.includes(s)&&['automation','differentiation'].includes(l.mode)} onChange={e=>setL({...l,excludedSounds:e.target.checked?[...(l.excludedSounds||[]),s]:(l.excludedSounds||[]).filter(x=>x!==s)})}/>{s.toUpperCase()}</label>)}</details>)}</details>}
{l.mode==='structure'&&<SyllableStructurePicker required filters={f} words={words} onChange={setF}/>}
{!nested&&conditionTarget&&picker?.host&&l.mode!=='math'&&l.mode!=='exercise'&&createPortal(
 <div className="v-material-editor-links">
  {picker.target}
  {((!readingUnits||readingUnits.value==='basic')&&l.mode==='reading'&&(l.contentKinds??['words']).includes('words'))&&<SyllableStructurePicker filters={f} words={words} onChange={setF}/>}
  <RuleHeading label="Добавить условие" add={()=>picker.open(add)}/>
  <div className="v-rule-choices">
   {l.additional?.map((rule,i)=><RuleChip key={i} label={rule.title||'Условие '+(i+1)}
    edit={()=>setEditing(editing===i?null:i)}
    remove={()=>{setEditing(null);setL({...l,additional:l.additional!.filter((_,j)=>j!==i)})}}/>)}
   {picker.suggestions.map(n=><button type="button" className="v-outline-option" key={n.id} onClick={()=>picker.open(add,n.id)}>{n.title}</button>)}
  </div>
  {editing!==null&&l.additional?.[editing]&&<div className="v-material-rule-group">{renderRule('additional',l.additional[editing],editing)}</div>}
  {picker.exclusions??<MaterialExclusions words={words} rules={l.exclusions??[]} change={exclusions=>setL({...l,exclusions})} legacy={(r,i)=>renderRule('exclusions',r,i)} topicOnly={l.mode==='reading'&&!!readingUnits&&readingUnits.value!=='basic'}/>}
 </div>,picker.host)}
</>}</div>}
