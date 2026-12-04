'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
function edit(p,fn){const old=fs.readFileSync(p,'utf8'),next=fn(old.replaceAll('\r\n','\n'));assert.notEqual(next,old,'No change: '+p);fs.writeFileSync(p,next);}
function r(s,a,b){assert(s.includes(a),'Missing patch anchor: '+a.slice(0,200));return s.replace(a,b);}
function changes(p,pairs){edit(p,s=>pairs.reduce((x,[a,b])=>r(x,a,b),s));}
changes('src/material-types.ts', [['export type Word = {','export type Word = {mathBand?:1|2|3|4|5;selectionProfile?:{level:1|2|3|4|5;band:1|2|3|4|5;lexical:boolean};']]);
changes('src/learning.ts',[
 ["import {meetsDifficulty} from './speech-difficulty.ts';","import {attachMaterialProfile,materialLevel,type MaterialDifficulty} from './material-difficulty-profile.ts';\nimport {meetsDifficulty} from './speech-difficulty.ts';"],
 ["materialDifficulty?:1|2|3|4|5;","materialDifficulty?:MaterialDifficulty;"],
 ["export const initialLearning:Learning={mode:","export const initialLearning:Learning={materialDifficulty:6,mode:"],
 ["const forbidden=(l.excludedSounds||[]).filter(s=>!l.sounds.includes(s));","const forbidden=(l.exclusionsEdited===false?[]:l.excludedSounds||[]).filter(s=>!l.sounds.includes(s));"],
 ["matchesMaterial(w,f,l)&&(!approved||approved.has(w.id))","matchesMaterial(w,f,l,false)&&(!approved||approved.has(w.id))"],
 [".map(w=>({...w,weight:w.weight*materialPreference(w,l)})).filter(w=>!automatic", ".map(w=>attachMaterialProfile(w,l)).filter(w=>!automatic"],
 ["if(l.mode==='math')return mathMaterial(l.math).map(w=>({...w,weight:w.weight*materialPreference(w,l)}));","if(l.mode==='math')return mathMaterial(l.math,materialLevel(l)).map(w=>attachMaterialProfile(w,l));"],
 ["l.selectionMode==='approved'?undefined:l.materialDifficulty","l.selectionMode==='approved'||materialLevel(l)===6?undefined:materialLevel(l) as 1|2|3|4|5"]
]);
changes('src/speech-difficulty.ts',[["level===5)return true;","level>=5)return true;"]]);
changes('src/settings/difficulty.ts',[
 ["import {pronunciationLevel} from '../speech-difficulty.ts';","import type {MaterialDifficulty} from '../material-difficulty-profile.ts';"],
 ["export const DIFFICULTY_LABELS=", "export const MATERIAL_DIFFICULTY_LABELS=['Очень простая','Простая','Средняя','Сложная','Очень сложная','Любая'] as const;\nexport const DIFFICULTY_LABELS="],
 ["material:Difficulty,play:Difficulty","material:MaterialDifficulty,play:Difficulty"],
 ["const effort=1+(material-1)*.12","const effort=1+((material===6?3:material)-1)*.12"]
]);
edit('src/settings/difficulty.ts',s=>s.slice(0,s.indexOf('export function materialPreference'))+"export function materialPreference(_w:Word,_l:Learning):number{return 1;}\n"+s.slice(s.indexOf('export function recommendedSeconds')));
changes('src/material-selection.ts',[
 ["import type {Word}","import {difficultyShares,lexicalShares} from './material-difficulty-profile.ts';\nimport type {Word}"],
 ["while(result.length<count){let n=rng()*pool.reduce((sum,w)=>sum+w.weight**2,0);let i=pool.length-1;for(let j=0;j<pool.length;j++){n-=pool[j].weight**2;if(n<0){i=j;break;}}result.push(pool.splice(i,1)[0]);}return result;",
  "while(result.length<count){\n  const profile=pool.find(w=>w.selectionProfile)?.selectionProfile;\n  let eligible=pool;\n  if(profile){\n   const shares=(profile.lexical?lexicalShares:difficultyShares)[profile.level-1];\n   const groups=shares.map((share,i)=>({share,rows:pool.filter(w=>w.selectionProfile?.band===i+1)})).filter(g=>g.share>0&&g.rows.length);\n   if(groups.length){let draw=rng()*groups.reduce((sum,g)=>sum+g.share,0);let g=groups.at(-1)!;for(const x of groups){draw-=x.share;if(draw<0){g=x;break;}}eligible=g.rows;}\n   else {const below=pool.filter(w=>(w.selectionProfile?.band??5)<=profile.level);const band=below.length?Math.max(...below.map(w=>w.selectionProfile?.band??5)):Math.min(...pool.map(w=>w.selectionProfile?.band??5));eligible=pool.filter(w=>(w.selectionProfile?.band??5)===band);}\n  }\n  let n=rng()*eligible.reduce((sum,w)=>sum+w.weight**2,0);let chosen=eligible.at(-1)!;for(const w of eligible){n-=w.weight**2;if(n<0){chosen=w;break;}}\n  result.push(pool.splice(pool.findIndex(w=>w.id===chosen.id),1)[0]);\n }return result;"]
]);
changes('src/settings/SettingsAlbumContext.tsx',[
 ["import {gameRecommendations", "import type {MaterialDifficulty} from '../material-difficulty-profile.ts';\nimport {gameRecommendations"],
 ["setMaterialLevel:(n:Difficulty)","setMaterialLevel:(n:MaterialDifficulty)"],
 ["material:null as Difficulty|null","material:6 as MaterialDifficulty"],
 ["material:Difficulty|null;play:Difficulty|null;chooseMaterial:(n:Difficulty)","material:MaterialDifficulty;play:Difficulty|null;chooseMaterial:(n:MaterialDifficulty)"],
 ["selected.get(port.game)?.material??null","selected.get(port.game)?.material??6"]
]);
changes('src/visual/compositions/SettingsLayout.tsx',[
 ["import {DIFFICULTY_LABELS,type Difficulty}","import type {MaterialDifficulty} from '../../material-difficulty-profile.ts';\nimport {MATERIAL_DIFFICULTY_LABELS,DIFFICULTY_LABELS,type Difficulty}"],
 ["material:Difficulty|null;play:Difficulty|null","material:MaterialDifficulty|null;play:Difficulty|null"],
 ['<DifficultyField label="Сложность материала" value={album.material} onChange={album.chooseMaterial}/>','<fieldset className="v-difficulty"><QuantitySlider sliderOnly label="Сложность материала" value={album.material} min={1} max={6} valueText={MATERIAL_DIFFICULTY_LABELS[album.material-1]} onChange={n=>album.chooseMaterial(n as MaterialDifficulty)}/></fieldset>']
]);
changes('src/reading.ts',[
 ["import {readingPhenomena}","import {materialLevel,readingLengths,readingPatternBands} from './material-difficulty-profile.ts';\nimport {readingPhenomena}"],
 [" CV:'Прямые: согласный + гласный',"," VV:'Гласный + гласный',\n CV:'Прямые: согласный + гласный',"],
 [" CVC:'Согласный + гласный + согласный'"," CVC:'Согласный + гласный + согласный',\n CCCV:'Три согласных + гласный',CCVC:'Два согласных + гласный + согласный',CVCC:'Согласный + гласный + два согласных',VCCC:'Гласный + три согласных'"],
 ["export const readingOptions=(l:Learning):ReadingOptions=>({available:alphabet,required:[],min:3,max:Infinity,excludeClusters:false,...l.reading});","export const readingOptions=(l:Learning):ReadingOptions=>{const level=materialLevel(l),profile=l.mode==='reading'&&level<6?readingLengths[level-1]:[2,Infinity];const simple=l.mode==='reading'&&level<=2;return {available:alphabet,required:[],min:profile[0],max:profile[1],excludeClusters:simple,withoutVowelReduction:simple,withoutConsonantChanges:simple,splitSyllables:l.mode==='reading'&&level<=3,...l.reading};};"],
 ["export const effectivePatterns=(l:Learning):Pattern[]=>(l.syllablePatterns??['CV','VC']).filter(p=>!(l.reading?.excludeClusters&&['CCV','VCC'].includes(p)));","export const effectivePatterns=(l:Learning):Pattern[]=>(l.syllablePatterns??(l.mode==='reading'?(Object.keys(syllablePatterns) as Pattern[]):['CV','VC'])).filter(p=>!(l.reading?.excludeClusters&&p.includes('CC')));"],
 [" const r=readingOptions(l),text=textOf(w.label),letters=[...text];"," const r={...readingOptions(l),min:l.reading?.min??2,max:l.reading?.max??Infinity,excludeClusters:l.reading?.excludeClusters??false,withoutVowelReduction:l.reading?.withoutVowelReduction??false,withoutConsonantChanges:l.reading?.withoutConsonantChanges??false},text=textOf(w.label),letters=[...text];"],
 ["  for(const label of texts){","  if(texts.length>2400){const step=Math.ceil(texts.length/2400);texts=texts.filter((_,i)=>i%step===0);}\n  for(const label of texts){"],
 [" if(!l.reading?.splitSyllables)return upper;"," if(!readingOptions(l).splitSyllables)return upper;"]
]);
changes('src/ReadingSettings.tsx',[
 ["reading:{...r,...part}","reading:{...l.reading,...part}"],
 ["min={3} max={Math.max(3,maximum)} from={Math.max(3,Math.min(r.min,maximum))} to={Math.max(3,Math.min(r.max,maximum))}","min={2} max={Math.max(2,maximum)} from={Math.max(2,Math.min(r.min,maximum))} to={Math.max(2,Math.min(r.max,maximum))}"],
 ["onChange={e=>setL({...l,reading:{...r,excludeClusters:e.target.checked},syllablePatterns:e.target.checked?patterns.filter(p=>p!=='CCV'&&p!=='VCC'):patterns})}","onChange={e=>update({excludeClusters:e.target.checked})}"],
 ["disabled={r.excludeClusters&&['CCV','VCC'].includes(p)}","disabled={l.reading?.excludeClusters&&p.includes('CC')}"]
]);
edit('src/TextDisplaySettings.tsx',s=>"import {readingOptions} from './reading.ts';\n"+s.replace("checked={!!l.reading?.splitSyllables}","checked={!!readingOptions(l).splitSyllables}"));
changes('src/task-presets.ts',[
 ["math:{kind:'examples',target:10,add:true","math:{kind:'examples',add:true"]
]);
console.log('Patched shared selection, reading and six-level UI');

