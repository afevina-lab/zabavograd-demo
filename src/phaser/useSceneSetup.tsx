import {resolveNumericPairFormat} from '../settings/format-registry.ts';
import {oddOptions} from '../settings/oddRules.ts';
import {contrastSide,contrastOptions,shapeMatches,geometryRules,languages} from '../settings/attributes.ts';
import {useMemo,useState} from 'react';
import {useLibrary} from '../useLibrary.ts';
import {oddSounds} from '../settings/pedagogy.ts';
import {useSetting} from '../gamePreferences.tsx';
import {useTheme} from '../design-system/useTheme.ts';
import type {useGameLimits} from '../design-system/GameLimits.tsx';
import {learningPool,initialLearning,balancedPick} from '../learning.ts';
import {defaultFilters,type Word} from '../model.ts';
import {readingLabel,requiresTextMaterial} from '../reading.ts';
import {canSelectAutomatically} from '../material-policy.ts';
import {games,generate,oddCandidates,type Kind} from './wordRounds.ts';

function unique(words:Word[],images:boolean){
 const seen=new Set<string>(),labels=new Set<string>();
 return words.filter(w=>{
  const label=w.label.trim().toLowerCase().replaceAll('ё','е');
  const key=images?w.variants?.[0]?.src:w.id;
  if(!key||seen.has(key)||labels.has(label))return false;
  seen.add(key);labels.add(label);return true;
 });
}
export function useSceneSetup(kind:Kind,limits:ReturnType<typeof useGameLimits>,count:number,setCount:(n:number)=>void){
 const [theme,setTheme]=useTheme(),{words,error}=useLibrary();
 const [opponentMode,setOpponent]=useSetting('opponent','computer');
 const computer=opponentMode==='computer',players=computer?2:Number(opponentMode);
 const [savedFormat,setFormat]=useSetting('sceneFormat','images');
 const [size,setSize]=useSetting('size',4);
 const [learning,setLearning]=useSetting('learning',initialLearning),[filters,setFilters]=useSetting('filters',defaultFilters);
 const [taskName,setTaskName]=useSetting('sceneTask','');
 const [revision,setRevision]=useState(0);
 const numeric=kind==='domino'&&learning.mode==='exercise'&&learning.exercise?.task==='number-quantity';
 const figures=kind==='odd'&&learning.exercise?.task==='figure-name';
 const contrast=kind==='odd'&&learning.mode==='differentiation';
 const textRequired=requiresTextMaterial(learning);
 const sceneView=textRequired?undefined:learning.sceneView;
 const format=numeric?resolveNumericPairFormat(savedFormat):figures?'images':textRequired?'words':sceneView||learning.namingLanguage?'images':savedFormat==='words'?'words':'images';
 const images=format==='images',dots=numeric;
 const required=kind==='eye'?size*2-1:kind==='odd'?size-1:7;
 const level=learning.gameDifficultyResolved??(learning.gameDifficulty===6?3:learning.gameDifficulty??3);
 const paths=[...(learning.categoryPaths||[]),...(learning.additional||[]).flatMap(rule=>rule.learning.mode==='lexical'?rule.learning.categoryPaths||[]:[])];
 const selected=taskName||[...new Set(paths.map(p=>p.split('/').pop()))].slice(0,3).join(', ');
 const [name,tip]=games[kind];
 const title=kind==='odd'?['Третий лишний','Четвёртый лишний','Пятый лишний'][size-3]:name;
 const [oddSound,setOddSound]=useSetting('oddSound','');
 const baseTask=kind==='odd'?tip.replace('слово',images?'изображение':'слово')+' '+selected:tip;
 const themed=useMemo(()=>{
  if(dots||!words.length||learning.mode==='any'&&!taskName&&learning.selectionMode!=='approved')return [];
  if(figures)return learningPool([],filters,{...learning,exercise:{task:'figure-rule',game:'conveyor'}});
  const source=learningPool(words,filters,contrast?{...learning,mode:'any',sounds:[],rules:{}}:learning);
  if(sceneView)return unique(source,true).map(w=>({...w,variants:[{...w.variants![0],sceneView}]}));
  return unique(images?source:source.map(w=>({...w,label:readingLabel(w.label,learning),variants:undefined})),images);
 },[words,filters,learning,images,dots,taskName,contrast,figures]);
 const pairs=useMemo(()=>kind==='odd'&&!figures&&!learning.namingLanguage?contrastOptions(themed,required):[],[kind,figures,learning.namingLanguage,themed,required]);
 const sounds=useMemo(()=>kind==='odd'&&!contrast&&!figures&&!learning.namingLanguage?oddSounds(themed,required):[],[kind,contrast,figures,learning.namingLanguage,themed,required]);
 const rules=useMemo(()=>kind==='odd'&&!contrast&&!figures&&!learning.namingLanguage?oddOptions(themed,required):[],[kind,contrast,figures,learning.namingLanguage,themed,required]);
 const rule=rules.find(r=>r.id===oddSound);
 const sound=sounds.includes(oddSound)?oddSound:'';
 const pair=pairs.includes(oddSound)?oddSound:contrast?pairs[0]||'':'';
 const geometry=figures&&oddSound==='angles'?'angles':'four';
 const instruction=learning.namingLanguage?'Назови на иностранном языке ('+languages[learning.namingLanguage]+'). ':'';
 const task=rule?'Найди лишнее слово. У остальных общий признак. '+rule.label+'.':figures?'Найди лишнюю фигуру. Остальные — '+geometryRules[geometry].toLowerCase()+'.':pair?'Найди слово со звуком ['+pair.split('-')[1].toUpperCase()+']. В остальных — ['+pair.split('-')[0].toUpperCase()+'].':sound?'Найди лишнее. В остальных словах есть звук ['+sound.toUpperCase()+'].':instruction+baseTask;
 const pool=useMemo(()=>rule?themed.filter(w=>rule.side(w)===1):figures?themed.filter(w=>w.exercise?.prompt.kind==='shape'&&shapeMatches(w.exercise.prompt.shape,geometry)):pair?themed.filter(w=>contrastSide(w.phonemes,pair)===1):sound?themed.filter(w=>w.phonemes?.includes(sound)):themed,[themed,sound,figures,geometry,pair,rule]);
 const editable=useMemo(()=>{
  if(dots)return [];
  const all=learning.mode==='any'?words:learningPool(words,filters,{...learning,selectionMode:undefined,approvedWordIds:undefined},false);
  return unique(all,images);
 },[words,filters,learning,dots,images]);
 const outside=useMemo(()=>{
  if(kind!=='odd'||!pool.length)return [];

  if(rule)return themed.filter(w=>rule.side(w)===-1);
  if(figures)return themed.filter(w=>w.exercise?.prompt.kind==='shape'&&!shapeMatches(w.exercise.prompt.shape,geometry));
  if(pair)return themed.filter(w=>contrastSide(w.phonemes,pair)===-1);
  if(sound)return themed.filter(w=>w.phonemes?.length&&!w.phonemes.includes(sound));
  const labels=new Set(pool.map(w=>w.label.toLowerCase()));
  const keys=new Set(pool.map(w=>w.variants?.[0]?.src));
  const alternatives=learningPool(words,filters,{...learning,mode:'any',categoryPaths:undefined,additional:learning.additional?.filter(rule=>rule.learning.mode!=='lexical'),selectionMode:undefined,approvedWordIds:undefined});
  return oddCandidates(unique(alternatives.filter(w=>canSelectAutomatically(w)&&!labels.has(w.label.toLowerCase())&&(!images||!keys.has(w.variants?.[0]?.src))),images),paths,level);
 },[kind,words,pool,images,filters,learning,level,sound,themed,pair,figures,geometry,rule]);
 const problem=contrast&&!pair?'Нет однозначной пары звуков для этой группы':dots?'':error||(!words.length?'Загружаем библиотеку…':!selected&&!pool.length?'Выберите учебную задачу':
  pool.length<required?'Нужно '+required+' '+(images?'картинок':'слов')+', доступно '+pool.length+'. Измените условия или вид материала.':
  kind==='odd'&&!outside.length?'Нет подходящего лишнего элемента. Выберите другую тему.':'');
 function prepare(){
  if(numeric&&format==='mixed'){
   const faces:Word[]=Array.from({length:7},(_,n)=>({id:'number-'+n,numericValue:n,label:String(n),topic:null,subcategory:null,position:'',type:null,opposition:[],weight:1,images:0}));
   return {faces,preview:[],selection:[] as Word[]};
  }
  if(problem||dots)return {faces:[] as Word[],preview:[],selection:[] as Word[]};
  const source=balancedPick(pool,Math.min(pool.length,kind==='domino'?7:Math.max(required,count*size)),learning);
  const preview=kind==='domino'?[]:generate(kind,source,outside,size);
  const selection=preview.length?Array.from(new Map(preview.slice(0,count).flatMap(step=>step.rows.flat()).map(w=>[w.id,w])).values()):source;
  return {faces:kind==='domino'?source:[],preview,selection};
 }
 // A demonstration is never accepted as a selected task.
 const example=useMemo(()=>{
  if(problem!=='Выберите учебную задачу')return;
  const items=unique(words.filter(w=>canSelectAutomatically(w)&&!w.aliasOf),images);
  const sample=images?items:items.map(w=>({...w,variants:undefined}));
  if(kind==='domino')return {faces:sample.slice(0,7)};
  if(kind==='eye')return {step:generate(kind,sample.slice(0,required),[],size)[0]};
  const groups=new Map<string,Word[]>();
  for(const w of sample)for(const path of w.categories||[]){
   if(!path.includes('/'))continue;
   const group=groups.get(path)??[];
   group.push(w);groups.set(path,group);
   if(group.length===required){
    const different=sample.find(other=>other.categories?.length&&!other.categories.some(c=>c===path||c.startsWith(path+'/')||path.startsWith(c+'/')));
    if(different)return {step:generate(kind,group,[different],size)[0]};
   }
  }
 },[problem,words,images,kind,required,size]);
 const prepared=useMemo(prepare,[pool,outside,problem,dots,size,count,revision,kind,learning,format]);
 return {figures,sceneView,contrast,pairs,sounds,rules,sound:figures?geometry:rule?.id||pair||sound,setOddSound,kind,numeric,required,computer,players,level,opponentMode,setOpponent,theme,setTheme,words,filters,setFilters,learning,setLearning,limits,size,setSize,count,setCount,format,setFormat,
  ...prepared,editable,example,problem,title,task,selected,setTaskName,prepare,shuffle:()=>setRevision(n=>n+1)};
}
