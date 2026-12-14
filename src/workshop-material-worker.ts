import type {Word,Display} from './material-types.ts';
import type {TaskPreset} from './task-presets.ts';
import {learningPool,initialLearning,defaultSoundRule,confirmSoundSelection,type Learning} from './learning.ts';
import {loadRuntimeLibrary} from './library-loader.ts';
import {divideIntoSyllables} from './reading.ts';
import {defaultFilters} from './model.ts';
import {distinctCaptions} from './material-policy.ts';
import {validConveyorNegative} from './conveyor.ts';
import {validDistractor,distractorRank} from './task-material-policy.ts';
import {eligibleMaterial} from './material-eligibility.ts';
type Input={id:number;url:string;presets:TaskPreset[];level:1|2|3|4|5|6;min:number;max:number;syllMin:number;syllMax:number;from:number;to:number;pos:number;sounds:string;presentation:'pictures'|'words';additional?:TaskPreset[];exclusions?:TaskPreset[];groupRules?:{learning:Learning;filters?:TaskPreset['filters']}[];singleGroup?:boolean};
type Row={id:string;word:string;syllables:string;image?:string;answer?:string;response?:Display;prompt?:Display;band?:number;number?:number;matchesGroup?:boolean};
const scope=globalThis as unknown as {onmessage:((event:MessageEvent<Input>)=>void)|null;postMessage:(data:unknown)=>void};
let library:Promise<Word[]>|undefined;
const get=(url:string)=>library??=(loadRuntimeLibrary(url).catch(e=>{library=undefined;throw e}));
const filename=(src:string|undefined)=>src?.split('/').pop();
function row(w:Word):Row{
 const prompt=w.exercise?.prompt,response=w.exercise?.response;
 const label=prompt?.kind==='text'?prompt.text:prompt?.kind==='image'?prompt.label:w.label;
 const src=prompt?.kind==='image'?prompt.src:prompt?undefined:w.variants?.[0]?.src;
 return {id:w.id,word:label,syllables:divideIntoSyllables(label),image:filename(src),answer:response?.kind==='text'?response.text:w.answer,prompt,response,band:w.selectionProfile?.band,number:w.numericValue};
}
scope.onmessage=e=>{const m=e.data;void(async()=>{try{
 const words=await get(m.url),first=m.presets[0];if(!first)throw Error('Учебная задача не выбрана');
 let l:Learning={...structuredClone(first.learning),materialDifficulty:m.level};
 if(m.presets.length>1)l={...l,categoryPaths:[...new Set(m.presets.flatMap(p=>p.learning.categoryPaths||[]))]};
 if(l.mode==='math')l={...l,math:{...l.math,from:m.from,target:m.to}};
 if(['automation','differentiation'].includes(l.mode)&&m.sounds){
  const pos=['','начало','середина','конец'][m.pos],rule={...defaultSoundRule(l.mode),...(pos?{positions:[pos]}:{})};
  const targets=l.mode==='differentiation'&&l.sounds.length>1?[m.sounds,...l.sounds.slice(1).filter(s=>s!==m.sounds)]:[m.sounds];
  l=confirmSoundSelection({...l,sounds:targets,rules:{...l.rules,[m.sounds]:rule}});
 }
 const rules=(items:TaskPreset[]|undefined)=> (items||[]).map(p=>({learning:p.learning,filters:p.filters||defaultFilters}));
 l={...l,additional:[...(l.additional||[]),...rules(m.additional)],exclusions:[...(l.exclusions||[]),...rules(m.exclusions)]};
 const pool=m.groupRules?.length?[...new Map(m.groupRules.flatMap(g=>learningPool(words,g.filters||defaultFilters,{...g.learning,materialDifficulty:m.level,additional:[...(g.learning.additional||[]),...rules(m.additional)],exclusions:[...(g.learning.exclusions||[]),...rules(m.exclusions)]})).map(w=>[w.id,w])).values()]:learningPool(words,first.filters||defaultFilters,l);
 const speech=l.mode!=='math'&&l.mode!=='exercise'&&!l.contentKinds?.includes('letters');
 const candidates=pool.filter(w=>{if(!speech)return true;const n=w.label.length,s=w.syllableCount??(w.label.match(/[аеёиоуыэюя]/gi)||[]).length;return n>=m.min&&n<=m.max&&s>=m.syllMin&&s<=m.syllMax});
 const picture=m.presentation==='pictures'&&l.mode!=='math'&&l.mode!=='exercise';
 const eligible=distinctCaptions(picture?candidates.filter(w=>w.variants?.length):candidates);
 const sorted=eligible.sort((a,b)=>(a.selectionProfile?.band??6)-(b.selectionProfile?.band??6)||b.weight-a.weight);
 if(m.singleGroup&&m.groupRules?.length===1){
  const g=m.groupRules[0],condition:Learning={...g.learning,materialDifficulty:m.level,additional:[...(g.learning.additional||[]),...rules(m.additional)],exclusions:[...(g.learning.exclusions||[]),...rules(m.exclusions)]};
  const filters=g.filters||defaultFilters;
  const fullMatch=new Set(learningPool(words,filters,condition,false).map(w=>w.id));
  const excluded=new Set((condition.exclusions||[]).flatMap(r=>learningPool(words,r.filters,r.learning,false).map(w=>w.id)));
  const base=learningPool(words,filters,{...initialLearning,materialDifficulty:m.level,contentKinds:condition.contentKinds,additional:rules(m.additional),exclusions:rules(m.exclusions)});
  const positiveLabels=new Set(sorted.map(w=>w.label.toLocaleLowerCase('ru')));
  const negative=distinctCaptions(base.filter(w=>!fullMatch.has(w.id)&&!excluded.has(w.id)&&!positiveLabels.has(w.label.toLocaleLowerCase('ru'))&&validConveyorNegative(w,condition)&&validDistractor(w,condition)&&(condition.mode!=='lexical'||!!w.categories?.length)&&(!['automation','differentiation','search'].includes(condition.mode)||condition.searchTarget==='letter'||!!w.phonemes)&&(condition.mode!=='structure'||w.type!=null)&&(m.presentation!=='pictures'||!!w.variants?.length)&&w.label.length>=m.min&&w.label.length<=m.max&&(w.syllableCount??(w.label.match(/[аеёиоуыэюя]/gi)||[]).length)>=m.syllMin&&(w.syllableCount??(w.label.match(/[аеёиоуыэюя]/gi)||[]).length)<=m.syllMax).map(w=>eligibleMaterial(w,condition)).filter((w):w is Word=>!!w)).sort((a,b)=>distractorRank(a,condition)-distractorRank(b,condition)||b.weight-a.weight);
  if(!['lexical','automation','differentiation','search','structure'].includes(condition.mode)){scope.postMessage({id:m.id,error:'Для этого условия пока не настроен подбор неподходящих карточек.',rows:[]});return;}
  if(!sorted.length||!negative.length){scope.postMessage({id:m.id,error:'Недостаточно подходящих и неподходящих элементов для проверки условия.',rows:[]});return;}
  const rows:Row[]=[];for(let i=0;i<Math.max(sorted.length,negative.length);i++){if(i<sorted.length)rows.push({...row(sorted[i]),matchesGroup:true});if(i<negative.length)rows.push({...row(negative[i]),matchesGroup:false})}
  scope.postMessage({id:m.id,rows});return;
 }
 scope.postMessage({id:m.id,rows:sorted.map(row)});
 }catch(err){scope.postMessage({id:m.id,error:err instanceof Error?err.message:String(err),rows:[]})}})()};