changes('src/MathSettingsPanel.tsx',[
 ["import {defaultMath,MATH_STOPS}","import {effectiveMathSettings,MATH_STOPS,MATH_ANSWER_STOPS,MAX_PRODUCT}"],
 ["const m={...defaultMath,...l.math};","const m=effectiveMathSettings(l.math,l.materialDifficulty??6),max=m.multiply?MAX_PRODUCT:1000,stops=m.multiply?MATH_ANSWER_STOPS:MATH_STOPS;"],
 ["math:{...m,...patch}","math:{...l.math,...patch}"],
 ["values={MATH_STOPS.filter(value=>value>=2)} label=\"Состав числа от–до\" min={2} max={1000}","values={MATH_STOPS.filter(value=>value>=2&&value<=20)} label=\"Состав числа от–до\" min={2} max={20}"],
 ["values={[0,...MATH_STOPS]} label=\"Ответы в диапазоне\" min={m.includeZero!==false?0:1} max={1000}","values={[0,...stops]} label=\"Ответы в диапазоне\" min={m.includeZero!==false?0:1} max={max}"],
 ["max={1000} values={MATH_STOPS}","max={max} values={stops}"],
 ["  <Choice className=\"v-choice check\" kind=\"switch\" label=\"Включить 0\"","  {l.math?.target!==undefined&&<button type=\"button\" className=\"v-control-button v-button v-button--secondary\" onClick={()=>setL({...l,math:{...l.math,target:undefined,from:undefined}})}>Автоматический диапазон</button>}\n  <Choice className=\"v-choice check\" kind=\"switch\" label=\"Включить 0\""]
]);
changes('src/ReadingSettings.tsx',[
 [' {kinds.includes(\'syllables\')&&<details',' {l.mode===\'reading\'&&(l.reading?.min!==undefined||l.reading?.max!==undefined||l.reading?.excludeClusters!==undefined||l.reading?.withoutVowelReduction!==undefined||l.reading?.withoutConsonantChanges!==undefined||l.reading?.splitSyllables!==undefined||l.syllablePatterns!==undefined)&&<button type="button" className="v-control-button v-button v-button--secondary" onClick={()=>setL({...l,reading:{...(l.reading?.available!==undefined?{available:l.reading.available}:{}),...(l.reading?.required!==undefined?{required:l.reading.required}:{})},syllablePatterns:undefined})}>Автоматические настройки сложности</button>}\n {kinds.includes(\'syllables\')&&<details']
]);
// A default task is not a manually locked numeric range.
changes('src/exercise-types.ts',[["limit?:number;","limit?:number;limitManual?:boolean;"]]);
changes('src/task-presets.ts',[["limit:7};","limit:7,limitManual:false};"]]);
changes('src/ExerciseSettings.tsx',[
 ["import {useEffect,useMemo}","import {effectiveExerciseLimit} from './math-material.ts';\nimport {useEffect,useMemo}"],
 ["const o:ExerciseOptions=l.exercise||","const raw:ExerciseOptions=l.exercise||"],
 [" const update=(part:Partial<ExerciseOptions>)=>setL({...l,exercise:{...o,...part,game}});"," const o:ExerciseOptions={...raw,limit:effectiveExerciseLimit(raw,l.materialDifficulty??6)};\n const update=(part:Partial<ExerciseOptions>)=>setL({...l,exercise:{...raw,...part,game}});"],
 ["limit:id==='composition'?7:10,seed:","limit:id==='composition'?7:10,limitManual:false,seed:"],
 ["max={o.task==='number-quantity'?10:20}","max={o.task==='number-quantity'||o.task==='composition'?20:1000}"],
 ["Math.min(o.task==='number-quantity'?10:20,Number(e.target.value))),target:undefined","Math.min(o.task==='number-quantity'||o.task==='composition'?20:1000,Number(e.target.value))),limitManual:true,target:undefined"]
]);
changes('src/learning.ts',[
 ["import {mathMaterial,type MathSettings}","import {mathMaterial,exerciseGenerationLimit,type MathSettings}"],
 ["generateExerciseWords(material,l.exercise,","generateExerciseWords(material,{...l.exercise,limit:exerciseGenerationLimit(l.exercise,materialLevel(l))},"],
 [").map(w=>({...w,weight:w.weight*materialPreference(w,l)}));}if(l.mode==='math')",").map(w=>attachMaterialProfile(w,l));}if(l.mode==='math')"]
]);
changes('src/exercise-generator.ts',[
 ["const result:Word[]=[],limit=Math.max(2,Math.min(20,o.limit??(o.task==='composition'?7:10))),seed=o.seed??0;","const result:Word[]=[],limit=Math.max(2,Math.min(['composition','number-quantity'].includes(o.task)?20:1000,o.limit??(o.task==='composition'?7:10))),seed=o.seed??0;"],
 ["const w=base(String(n));","const w={...base(String(n)),mathBand:(o.task==='composition'?(n<=3?1:n<=5?2:n<=7?3:n<=9?4:5):o.task==='number-quantity'?(n<=3?1:n<=5?2:n<=7?3:n<=10?4:5):n<=5?1:n<=10?2:n<=20?3:n<=100?4:5) as 1|2|3|4|5};"],
 ["&&n<=10){const q=quantity(n);","&&n<=20){const q=quantity(n);"]
]);
changes('src/MaterialSettings.tsx',[
 ["exercise:{task:'composition',game,limit:l.math.target}","exercise:{task:'composition',game,limit:l.math.target,limitManual:l.math.target!==undefined}"],
 ["reading:{splitSyllables:l.reading?.splitSyllables}","reading:l.reading?.splitSyllables===undefined?undefined:{splitSyllables:l.reading.splitSyllables}"]
]);
changes('src/settings/task-catalog.ts',[
 ["materialDifficulty:1 as const,gameDifficulty:1 as const","materialDifficulty:6 as const,gameDifficulty:1 as const"]
]);
// Matching uses the common weighted sampler for any profiled material.
changes('src/game-controllers/MatchingController.tsx',[
 ["learning.mode==='reading'?balancedPick","(learning.mode==='reading'||displayCandidates.some(g=>g.elements[0].word.selectionProfile))?balancedPick"]
]);
console.log('Patched math panels and exercise defaults');

