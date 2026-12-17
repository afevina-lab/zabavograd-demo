import {RuleHeading,RuleChip} from './visual/compositions/RuleChoices.tsx';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {CategoryPicker} from './CategoryPicker.tsx';
import {alphabet} from './reading.ts';
import {groups,initialLearning,type Learning} from './learning.ts';
import {defaultFilters,type Word} from './model.ts';
import {syllableStructureDescriptions} from './syllable-structure.ts';

type Rules=NonNullable<Learning['exclusions']>;
type Kind=NonNullable<Rules[number]['excludeBy']>;
const kinds:Record<Kind,string>={topic:'Лексические темы',letter:'Буквы',sound:'Звуки',structure:'Слоговая структура'};
const sounds=[...new Set(Object.values(groups).flat())];
export function MaterialExclusions({words,rules,change,legacy}:{words:Word[];rules:Rules;change:(rules:Rules)=>void;legacy?:(rule:Rules[number],index:number)=>ReactNode}){
 const [active,setActive]=useState<Kind|'all'|null>(null);
 const list=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(active)list.current?.scrollIntoView({block:'nearest'})},[active]);
 const sections=(Object.keys(kinds) as Kind[]).map(kind=>{
  const rule=rules.find(r=>r.excludeBy===kind);
  const selected=kind==='topic'?rule?.learning.categoryPaths??[]:kind==='structure'?rule?.filters.types.map(String)??[]:rule?.learning.sounds??[];
  function update(values:string[]){
   const rest=rules.filter(r=>r.excludeBy!==kind);
   if(!values.length){change(rest);return}
   const learning:Learning=kind==='topic'?{...initialLearning,mode:'lexical',categoryPaths:values,categoryPathsExact:true}
    :kind==='structure'?{...initialLearning,mode:'structure'}
    :{...initialLearning,mode:'search',searchTarget:kind,sounds:values};
   change([...rest,{excludeBy:kind,learning,filters:kind==='structure'?{...defaultFilters,types:values.map(Number),untyped:false}:{...defaultFilters}}]);
  }
  const options=kind==='letter'?alphabet:kind==='sound'?sounds:Object.keys(syllableStructureDescriptions);
  const chips=selected.map(value=>{
   const label=kind==='topic'?value.split('/').at(-1)!:kind==='structure'?'Тип '+value:kind==='letter'?value.toUpperCase():'['+value.replace("'","’")+']';
   return <RuleChip key={kind+value} label={label} edit={()=>setActive(kind)} remove={()=>update(selected.filter(v=>v!==value))}/>
  });
  const panel=<details key={kind} open={active===kind}><summary>{kinds[kind]}{selected.length?' ('+selected.length+')':''}</summary>
   {kind==='topic'?<CategoryPicker words={words} selected={selected} onChange={update}/>:<div className="v-exclusion-options" data-exclude={kind}>
    {options.map(value=>{
     const pressed=selected.includes(value);
     return <button type="button" className="v-outline-option" key={value} aria-pressed={pressed} onClick={()=>update(pressed?selected.filter(v=>v!==value):[...selected,value])}>
      {kind==='structure'?value+'. '+syllableStructureDescriptions[Number(value)]:kind==='sound'?'['+value.replace("'","’")+']':value.toUpperCase()}
     </button>
    })}
   </div>}
   {!!selected.length&&<button type="button" className="v-control-button v-button v-button--quiet" onClick={()=>update([])}>Очистить</button>}
  </details>;
  return {kind,chips,panel};
 });
 return <section className="v-exclusions">
 <RuleHeading label="Добавить исключение" expanded={!!active} add={()=>setActive(active?null:'all')}/>
 <div className="v-rule-choices">
  {sections.map(s=>s.chips)}
  {sections.map(({kind})=><button type="button" className="v-outline-option" key={kind} aria-expanded={active===kind} onClick={()=>setActive(active===kind?null:kind)}>{kinds[kind]}</button>)}
 </div>
 {active&&<div ref={list} className="v-exclusion-list">{sections.filter(s=>active==='all'||s.kind===active).map(s=>s.panel)}</div>}
 {rules.map((r,i)=>!r.excludeBy&&legacy?.(r,i))}
 </section>
}
