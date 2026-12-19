import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {exerciseTasks} from '../src/task-registry.ts';
import {generateExerciseWords,countingImage} from '../src/exercise-generator.ts';
import {learningPool,initialLearning} from '../src/learning.ts';
import {defaultFilters} from '../src/model.ts';
import type {Word} from '../src/material-types.ts';
import type {ExerciseOptions} from '../src/exercise-types.ts';
const require=createRequire(import.meta.url),{db,sha256}=require('./library-source.cjs').readSource();
const runtime=JSON.parse(readFileSync('public/library.json','utf8')) as Word[];
const all=runtime.filter(w=>!w.aliasOf&&!w.dataDisputed&&w.weight>0);
const canonical=db.entries.filter((e:any)=>e.language==='ru'&&e.kind==='word'&&!e.same_lexical_meaning_as&&!e.editorial?.disputed&&!['disputed','rejected'].includes(e.editorial?.status));
const pictured=all.filter(w=>w.variants?.length),nouns=all.filter(w=>['noun','NOUN'].includes(w.partOfSpeech||''));
const has=(w:Word,k:string)=>Boolean(w.translations?.[k]?.text&&!w.translations[k].disputed);
const langs=['en','fr','es','de'];
const metrics:Record<string,(w:Word)=>boolean>={
 image:w=>!!w.variants?.length,partOfSpeech:w=>!!w.partOfSpeech,age:w=>Number.isFinite(w.acquisitionAge),phonemes:w=>!!w.phonemes?.length,stress:w=>!!w.stressSyllable&&!!w.stressedVowel,syllableType:w=>!!w.syllableStructure?.code,legacySyllableType:w=>w.type!==null,category:w=>!!w.categories?.length,inflections:w=>!!Object.keys(w.inflections||{}).length,
 grammar:w=>!!Object.keys(w.grammar||{}).length,relations:w=>!!w.relations?.length,diminutive:w=>!!(w.verifiedForms?.diminutive||w.suggestedForms?.diminutive),plural:w=>!!(w.verifiedForms?.plural||w.suggestedForms?.plural||w.inflections?.nomn_plur),countForms:w=>!!w.countForms,gender:w=>!!w.gender,quantityImage:w=>!!countingImage(w),
 allFour:w=>langs.every(l=>has(w,l)),...Object.fromEntries(langs.map(l=>['translation_'+l,(w:Word)=>has(w,l)]))
};
const cover=(rows:Word[])=>({total:rows.length,...Object.fromEntries(Object.entries(metrics).map(([k,fn])=>[k,rows.filter(fn).length]))});
const groups={all:cover(all),pictured:cover(pictured),nouns:cover(nouns),picturedNouns:cover(nouns.filter(w=>w.variants?.length)),age3:cover(all.filter(w=>Number.isFinite(w.acquisitionAge)&&w.acquisitionAge!<=3)),age5:cover(all.filter(w=>Number.isFinite(w.acquisitionAge)&&w.acquisitionAge!<=5)),age7:cover(all.filter(w=>Number.isFinite(w.acquisitionAge)&&w.acquisitionAge!<=7))};
const topics=[...new Set(all.flatMap(w=>(w.categories||[]).filter(c=>!c.includes('/Вспомогательные'))))].sort();
const topicCoverage=topics.map(topic=>({topic,...cover(all.filter(w=>w.categories?.some(c=>c===topic||c.startsWith(topic+'/'))))}));
const rootTopics=topicCoverage.filter(t=>!t.topic.includes('/'));
const relationCounts:Record<string,number>={};for(const r of require('./semantic-review.cjs').validateExport(db).relations)relationCounts[r.type]=(relationCounts[r.type]||0)+1;
const frameCounts={frames:(db.speech_frames||[]).length,verbs:new Set((db.speech_frames||[]).map((f:any)=>f.verb_id)).size,allVerbs:canonical.filter((e:any)=>e.part_of_speech==='verb').length};
const tasks=[];const weak=[];
for(const task of exerciseTasks.filter(t=>t.status==='available')){
 for(const game of task.games){
  const presentations=task.presentations.filter(p=>p==='word'||p==='image');
  for(const presentation of presentations){
   const languages=task.id==='translation'?langs:[undefined];
   for(const language of languages){
    const o={task:task.id,game,presentation,language,limit:10,level:'sounds',sound:'р'} as ExerciseOptions;
    for(const level of [2,3,6] as const){
     const learning={...initialLearning,mode:'exercise' as const,materialDifficulty:level,exercise:o};
     const rows=learningPool(runtime,defaultFilters,learning);
     const groups=new Map<string,number>();for(const w of rows){const key=w.exercise?.group||w.answer||'';groups.set(key,(groups.get(key)||0)+1);}
     const distinctSources=new Set(rows.map(w=>w.exercise?.sourceId||w.id)).size;
     const playable=game==='sorting'?[...groups.values()].filter(n=>n>=2).length>=2:game==='conveyor'?rows.some(w=>w.exercise?.expected===true)&&rows.some(w=>w.exercise?.expected===false):rows.length>=(game==='memory'?3:game==='matching'?2:1);
     const row={task:task.id,game,presentation,language:language||null,level,rows:rows.length,distinctSources,groups:groups.size,playable};tasks.push(row);if(!playable)weak.push(row);
    }
   }
  }
 }
}
const soundCoverage=[];for(const sound of ['р',"р'",'л',"л'",'с',"с'",'з',"з'",'ц','ш','ж','ч','щ','к',"к'",'г',"г'",'х','в',"в'",'ф',"ф'",'т',"т'",'д',"д'",'б',"б'",'п',"п'",'м',"м'",'н',"н'"]){
 const learning={...initialLearning,mode:'automation' as const,sounds:[sound]};
 for(const level of [1,2,3,6] as const){const pool=learningPool(runtime,defaultFilters,{...learning,materialDifficulty:level});soundCoverage.push({sound,level,words:pool.length,images:pool.filter(w=>w.variants?.length).length});}
}
const missing=all.filter(w=>w.variants?.length||w.acquisitionAge!==undefined&&w.acquisitionAge<=7).map(w=>({id:w.id,label:w.label,age:w.acquisitionAge,weight:w.weight,partOfSpeech:w.partOfSpeech,categories:w.categories,missing:Object.entries(metrics).filter(([k,fn])=>!fn(w)&&(!['diminutive','plural','countForms','gender','quantityImage'].includes(k)||['noun','NOUN'].includes(w.partOfSpeech||''))).map(([k])=>k)})).filter(w=>w.missing.length).sort((a,b)=>a.weight===b.weight?a.label.localeCompare(b.label,'ru'):b.weight-a.weight);
const riddleKeys=[...new Set([...Object.keys(db),...canonical.flatMap((e:any)=>Object.keys(e))].filter(k=>/riddle|загад/i.test(k)))];
const report={schema:1,source_sha256:sha256,canonicalEntries:db.entries.length,canonicalWords:canonical.length,relations:db.relations.length,categories:db.categories.length,groups,relationCounts,frameCounts,riddleKeys,rootTopics,topicCoverage,soundCoverage,tasks,weak,missing,notes:['Playable is a minimum structural check, not a guarantee of visual quality. Age levels 2 and 3 correspond to up to 5 and 7 years. Sound analysis tested with R. Riddles outside canonical source are not counted. Missing fields are inventory, not automatic grounds for filling mass nouns or abstract concepts.']};
writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');
console.log('POTENTIAL '+JSON.stringify({canonicalEntries:report.canonicalEntries,canonicalWords:report.canonicalWords,groups,relationCounts,frameCounts,riddleKeys,weakCount:weak.length,taskCases:tasks.length,weakExamples:weak.filter(w=>w.level===6).slice(0,30),rootTopics:rootTopics.map(t=>({topic:t.topic,total:t.total,image:t.image,relations:t.relations}))}));
