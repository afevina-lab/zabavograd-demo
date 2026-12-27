import {LearningPicker} from './design-system/LearningPicker.tsx';
import {syllableChainLength} from './reading.ts';
import {SoundPicker} from './SoundPicker.tsx';
import {Choice} from './visual/primitives/Choice.tsx';
import {ControlWell} from './design-system/ControlWell.tsx';
import {RangeSlider} from './design-system/RangeSlider.tsx';
import {GameSelect} from './GameSelect.tsx';
import type {ReadingUnitSelection} from './reading.ts';
import {alphabet,vowels,consonants,readingOptions,contentKinds,preferredPatterns,syllablePatterns,maxWordLength,type ContentKind,type Pattern} from './reading.ts';
import type {Learning} from './learning.ts';
import type {Word} from './model.ts';

export function ReadingSettings({l,setL,words,textDisplayProvided=false,readingUnits}:{l:Learning;setL:(l:Learning)=>void;words:Word[];textDisplayProvided?:boolean;readingUnits?:ReadingUnitSelection}){
 const r=readingOptions(l),kinds=contentKinds(l),patterns=preferredPatterns(l),maximum=maxWordLength(words);
 const composite=!!readingUnits&&readingUnits.value!=='basic',usesWords=composite||kinds.includes('words');
 const update=(part:Partial<typeof r>)=>setL({...l,reading:{...l.reading,...part}});
 const toggle=(values:string[],v:string,on:boolean)=>on?[...new Set([...values,v])]:values.filter(x=>x!==v);
 return <div className="v-reading-settings reading-settings">
 {readingUnits&&<><GameSelect label="Единица чтения" value={readingUnits.value} onChange={value=>readingUnits.change(value==='phrase'||value==='sentence'?value:'basic')}>
  <option value="basic">Буквы, слоги и слова</option>
  <option value="phrase" disabled={!!readingUnits.reason}>Словосочетания</option>
  <option value="sentence" disabled={!!readingUnits.reason}>Предложения</option>
 </GameSelect>{readingUnits.reason&&<p className="v-help-copy" role="status">{readingUnits.reason}</p>}</>}

 {l.mode!=='reading'&&!composite&&<div className="v-reading-kinds reading-kinds" data-field-state={kinds.length?"ready":"required"} aria-invalid={!kinds.length||undefined}>{([['syllables','Слоги'],['words','Слова']] as [ContentKind,string][]).map(([kind,label])=><Choice className="v-choice check" key={kind} label={label} disabled={kinds.length===1&&kinds.includes(kind)} checked={kinds.includes(kind)} onChange={checked=>setL({...l,contentKinds:toggle(kinds,kind,checked) as ContentKind[]})}/>)}</div>}
 {!composite&&l.mode==='reading'&&!!l.categoryPaths?.length&&kinds.some(k=>k!=='words')&&<p className="v-help-copy">Лексическая тема применяется только к словам.</p>}
 {l.mode==='reading'&&<>{!textDisplayProvided&&<Choice className="v-choice check" kind="switch" label="Разделить на слоги" checked={!!r.splitSyllables} onChange={splitSyllables=>update({splitSyllables})}/>}
 <LearningPicker value={l} commit={setL} label="Выбор букв" icon="Аа" summary={'Доступно '+r.available.length+' из 33 · обязательных '+r.required.length}>
 {(draft,change)=>{
 const r=readingOptions(draft),kinds=contentKinds(draft);
 const update=(part:Partial<typeof r>)=>change({...draft,reading:{...draft.reading,...part}});
 return <><div className="v-sound-chip-row sound-chip-row" role="group" aria-label="Тип материала">{!composite&&([["letters","Буквы"],["syllables","Слоги"],["words","Слова"]] as [ContentKind,string][]).map(([kind,label])=><button type="button" key={kind} className="v-control-button v-button v-button--secondary" aria-pressed={kinds.includes(kind)} disabled={kinds.length===1&&kinds.includes(kind)} onClick={()=>change({...draft,contentKinds:toggle(kinds,kind,!kinds.includes(kind)) as ContentKind[]})}>{label}</button>)}</div><section className="v-inline-letter-editor" aria-label="Выбор букв" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%, 300px),1fr))",gap:8,alignItems:"start"}}><div>
   <h3>{!composite&&kinds.length===1&&kinds.includes('letters')?'Выберите буквы':'Доступные буквы'} · {r.available.length} из 33</h3>
   <label className="v-choice check letter-select-all"><input type="checkbox" checked={r.available.length===alphabet.length} onChange={e=>update({available:e.target.checked?[...alphabet]:[],required:e.target.checked?r.required:[]})}/>Выбрать всё</label>
   {Object.entries({'Гласные':vowels,'Согласные':consonants,'Знаки':['ь','ъ']}).map(([group,letters])=><details className="v-letter-group settings-disclosure letter-group" key={group} open>
    <summary><span>{group}</span><label className="v-choice check letter-select-all" onClick={e=>e.stopPropagation()}><input type="checkbox" checked={letters.every(c=>r.available.includes(c))} onChange={e=>{const available=e.target.checked?[...new Set([...r.available,...letters])]:r.available.filter(c=>!letters.includes(c));update({available,required:r.required.filter(c=>available.includes(c))})}} aria-label={'Выбрать всё: '+group}/></label><ControlWell/></summary>
    <div className="v-letter-group-content letter-group-content"><div className="v-letter-grid letter-grid" style={{display:"flex",flexWrap:"wrap",gap:4}}>{letters.map(c=><button type="button" key={c} className="v-control-button v-button v-button--secondary v-letter-choice letter-choice" style={{width:34,height:34,minWidth:34,minHeight:34,maxWidth:34,maxHeight:34,padding:0,fontSize:16,lineHeight:1,flex:"0 0 34px"}} aria-pressed={r.available.includes(c)} onClick={()=>{const available=toggle(r.available,c,!r.available.includes(c));update({available,required:r.required.filter(x=>available.includes(x))})}}>{c.toUpperCase()}</button>)}</div></div>
   </details>)}
   </div>{(composite||kinds.some(k=>k!=='letters'))&&<details className="v-letter-group settings-disclosure letter-group" open><summary><span>Обязательные буквы · {r.required.length||'нет'}</span><ControlWell/></summary><div className="v-letter-group-content letter-group-content">
    <p className="v-help-copy hint">{composite?'Все отмеченные буквы должны встретиться в словосочетании или предложении.':'В каждом слове должны быть все отмеченные буквы.'}</p>
    <label className="v-choice check letter-select-all"><input type="checkbox" checked={r.available.length>0&&r.available.every(c=>r.required.includes(c))} onChange={e=>update({required:e.target.checked?[...r.available]:[]})}/>Выбрать всё</label>
    {Object.entries({'Гласные':vowels,'Согласные':consonants,'Знаки':['ь','ъ']}).map(([group,letters])=>{const available=letters.filter(c=>r.available.includes(c));return available.length>0&&<section key={group}><h4 style={{margin:"6px 0 2px"}}>{group}</h4><div className="v-letter-grid letter-grid" style={{display:"flex",flexWrap:"wrap",gap:4}}>{available.map(c=><button type="button" key={c} className="v-control-button v-button v-button--secondary v-letter-choice letter-choice" style={{width:34,height:34,minWidth:34,minHeight:34,maxWidth:34,maxHeight:34,padding:0,fontSize:16,lineHeight:1,flex:"0 0 34px"}} aria-pressed={r.required.includes(c)} onClick={()=>update({required:toggle(r.required,c,!r.required.includes(c))})}>{c.toUpperCase()}</button>)}</div></section>})}
   </div></details>}
 </section></>;
 }}
 </LearningPicker>
 {usesWords&&l.mode==='reading'&&<details className="v-filter-details"><summary>Звуки в читаемых словах{l.sounds.length?' · '+l.sounds.map(s=>s.toUpperCase()).join(', '):' · любые'}</summary><SoundPicker optional words={words} l={l} setL={setL}/></details>}
 {usesWords&&<RangeSlider label="Длина слова, букв" min={1} max={Math.max(2,maximum)} from={Math.max(1,Math.min(r.min,maximum))} to={Math.max(1,Math.min(r.max,maximum))} onChange={(min,max)=>update({min,max})}/>}
 <label className="v-choice check"><input type="checkbox" role="switch" checked={r.excludeClusters} onChange={e=>update({excludeClusters:e.target.checked})}/>Исключить стечения согласных</label>
 </>}
 {l.mode==='reading'&&usesWords&&<><Choice label="Без редукции гласных" checked={!!r.withoutVowelReduction} onChange={withoutVowelReduction=>update({withoutVowelReduction})}/>{(l.materialDifficulty??6)<=2&&<Choice label="Без оглушения, озвончения, непроизносимых согласных" checked={!!r.withoutConsonantChanges} onChange={withoutConsonantChanges=>update({withoutConsonantChanges})}/>}</>}
 {l.mode==='reading'&&(l.reading?.min!==undefined||l.reading?.max!==undefined||l.reading?.excludeClusters!==undefined||l.reading?.withoutVowelReduction!==undefined||l.reading?.withoutConsonantChanges!==undefined||l.reading?.splitSyllables!==undefined||l.syllablePatterns!==undefined)&&<button type="button" className="v-control-button v-button v-button--secondary" onClick={()=>setL({...l,reading:{...(l.reading?.available!==undefined?{available:l.reading.available}:{}),...(l.reading?.required!==undefined?{required:l.reading.required}:{})},syllablePatterns:undefined})}>Автоматические настройки сложности</button>}
 {!composite&&kinds.includes('syllables')&&<label>Слогов в цепочке: {syllableChainLength(l)}<input type="range" min={1} max={4} step={1} aria-label="Слогов в цепочке" value={syllableChainLength(l)} onChange={e=>setL({...l,syllableChainLength:Number(e.target.value)})}/></label>}
 {!composite&&kinds.includes('syllables')&&<details className="v-filter-details filter-details" open><summary>Виды слогов и сочетаний</summary>{Object.entries(syllablePatterns).map(([p,label])=><div key={p}><label className="v-choice check" key={p}><input type="checkbox" checked={patterns.includes(p as Pattern)} disabled={l.reading?.excludeClusters&&p.includes('CC')} onChange={e=>setL({...l,syllablePatterns:toggle(patterns,p,e.target.checked) as Pattern[]})}/>{label}</label>{l.mode!=='reading'&&patterns.includes(p as Pattern)&&<div className="v-target-slots target-slots">{[...p].map((slot,i)=>{const applicable=l.sounds.some(s=>slot===(vowels.includes(s)?'V':'C'));return applicable&&<label className="v-choice check" key={i}><input type="checkbox" checked={(l.targetSlots?.[p as Pattern]??[...p].flatMap((c,j)=>l.sounds.some(s=>c===(vowels.includes(s)?'V':'C'))?[j]:[])).includes(i)} onChange={e=>{const current=l.targetSlots?.[p as Pattern]??[...p].flatMap((c,j)=>l.sounds.some(s=>c===(vowels.includes(s)?'V':'C'))?[j]:[]);setL({...l,targetSlots:{...l.targetSlots,[p]:e.target.checked?[...current,i]:current.filter(j=>j!==i)}})}}/>{[...p].map((c,j)=>(c==='C'?'согласный':'гласный')+(j===i?' (целевой)':' (любой)')).join(' + ')}</label>})}</div>}</div>)}<p className="v-help-copy hint">Слоги и сочетания используются в режиме «Слово — слово».</p></details>}
 </div>;
}

