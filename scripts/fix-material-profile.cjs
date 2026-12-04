'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
function edit(p,fn){const old=fs.readFileSync(p,'utf8'),next=fn(old.replaceAll('\r\n','\n'));assert.notEqual(next,old,'No change: '+p);fs.writeFileSync(p,next);}
function r(s,a,b){assert(s.includes(a),'Missing patch anchor: '+a.slice(0,200));return s.replace(a,b);}
function changes(p,pairs){edit(p,s=>pairs.reduce((x,[a,b])=>r(x,a,b),s));}
changes('src/material-difficulty-profile.ts',[
 ["function lexicalBand(w:Word,l:Learning):MaterialBand{\n const age=w.acquisitionAge;\n const familiarity=age!==undefined?(age<=3?1:age<=5?2:age<=7?3:age<=12?4:5):w.weight>=75?1:w.weight>=55?2:w.weight>=35?3:w.weight>=15?4:5;\n return Math.max(familiarity,relevantCategoryTypicality(w,l)??1) as MaterialBand;\n}","export function familiarityBand(w:Word):MaterialBand{\n const age=w.acquisitionAge;\n const ageBand=typeof age==='number'&&Number.isFinite(age)?(age<=3?1:age<=5?2:age<=7?3:age<=12?4:5):1;\n const weightBand=w.weight>=75?1:w.weight>=55?2:w.weight>=35?3:w.weight>=15?4:5;\n return Math.max(ageBand,weightBand) as MaterialBand;\n}\nfunction lexicalBand(w:Word,l:Learning):MaterialBand{\n return Math.max(familiarityBand(w),relevantCategoryTypicality(w,l)??1) as MaterialBand;\n}"],
 ["const bands:number[]=[];\n for(const r of speech)","const bands:number[]=[];\n // A short word is not necessarily a familiar word. Letters, generated syllables,\n // and mathematical material are not lexical concepts.\n const isWord=!w.materialKind&&!w.mathBand&&!['math'].includes(l.mode);\n if(isWord)bands.push(familiarityBand(w));\n for(const r of speech)"],
 ["if(reading)bands.push(readingBand(w));","if(reading)bands.push(readingBand(w));\n if(isWord&&l.mode==='exercise'&&l.categoryPaths?.length)bands.push(relevantCategoryTypicality(w,l)??1);\n if(isWord&&l.mode==='exercise'&&['sound-analysis','sound-count','first-sound','last-sound','hard-soft','voiced-voiceless','sound-presence','stressed-vowel','syllable-count','syllable-schema','same-first','same-last'].includes(l.exercise?.task||''))bands.push(syllableDifficulty(w.phonemes||[])??5);"],
 ["lexical:lex.length>0&&!speech.length&&!reading","lexical:!speech.length&&!reading&&(lex.length>0||l.mode==='any'||l.mode==='exercise'&&!w.mathBand)"]
]);
changes('src/learning.ts',[
 ["import {pickWords} from './material-selection.ts';","import {pickWords,materialSelectionBand} from './material-selection.ts';"],
 ["const material=words.filter(w=>(!approved||approved.has(w.id))&&(!l.categoryPaths?.length||w.categories?.some(p=>l.categoryPaths!.includes(p))));return generateExerciseWords(material,","const material=words.filter(w=>isCanonicalMaterial(w)&&(!approved||approved.has(w.id))&&(!automatic||canSelectAutomatically(w)||Boolean(approved?.has(w.id)))&&(!l.categoryPaths?.length||w.categories?.some(p=>l.categoryPaths!.some(c=>p===c||p.startsWith(c+'/'))))).map(w=>attachMaterialProfile(w,l)).sort((a,b)=>materialSelectionBand(a)-materialSelectionBand(b)||b.weight-a.weight);return generateExerciseWords(material,"],
 [".map(w=>attachMaterialProfile(w,l));}if(l.mode==='math')",".map(w=>w.selectionProfile?w:attachMaterialProfile(w,l));}if(l.mode==='math')"],
 [".map(w=>(l.mode==='lexical'||l.additional?.some(r=>r.learning.mode==='lexical'))?{...w,weight:materialWeight(w,true)}:w).map(w=>attachMaterialProfile(w,l))",".map(w=>attachMaterialProfile(w,l)).map(w=>(l.mode==='lexical'||l.additional?.some(r=>r.learning.mode==='lexical'))?{...w,weight:materialWeight(w,true)}:w)"],
 ["export function balancedPick(pool:Word[],count:number,l:Learning,rng=Math.random):Word[]{\n","export function balancedPick(pool:Word[],count:number,l:Learning,rng=Math.random):Word[]{\n const level=materialLevel(l);\n if(level<6&&l.selectionMode!=='approved'&&pool.some(w=>w.selectionProfile)){\n  const eligible=pool.filter(canSelectAutomatically),base=eligible.filter(w=>materialSelectionBand(w)<=level);\n  if(base.length>=count)return balancedWithin(base,count,l,rng);\n  // Exhaust the available lower/equal bands BEFORE balancing a harder reserve.\n  const selected=balancedWithin(base,base.length,l,rng);\n  const rest=eligible.filter(w=>materialSelectionBand(w)>level);\n  for(let band=level+1;band<=5&&selected.length<count;band++){\n   const rows=rest.filter(w=>materialSelectionBand(w)===band);\n   selected.push(...balancedWithin(rows,Math.min(rows.length,count-selected.length),l,rng));\n  }\n  if(selected.length<count)throw Error('Недостаточно материала');\n  return selected;\n }\n return balancedWithin(pool,count,l,rng);\n}\nfunction balancedWithin(pool:Word[],count:number,l:Learning,rng:()=>number):Word[]{\n if(count===0)return [];\n"]
]);
changes('src/material-selection.ts',[
 ["export function pickWords(","export const materialSelectionBand=(w:Word):number=>w.selectionProfile?.band??5;\nexport const materialSelectionExcess=(w:Word):number=>w.selectionProfile?Math.max(0,w.selectionProfile.band-w.selectionProfile.level):0;\nexport function materialFallbackKey(words:readonly Word[],level:number,manual=false):string{\n if(manual||level>=6)return '';\n return words.filter(w=>w.selectionProfile?.level===level&&materialSelectionExcess(w)>0).map(w=>w.id+':'+w.selectionProfile!.band).sort().join('|');\n}\n/** Use actual sample size, not the mere availability of reserve words. */\nexport function preferredMaterialOrder(words:Word[],count:number,rng=Math.random):Word[]{\n const pool=words.filter(canSelectAutomatically),profile=pool.find(w=>w.selectionProfile)?.selectionProfile;\n if(!profile)return [...pool].map(w=>({w,r:rng()})).sort((a,b)=>a.r-b.r).map(x=>x.w);\n const first=pickWords(pool,Math.min(count,pool.length),rng),ids=new Set(first.map(w=>w.id));\n const rest=pool.filter(w=>!ids.has(w.id)).map(w=>({w,r:rng()})).sort((a,b)=>materialSelectionExcess(a.w)-materialSelectionExcess(b.w)||a.r-b.r).map(x=>x.w);\n return [...first,...rest];\n}\nexport function pickWords("]
]);
changes('src/design-system/usePreparedMaterial.tsx',[
 ["import {shuffled} from '../matching.ts';","import {preferredMaterialOrder} from '../material-selection.ts';"],
 ["...shuffled(words.filter(w=>w.weight>0&&!chosen.includes(w.id)))","...preferredMaterialOrder(words.filter(w=>w.weight>0&&!chosen.includes(w.id)),Math.max(0,limit-chosen.length))"],
 ["[words,priority,revision]","[words,priority,revision,limit]"],
 ["return {words:!kind?words:","return {manual:priority?.source===words&&!!priority.ids.length,words:!kind?words:"]
]);
changes('src/game-controllers/ConveyorController.tsx',[
 ["const positives=useMemo(()=>learning.mode==='exercise'?suitable:condition==='material'?classifiedUniverse.filter(w=>suitableIds.has(w.id)):","const positives=useMemo(()=>learning.mode==='exercise'?suitable:condition==='material'?suitable.filter(w=>classifiedUniverse.some(c=>c.id===w.id)):"]
]);
changes('src/task-material-policy.ts',[
 ["import {pickWords} from './material-selection.ts';","import {pickWords,materialSelectionExcess} from './material-selection.ts';\nimport {attachMaterialProfile} from './material-difficulty-profile.ts';"],
 ["const mode=l.distractorMode||'similar',pool=distinctCaptions(words).filter(w=>validDistractor(w,l)&&(mode!=='varied'||distractorRank(w,l)!==0));","const mode=l.distractorMode||'similar',pool=distinctCaptions(words.map(w=>attachMaterialProfile(w,l))).filter(w=>validDistractor(w,l)&&(mode!=='varied'||distractorRank(w,l)!==0));"],
 ["const active=weights.map((w,i)=>bins[i].length?w:0);let r=rng()*active.reduce((a,b)=>a+b,0),i=0;while(i<3&&(active[i]===0||r>=active[i]))r-=active[i++];\n   const word=pickUniqueMaterial(bins[i],1,w=>w.id,rng,w=>w.weight)[0];","const eligible=bins.flatMap((b,i)=>weights[i]>0?b:[]);if(!eligible.length)break;\n   const excess=Math.min(...eligible.map(materialSelectionExcess));\n   const tier=bins.map(b=>b.filter(w=>materialSelectionExcess(w)===excess));\n   const active=weights.map((w,i)=>tier[i].length?w:0);let r=rng()*active.reduce((a,b)=>a+b,0),i=0;while(i<3&&(active[i]===0||r>=active[i]))r-=active[i++];\n   const word=pickUniqueMaterial(tier[i],1,w=>w.id,rng,w=>w.weight,w=>w)[0];"]
]);
changes('src/material-policy.ts',[
 [" const seen=new Set<string>();\n return words.filter(word=>{const caption=word.label.normalize('NFC').toLowerCase();if(seen.has(caption))return false;seen.add(caption);return true;});"," const seen=new Map<string,Word>();\n for(const word of words){const caption=word.label.normalize('NFC').toLowerCase(),prior=seen.get(caption);if(!prior||word.selectionProfile&&prior.selectionProfile&&word.selectionProfile.band<prior.selectionProfile.band)seen.set(caption,word);}\n return [...seen.values()];"]
]);
changes('src/sorting.ts',[
 ["import {pickWords} from './material-selection.ts';","import {pickWords,materialSelectionExcess} from './material-selection.ts';"],
 ["function assign(strict:boolean):Map<number,Word>|null{","function assign(strict:boolean,maxExcess:number):Map<number,Word>|null{"],
 ["   for(const w of shuffled[group]){\n    if(strict","   for(const w of shuffled[group]){\n    if(materialSelectionExcess(w)>maxExcess)continue;\n    if(strict"],
 ["const assigned=assign(true)||assign(false);","let assigned:Map<number,Word>|null=null;\n for(let excess=0;excess<=4&&!assigned;excess++)assigned=assign(true,excess)||assign(false,excess);"]
]);
changes('src/game-controllers/MatchingController.tsx',[
 ["import { initialLearning, learningPool, balancedPick }","import {attachMaterialProfile} from '../material-difficulty-profile.ts';\nimport { initialLearning, learningPool, balancedPick }"],
 ["familyGroups(words,families,'Животный мир',size)","familyGroups(words.map(w=>attachMaterialProfile(w,learning)),families,'Животный мир',size)"],
 ["balancedPick(displayCandidates.map(g=>({...g.elements[0].word,id:g.id})),","balancedPick(displayCandidates.map(g=>{const members=g.elements.map(e=>e.word);const hardest=members.reduce((a,b)=>(b.selectionProfile?.band??0)>(a.selectionProfile?.band??0)?b:a);return {...hardest,id:g.id};}),"]
]);
changes('src/settings/SettingsAlbumContext.tsx',[
 ["import type {MaterialDifficulty}","import {materialFallbackKey} from '../material-selection.ts';\nimport type {MaterialDifficulty}"],
 ["quantity:number;preview?:boolean;","quantity:number;selection?:Word[];manualSelection?:boolean;preview?:boolean;"],
 ["material:MaterialDifficulty;play:Difficulty|null;chooseMaterial:","material:MaterialDifficulty;materialFallback:boolean;play:Difficulty|null;chooseMaterial:"],
 [" const estimate=levels.material"," const actualLevel=port.learning.materialDifficulty??6;\n const fallbackKey=materialFallbackKey(port.selection||[],actualLevel,port.manualSelection||port.learning.selectionMode==='approved');\n const [materialFallback,setMaterialFallback]=useState(false);\n useEffect(()=>{setMaterialFallback(Boolean(fallbackKey));if(!fallbackKey)return;const timeout=window.setTimeout(()=>setMaterialFallback(false),3500);return()=>window.clearTimeout(timeout);},[actualLevel,fallbackKey]);\n const estimate=levels.material"],
 ["value={{...port,...levels,taskSelected:","value={{...port,...levels,material:actualLevel,materialFallback:materialFallback&&!!fallbackKey,taskSelected:"]
]);
changes('src/settings/GameSettings.tsx',[
 ["quantity:c.dimensions.columns*c.dimensions.rows,seconds:","quantity:c.dimensions.columns*c.dimensions.rows,selection:c.materialPreview.flatMap(v=>v.word?[v.word]:v.selectionWord?[v.selectionWord]:[]),seconds:"],
 ["quantity:c.pairs,preview:","quantity:c.pairs,selection:c.selection,manualSelection:c.manual||c.prepared.manual,preview:"],
 ["quantity:c.groups.reduce((n,g)=>n+g.count,0),seconds:","quantity:c.groups.reduce((n,g)=>n+g.count,0),selection:c.previewItems.map(v=>v.word),manualSelection:c.previewOverride?.source===c.preparation,seconds:"],
 ["quantity:c.count,seconds:o.seconds,timed:o.timed,lives:o.withLives,lifeCount:o.lifeCount,setSeconds:o.setSeconds,setMaterialLevel:n=>c.setLearning(l=>({...l,materialDifficulty:n})),setGameProfile:(r,m)=>{if(!m?.quantity)c.setCount(Math.max(1,Math.min(r.quantity,c.maxCount)))","quantity:c.count,selection:c.groups.flatMap(g=>g.elements.map(e=>e.word)),manualSelection:c.mode==='manual'||c.chosenGroups?.source===c.candidates||c.prepared.manual,seconds:o.seconds,timed:o.timed,lives:o.withLives,lifeCount:o.lifeCount,setSeconds:o.setSeconds,setMaterialLevel:n=>c.setLearning(l=>({...l,materialDifficulty:n})),setGameProfile:(r,m)=>{if(!m?.quantity)c.setCount(Math.max(1,Math.min(r.quantity,c.maxCount)))"],
 ["quantity:c.count,seconds:o.seconds,timed:o.timed,lives:o.withLives,lifeCount:o.lifeCount,setSeconds:o.setSeconds,setMaterialLevel:n=>c.setLearning(l=>({...l,materialDifficulty:n})),setGameProfile:(r,m)=>{if(!m?.quantity)c.setCount(c.material==='math'","quantity:c.count,selection:c.preparation.deck.flatMap(v=>v.word?[v.word]:v.selectionWord?[v.selectionWord]:[]),manualSelection:!!c.manualIds,seconds:o.seconds,timed:o.timed,lives:o.withLives,lifeCount:o.lifeCount,setSeconds:o.setSeconds,setMaterialLevel:n=>c.setLearning(l=>({...l,materialDifficulty:n})),setGameProfile:(r,m)=>{if(!m?.quantity)c.setCount(c.material==='math'"],
 ["quantity:c.count,seconds:o.seconds,timed:o.timed,lives:o.withLives,lifeCount:o.lifeCount,setSeconds:o.setSeconds,setMaterialLevel:n=>c.setLearning(l=>({...l,materialDifficulty:n})),setGameProfile:(r,m)=>{if(!m?.quantity)c.setCount(c.learning.exercise","quantity:c.count,selection:c.pool,manualSelection:c.manual?.source===c.candidates,seconds:o.seconds,timed:o.timed,lives:o.withLives,lifeCount:o.lifeCount,setSeconds:o.setSeconds,setMaterialLevel:n=>c.setLearning(l=>({...l,materialDifficulty:n})),setGameProfile:(r,m)=>{if(!m?.quantity)c.setCount(c.learning.exercise"]
]);
changes('src/visual/compositions/SettingsLayout.tsx',[
 ['<fieldset className="v-difficulty"><QuantitySlider sliderOnly label="Сложность материала"','<fieldset className="v-difficulty" style={{position:"relative"}}>{album.materialFallback&&<div role="status" className="v-material-difficulty-notice" style={{position:"absolute",bottom:"100%",left:0,right:0,zIndex:10,padding:"8px 10px",borderRadius:8,background:"#fff4d8",color:"#594516",fontSize:12,boxShadow:"0 2px 8px #0002",pointerEvents:"none"}}>Из-за недостатка материала добавлены слова более высокой сложности</div>}<QuantitySlider sliderOnly label="Сложность материала"']
]);
// Sorting answers constrain the result, not the size of the minuend.
changes('src/math-material.ts',[
 ["const cap=Math.min(1000,limit);","const cap=o.answerOnly&&o.subtract?Math.min(1000,Math.max(limit+20,limit*2)):Math.min(1000,limit);"]
]);
// Existing tests represent pre-revision data. Accept only precisely authorized migrations,
// and check the new ownership/relationship scope instead of removing assertions.
changes('tests/pack60-import.test.ts',[
 ["const report=read('outputs/pack60-20261127-audit.json'),runtime=read('public/library.json');","const report=read('outputs/pack60-20261127-audit.json'),runtime=read('public/library.json'),migration=read('editorial/library-normalization-20261204.json');"],
 ["runtime.find((e:any)=>e.id===r.word_id)?.variants.some((v:any)=>v.src===r.src)","runtime.find((e:any)=>e.id===(migration.removed.find((x:any)=>x.id===r.word_id)?.target_id??r.word_id))?.variants.some((v:any)=>v.src===r.src)"]
]);
changes('tests/library-topic-review.test.ts',[
 ["['сервант','сотейник','личи','спатифиллум']","['сервант','сотейник','личи']"],
 ["assert(runtime.find(e=>e.label===l).categories.every(p=>p.startsWith('Расширенный словарь/')));","assert(runtime.find(e=>e.label===l).categories.every(p=>p.startsWith('Расширенный словарь/')));\n assert(!runtime.some(e=>['сансевиерия','скалярия','спатифиллум','хлорофитум'].includes(e.label)));"]
]);
changes('tests/editorial-gaps-published.test.ts',[
 [" const graph=read('public/semantic-graph.json');"," const graph=read('public/semantic-graph.json');\n const migration=read('editorial/reports/library-normalization-20261204.json');\n const merged=new Map(migration.merged.map((r:any)=>[r.id,r.target_id]));"],
 ["  assert.equal(r?.approval?.usable_for_generation,true,row.id);","  if(!r){\n   const old=migration.removed_relations.find((x:any)=>x.id===row.id);assert(old&&old.approval?.usable_for_generation===true&&old.provenance?.source==='zabavograd_editorial',row.id);\n   const endpoints=[old.subject?.id,old.object?.id];\n   const owners=db.entries.filter((e:any)=>endpoints.includes(e.id)||endpoints.some(id=>merged.get(id)===e.id));\n   const scopes=owners.flatMap((e:any)=>[...(e.illustrations?.senses||[]).flatMap((s:any)=>(s.variants||[]).flatMap((v:any)=>v.scoped_relations||[])),...(e.variant_context_templates||[]).flatMap((v:any)=>v.scoped_relations||[])]);\n   assert(scopes.some((s:any)=>s.source_relation_id===row.id&&endpoints.some(id=>(merged.get(id)??id)===s.target_id)), 'Migrated scoped relation missing '+row.id);\n   continue;\n  }\n  assert.equal(r?.approval?.usable_for_generation,true,row.id);"]
]);
changes('tests/settings-album.test.ts',[
 ["?.preset?.learning.materialDifficulty,1);","?.preset?.learning.materialDifficulty,6);"]
]);
changes('tests/pedagogical-difficulty.test.ts',[
 ["opposition:[],weight:70,images:0,sounds:","opposition:[],weight:90,acquisitionAge:2.5,images:0,sounds:"]
]);
console.log('Fixed profile bypasses, actual selection notification, and deployment regressions');
