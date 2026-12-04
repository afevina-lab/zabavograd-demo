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