changes('src/reading.ts',[
 ["materialLevel,readingLengths,readingPatternBands","materialLevel,readingLengths"],
 ["readingLengths[level-1]","readingLengths[Math.min(4,level-1)]"]
]);
changes('src/learning.ts',[
 ["import {materialPreference} from './settings/difficulty.ts';\n",""]
]);
// Old tests assert the previous hard cutoff; now verify actual selection instead.
changes('tests/pedagogical-difficulty.test.ts',[
 ["initialLearning,learningPool,type Learning","initialLearning,learningPool,balancedPick,type Learning"],
 ["learningPool([frame,rupor,table,outside],defaultFilters,both).map(w=>w.id)","balancedPick(learningPool([frame,rupor,table,outside],defaultFilters,both),1,both).map(w=>w.id)"],
 ["assert.equal(learningPool(values,defaultFilters,lex).length,2);","assert.equal(balancedPick(learningPool(values,defaultFilters,lex),2,lex).every(w=>!['пуф','трон'].includes(w.label)),true);"],
 ["assert.equal(learningPool(values,defaultFilters,{...lex,materialDifficulty:4}).length,3);","assert.equal(balancedPick(learningPool(values,defaultFilters,{...lex,materialDifficulty:4}),3,{...lex,materialDifficulty:4}).every(w=>w.label!=='трон'),true);"]
]);
