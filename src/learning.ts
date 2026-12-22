import {queryMatches,queryBalancedPick,type QueryConstraint} from './query-constraints.ts';
import type {Language} from './settings/attributes.ts';
import {longStructure} from './syllable-structure.ts';
import {matchesTopicSelection} from './settings/topic-navigation.ts';
import {withinMaterialLevel} from './material-eligibility.ts';
import {attachMaterialProfile,materialLevel,type MaterialDifficulty} from './material-difficulty-profile.ts';
import {meetsDifficulty} from './speech-difficulty.ts';
import {generateExerciseWords} from './exercise-generator.ts';
import type {ExerciseOptions} from './exercise-types.ts';
import {mathMaterial,exerciseGenerationLimit,type MathSettings} from './math-material.ts';
import {contentKinds,effectivePatterns,matchesReading,materialCandidates,syllableChains,syllableChainLength,type ReadingOptions,type ContentKind,type Pattern} from './reading.ts';
import type {Word,Filters,SoundOccurrence as MaterialSoundOccurrence} from './material-types.ts';
import {pickWords,materialSelectionBand} from './material-selection.ts';
import {hasROpposition,canSelectAutomatically,isCanonicalMaterial,materialWeight} from './material-policy.ts';
export const groups:Record<string,string[]>={'Ранний онтогенез':['м',"м'",'н',"н'",'п',"п'",'б',"б'",'т',"т'",'д',"д'",'к',"к'",'г',"г'",'х',"х'",'в',"в'",'ф',"ф'"],'Гласные':['а','о','у','ы','э','и'],'Свистящие':['с',"с'",'з',"з'",'ц'],'Шипящие':['ш','ж',"ч'","щ'"],'Соноры':["й'",'р',"р'",'л',"л'"]};
export const positions=['начало','середина','конец','после согласного','перед согласным','несколько вхождений'];
export type SoundOccurrence=MaterialSoundOccurrence;
export type SoundPreference='exclude'|'neutral'|'prefer';
export type SoundRule={allowAssimilation?:boolean;allowLetterMismatch?:boolean;allowWrittenTarget?:boolean;repeatPreference?:SoundPreference;clusterPreference?:SoundPreference;positions:string[];clusters:string[]|null;clusterDirections?:('before'|'after')[];atLeastTwo?:boolean;excludeMultiple?:boolean;searchClusters?:'any'|'only'|'without'};
export type Learning={queryConstraint?:QueryConstraint;namingLanguage?:Language;sceneView?:'outline'|'silhouette'|'same';riddleSource?:Learning;distractorMode?:'similar'|'varied';gameDifficulty?:1|2|3|4|5|6;gameDifficultyResolved?:1|2|3|4|5;materialDifficulty?:MaterialDifficulty;math?:Partial<MathSettings>;targetSlots?:Partial<Record<Pattern,number[]>>;reading?:Partial<ReadingOptions>;contentKinds?:ContentKind[];syllablePatterns?:Pattern[];syllableChainLength?:number;categoryPaths?:string[];categoryPathsExact?:boolean;exercise?:ExerciseOptions;mode:'exercise'|'any'|'lexical'|'automation'|'differentiation'|'structure'|'search'|'reading'|'math';searchTarget?:'sound'|'letter';sounds:string[];rules:Record<string,SoundRule>;preferShared:boolean;sharedSoundPreference?:SoundPreference;excludedSounds?:string[];exclusionsEdited?:boolean;topics?:string[];subtopics?:Record<string,string[]>;additional?:{learning:Learning;filters:Filters;title?:string}[];exclusions?:{learning:Learning;filters:Filters;excludeBy?:'topic'|'letter'|'sound'|'structure'}[];selectionMode?:'automatic'|'approved';approvedWordIds?:string[]};
export const initialLearning:Learning={materialDifficulty:6,mode:'any',sounds:[],rules:{},preferShared:false,excludedSounds:[]};
export const defaultSoundRule=(mode:Learning['mode']):SoundRule=>({
  positions:mode==='search'?['начало','середина','конец']:['начало','середина','конец','после согласного','перед согласным'],
  clusters:null,clusterDirections:['before','after'],atLeastTwo:false,searchClusters:'any'
});
const hasCluster=(o:SoundOccurrence)=>Boolean(o.before||o.after);
const validForAutomation=(o:SoundOccurrence)=>(o.eligibility===undefined||o.eligibility==='eligible');
function matchesCluster(o:SoundOccurrence,sound:string,rule:SoundRule):boolean {
  if(!hasCluster(o))return false;
  const direction=rule.clusterDirections||['before','after'];
  const applicable=(o.before && direction.includes('before')?[(o.before+sound)]:[])
    .concat(o.after && direction.includes('after')?[sound+o.after]:[]);
  if(applicable.length===0)return false;
  return rule.clusters===null||applicable.some(x=>rule.clusters!.includes(x));
}
const pairedVoicing:Record<string,string>={б:'п',п:'б',в:'ф',ф:'в',г:'к',к:'г',д:'т',т:'д',ж:'ш',ш:'ж',з:'с',с:'з'};
const baseSound=(s:string)=>s.replace(/'/g,'');
const pairedSound=(s:string)=>{const other=pairedVoicing[baseSound(s)];return other?other+(s.endsWith("'")?"'":''):null;};
const softnessPair=(s:string)=>'бвгдзклмнпрстфх'.includes(baseSound(s))?(s.endsWith("'")?baseSound(s):s+"'"):null;
const alignedMismatch=(o:SoundOccurrence)=>o.eligibility==='letter_sound_mismatch'&&o.alignment==='aligned'&&!!o.letter;
type TargetOccurrence={sound:string;occurrence:SoundOccurrence;alternative?:'assimilation'|'heard'|'written'};
/** Only selection is extended by the two opt-ins. The actual transcription is never rewritten. */
export function soundTargetOccurrences(w:Word,s:string,rule:SoundRule):TargetOccurrence[]{
 const rows:TargetOccurrence[]=[];
 for(const o of w.sounds?.[s]||[]){
  if(validForAutomation(o))rows.push({sound:s,occurrence:o});
  else if(rule.allowAssimilation&&o.eligibility==='before_soft_consonant')rows.push({sound:s,occurrence:o,alternative:'assimilation'});
  else if(rule.allowLetterMismatch&&alignedMismatch(o))rows.push({sound:s,occurrence:o,alternative:'heard'});
 }
 const soft=softnessPair(s);
 if(rule.allowAssimilation&&soft)for(const o of w.sounds?.[soft]||[])if(o.eligibility==='before_soft_consonant'&&o.alignment==='aligned'&&o.letter===baseSound(s))rows.push({sound:soft,occurrence:o,alternative:'assimilation'});
 const other=pairedSound(s);
 if(rule.allowWrittenTarget&&other)for(const o of w.sounds?.[other]||[])if(alignedMismatch(o)&&o.letter===baseSound(s))rows.push({sound:other,occurrence:o,alternative:'written'});
 return rows;
}
export function soundAlternativeExamples(words:Word[],s:string){
 const groups={assimilation:{examples:new Set<string>(),sounds:new Set<string>(),letters:new Set<string>(),count:0},heard:{examples:new Set<string>(),sounds:new Set<string>(),letters:new Set<string>(),count:0},written:{examples:new Set<string>(),sounds:new Set<string>(),letters:new Set<string>(),count:0}};
 const rule={...defaultSoundRule('automation'),allowAssimilation:true,allowLetterMismatch:true,allowWrittenTarget:true};
 for(const w of words){if(w.speechName||w.dataDisputed||w.aliasOf)continue;const found=new Set<keyof typeof groups>();for(const row of soundTargetOccurrences(w,s,rule)){if(!row.alternative)continue;const group=groups[row.alternative];if(group.examples.size<3)group.examples.add(w.label);group.sounds.add(row.sound);if(row.occurrence.letter)group.letters.add(row.occurrence.letter);found.add(row.alternative);}for(const kind of found)groups[kind].count++;}
 return groups;
}
const isSpeechSelection=(l:Learning)=>['automation','differentiation','reading'].includes(l.mode)&&l.sounds.length>0;
const presentTargetCount=(w:Word,s:string,rule:SoundRule)=>Math.max(w.sounds?.[s]?.length||0,soundTargetOccurrences(w,s,rule).length);
function soundRestriction(w:Word,s:string,rule:SoundRule):boolean{
 if(rule.repeatPreference==='exclude'&&presentTargetCount(w,s,rule)>1)return false;
 if(rule.clusterPreference==='exclude'&&[...(w.sounds?.[s]||[]),...soundTargetOccurrences(w,s,rule).map(r=>r.occurrence)].some(hasCluster))return false;
 return true;
}
function sharedTargets(w:Word,l:Learning){return l.sounds.filter(s=>presentTargetCount(w,s,l.rules[s]||defaultSoundRule(l.mode))>0).length;}
function soundSelectionPriority(w:Word,l:Learning):number{
 if(w.syllableParts?.length)return Math.max(...w.syllableParts.map(part=>soundSelectionPriority(part,l)));
 if(!isSpeechSelection(l))return 1;
 let score=0;
 for(const s of l.sounds){const r=l.rules[s]||defaultSoundRule(l.mode),rows=soundTargetOccurrences(w,s,r);if(r.repeatPreference==='prefer'&&rows.length>1)score++;if(r.clusterPreference==='prefer'&&rows.some(x=>matchesCluster(x.occurrence,x.sound,r)))score++;}
 if(l.sharedSoundPreference==='prefer'&&sharedTargets(w,l)>1)score++;
 return 1+Math.min(3,score);
}
export function matchesSound(w:Word,s:string,learning:Learning):boolean{
 if(w.syllableParts?.length)return w.syllableParts.some(part=>matchesSound(part,s,learning));
  const searching=learning.mode==='search';
  const rule=learning.rules[s]||defaultSoundRule(learning.mode);
  if(searching&&learning.searchTarget==='letter'){
    const letters=w.letters?.[s]||[];
    if(rule.atLeastTwo&&letters.length<2)return false;
    return letters.some(o=>rule.positions.includes(o.position||''));
  }
  const all=w.sounds?.[s]||[];
  const occurrences=searching?all.map(occurrence=>({sound:s,occurrence})):soundTargetOccurrences(w,s,rule);
  if(rule.repeatPreference===undefined&&rule.atLeastTwo&&occurrences.length<2)return false;
  if(rule.repeatPreference===undefined&&rule.excludeMultiple&&all.length>=2)return false;
  if(!searching&&!soundRestriction(w,s,rule))return false;
  if(searching){
    // Position is independent of consonant clusters for pure sound search.
    return occurrences.some(({occurrence:o})=>{
      if(!rule.positions.includes(o.position))return false;
      if(rule.searchClusters==='only'&&!hasCluster(o))return false;
      if(rule.searchClusters==='without'&&hasCluster(o))return false;
      if(rule.searchClusters==='only'&&!matchesCluster(o,s,rule))return false;
      return true;
    });
  }
  return occurrences.some(({sound,occurrence:o})=>{
    const cluster=hasCluster(o);
    // Automation: ordinary beginning/middle/end only for isolated sounds.
    // Any cluster (including at word boundaries) belongs ONLY to "стечения".
    if(!cluster)return rule.positions.includes(o.position);
    const selected=rule.positions.includes('стечения')||
      (rule.positions.includes('после согласного')&&Boolean(o.before))||
      (rule.positions.includes('перед согласным')&&Boolean(o.after));
    return selected&&matchesCluster(o,sound,rule);
  });
}
export function containsExcludedSound(w:Word,sound:string):boolean{
 if(w.syllableParts?.length&&w.syllableParts.some(part=>containsExcludedSound(part,sound)))return true;
 if(w.phonemes?.includes(sound)||(w.sounds?.[sound]?.length||0)>0)return true;
 // Contextual softening is not permission to bypass exclusion of the underlying hard sound.
 return !sound.endsWith("'")&&Boolean(w.sounds?.[sound+"'"]?.some(o=>o.eligibility==='before_soft_consonant'));
}
// Count selected sound identities across the complete answer, independent of position filters.
export function singleTarget(w:Word,targets:string[]){
 let found:string|undefined;
 for(const s of targets){
  if(!containsExcludedSound(w,s))continue;
  if(found&&found!==s)return undefined;
  found=s;
 }
 return found;
}
export function matchesMaterial(w:Word,f:Filters,l:Learning,applyDifficulty=true):boolean {
 if(w.speechName)return false;
 if(w.syllableParts?.length)return ['reading','automation','differentiation'].includes(l.mode)&&contentKinds(l).includes('syllables')&&w.syllableParts.length===syllableChainLength(l)&&w.syllableParts.every(part=>matchesMaterial(part,f,l,applyDifficulty));
 const long=f.longStructures?longStructure(w.label):-1;
 const structure=long>=0?f.longStructures!.includes(long):w.type===null?f.untyped:f.types.includes(w.type);
 const topics=l.topics??(f.topic?[f.topic]:[]);
 const lexical=l.categoryPaths!==undefined?matchesTopicSelection(w.categories,l.categoryPaths!,l.categoryPathsExact):topics.length>0&&topics.some(t=>w.topic===t&&(!l.subtopics?.[t]?.length||l.subtopics[t].includes(w.subcategory||'')));
 const contentAllowed=['reading','automation','differentiation'].includes(l.mode)?contentKinds(l).includes(w.materialKind||'words')&&(w.materialKind!=='syllables'||effectivePatterns(l).includes(w.syllablePattern as Pattern)):!w.materialKind;
 const base=contentAllowed&&(l.mode==='reading'?matchesReading(w,l)&&(!!w.materialKind||structure)&&(!!w.materialKind||!l.sounds.length||l.sounds.some(s=>matchesSound(w,s,l))):l.mode==='any'?true:l.mode==='lexical'?lexical:l.mode==='structure'?structure:(w.materialKind==='syllables'||structure)&&l.sounds.some(s=>matchesSound(w,s,l)));
 const forbidden=(l.exclusionsEdited===false?[]:l.excludedSounds||[]).filter(s=>!l.sounds.includes(s));
 const exclusionsAllowed=l.mode==='reading'&&!l.sounds.length||!forbidden.length||(!!w.phonemes&&!forbidden.some(s=>containsExcludedSound(w,s)));
 const soundAllowed=exclusionsAllowed&&(!isSpeechSelection(l)||(l.sounds.every(s=>soundRestriction(w,s,l.rules[s]||defaultSoundRule(l.mode)))&&(l.sharedSoundPreference!=='exclude'||sharedTargets(w,l)<2)));
 const allowed=base&&(!f.noOpposition||l.mode!=='automation'||l.sounds[0]!=='р'||!hasROpposition(w));
 const speech=(mode:Learning['mode'])=>mode==='automation'||mode==='differentiation';
 const cross=(r:Learning)=>l.mode==='lexical'&&speech(r.mode)||speech(l.mode)&&r.mode==='lexical';
 const inherited=(r:Learning):Learning=>({...r,materialDifficulty:l.materialDifficulty??r.materialDifficulty,selectionMode:l.selectionMode??r.selectionMode});
 const additional=l.additional||[],parallel=additional.filter(r=>!cross(r.learning)),combined=additional.filter(r=>cross(r.learning));
 const primary=allowed&&(!applyDifficulty||meetsDifficulty(w,{...l,topics}));
 const other=parallel.some(r=>matchesMaterial(w,r.filters,inherited(r.learning),applyDifficulty));
 const shared=!combined.length||combined.some(r=>matchesMaterial(w,r.filters,inherited(r.learning),applyDifficulty));
 return soundAllowed&&(primary||other)&&shared&&!(l.exclusions||[]).some(r=>matchesMaterial(w,r.filters,r.learning,false));
}
export function learningPool(words:Word[],f:Filters,l:Learning,automatic=true):Word[]{
 if(l.namingLanguage&&l.mode==='lexical'){
  const lang=l.namingLanguage;
  return learningPool(words,f,{...l,namingLanguage:undefined},automatic).flatMap(w=>{
   const t=w.translations?.[lang];
   return t?.text&&!t.disputed&&w.variants?.length?[{...w,label:t.text}]:[];
  });
 }
 const manual=!automatic||l.selectionMode==='approved';
 const profileLearning=manual?{...l,selectionMode:'approved' as const}:l;
 // Pure arithmetic does not inspect the dictionary at all.
 if(l.mode==='math')return mathMaterial(l.math,manual?6:materialLevel(l)).map(w=>attachMaterialProfile(w,profileLearning)).filter(withinMaterialLevel);
 if(l.mode==='exercise'&&l.exercise&&(['composition','neighbors','parity'].includes(l.exercise.task)||l.exercise.task==='comparison'&&!l.exercise.quantityPictures))return generateExerciseWords([],{...l.exercise,limit:exerciseGenerationLimit(l.exercise,manual?6:materialLevel(l))},manual||materialLevel(l)===6?undefined:materialLevel(l) as 1|2|3|4|5,[],profileLearning).filter(withinMaterialLevel);
 const aliases=new Map(words.filter(w=>w.aliasOf).map(w=>[w.id,w.aliasOf!]));
 const approved=l.selectionMode==='approved'?new Set((l.approvedWordIds||[]).map(id=>aliases.get(id)??id)):null;
 const profile=(w:Word)=>attachMaterialProfile(w,profileLearning);
 const selected=(w:Word)=>isCanonicalMaterial(w)&&(!approved||approved.has(w.formOf??w.id))&&(manual||canSelectAutomatically(w));
 // Secondary lexical choices from the catalog use paths, just like the primary topic.
 // Let matchesMaterial apply the union and the common exclusions to both.
 const extraTopics=l.mode==='lexical'?l.additional?.filter(r=>r.learning.mode==='lexical'):undefined;
 const inCategory=(w:Word)=>!l.categoryPaths?.length||l.mode==='reading'&&!!w.materialKind||matchesTopicSelection(w.categories,l.categoryPaths,l.categoryPathsExact)
  ||extraTopics?.some(({learning:r})=>matchesTopicSelection(w.categories,r.categoryPaths??[],r.categoryPathsExact))===true;
 if(l.mode==='exercise'){
  if(!l.exercise)return [];
  const material=l.exercise.task==='riddles'&&l.riddleSource
   ?learningPool(words,f,{...l.riddleSource,materialDifficulty:l.materialDifficulty,riddleSource:undefined},automatic).filter(w=>w.riddles?.length)
   :words.filter(w=>selected(w)&&inCategory(w)&&(!l.queryConstraint||queryMatches(w,l.queryConstraint,l))).map(profile).filter(withinMaterialLevel);
  return generateExerciseWords(material,{...l.exercise,limit:exerciseGenerationLimit(l.exercise,manual?6:materialLevel(l))},manual||materialLevel(l)===6?undefined:materialLevel(l) as 1|2|3|4|5,words,profileLearning).filter(withinMaterialLevel);
 }
 const speechModes=['reading','automation','differentiation','structure','search'];
 const speech=speechModes.includes(l.mode)||l.additional?.some(r=>speechModes.includes(r.learning.mode));
 const canonicalById=new Map(words.filter(w=>!w.aliasOf).map(w=>[w.id,w]));
 const variants=words.filter(w=>w.aliasOf&&w.formRole&&canonicalById.has(w.aliasOf)).flatMap(w=>{
  const base=canonicalById.get(w.aliasOf!)!;
  if(!speech&&(!['any','lexical'].includes(l.mode)||base.variants?.length||!w.variants?.length))return [];
  return [{...w,aliasOf:undefined,formOf:base.id,weight:w.formWeight??base.weight,categories:base.categories,topic:base.topic,subcategory:base.subcategory}];
 });
 const raw=materialCandidates([...words,...variants],l),length=syllableChainLength(l);
 const source=length>1&&['reading','automation','differentiation'].includes(l.mode)&&contentKinds(l).includes('syllables')?[...raw.filter(w=>w.materialKind!=='syllables'),...syllableChains(raw.filter(w=>w.materialKind==='syllables'&&inCategory(w)&&matchesMaterial(w,f,l,false)),length)]:raw;
 const candidates=source.filter(w=>(!l.queryConstraint||queryMatches(w,l.queryConstraint,l))&&selected(w)&&inCategory(w)&&matchesMaterial(w,f,l,false)).map(profile).filter(withinMaterialLevel).map(w=>(l.mode==='lexical'||l.additional?.some(r=>r.learning.mode==='lexical'))?{...w,weight:materialWeight(w,true)}:w).filter(w=>manual||canSelectAutomatically(w));
 const grouped=new Map<string,Word>();
 for(const w of candidates){const key=w.formOf??w.id,previous=grouped.get(key);
  if(!previous||(!previous.variants?.length&&w.variants?.length)||Boolean(previous.variants?.length)===Boolean(w.variants?.length)&&w.weight>previous.weight)grouped.set(key,w);
 }
 return [...grouped.values()].map(w=>{const priority=soundSelectionPriority(w,l);return priority>1?{...w,selectionPriority:priority}:w});
}
/** Keep words and generated syllables near 50:50 whenever both kinds are enabled.
 * Reallocate only when one eligible kind is genuinely too small; do not repeat IDs.
 */
export function balancedPick(pool:Word[],count:number,l:Learning,rng=Math.random):Word[]{
 const eligible=pool.filter(withinMaterialLevel),level=materialLevel(l);
 if(l.queryConstraint)return queryBalancedPick(eligible,count,l.queryConstraint,l,rng);
 if(level<6&&l.selectionMode!=='approved'){
  const preferred=eligible.filter(w=>!w.selectionProfile||w.selectionProfile.band<=level);
  if(preferred.length>=count)return balancedWithin(preferred,count,l,rng);
  const reserve=eligible.filter(w=>w.selectionProfile&&w.selectionProfile.band>level);
  if(eligible.length<count)throw Error('Недостаточно подходящего по возрасту материала. Уменьшите количество карточек.');
  return [...balancedWithin(preferred,preferred.length,l,rng),...balancedWithin(reserve,count-preferred.length,l,rng)];
 }
 return balancedWithin(eligible,count,l,rng);
}
function balancedWithin(pool:Word[],count:number,l:Learning,rng:()=>number):Word[]{
 if(count===0)return [];
 if(l.mode==='reading'&&contentKinds(l).includes('letters')){const groups=contentKinds(l).map(kind=>pool.filter(w=>(w.materialKind||'words')===kind));const selected:Word[]=[];while(selected.length<count){let added=false;for(const group of groups){if(selected.length>=count)break;const remaining=group.filter(w=>!selected.some(s=>s.id===w.id));if(remaining.length){selected.push(pickWords(remaining,1,rng)[0]);added=true;}}if(!added)throw Error('Недостаточно материала');}return selected;}
 if(contentKinds(l).includes('words')&&contentKinds(l).includes('syllables')){
  const words=pool.filter(w=>w.materialKind!=='syllables');
  const syllables=pool.filter(w=>w.materialKind==='syllables');
  const syllableCount=Math.min(syllables.length,Math.max(count-words.length,Math.round(count/2)));
  if(syllableCount>0&&syllableCount<count){
   const selected=[...soundBalancedPick(words,count-syllableCount,l,rng),...soundBalancedPick(syllables,syllableCount,l,rng)];
   for(let i=selected.length-1;i>0;i--){const j=Math.min(i,Math.floor(rng()*(i+1)));[selected[i],selected[j]]=[selected[j],selected[i]];}
   return selected;
  }
 }
 return soundBalancedPick(pool,count,l,rng);
}
function soundBalancedPick(pool:Word[],count:number,l:Learning,rng=Math.random){if(!['automation','differentiation'].includes(l.mode)||l.sounds.length<2)return pickWords(pool,count,rng);const left=(l.selectionMode==='approved'?pool:pool.filter(canSelectAutomatically)).slice();if(left.length<count)throw Error('Недостаточно слов');const credits=Object.fromEntries(l.sounds.map(s=>[s,0]));const result:Word[]=[];while(result.length<count){const available=l.sounds.filter(s=>left.some(w=>matchesSound(w,s,l)));const min=Math.min(...available.map(s=>credits[s]));const targets=available.filter(s=>credits[s]===min);let candidates=left.filter(w=>targets.some(s=>matchesSound(w,s,l)));if(l.sharedSoundPreference===undefined&&l.preferShared){const shared=candidates.filter(w=>l.sounds.filter(s=>matchesSound(w,s,l)).length>1);if(shared.length)candidates=shared;}const word=pickWords(candidates,1,rng)[0];result.push(word);left.splice(left.findIndex(w=>w.id===word.id),1);const covered=l.sounds.filter(s=>matchesSound(word,s,l));for(const s of covered)credits[s]+=1/covered.length;}return result;}
export function layoutRows(count:number,columns:number){const rows=Array(Math.ceil(count/columns)).fill(columns);let missing=rows.length*columns-count;for(let i=0;missing;i++,missing--)rows[i%2===0?rows.length-1-Math.floor(i/2):Math.floor(i/2)]--;return rows;}

/** Typical *possible* phonemic confusions, not a diagnosis for a particular child.
 * Keep this central: the same suggestions serve selection and Conveyor distractors.
 * Sources: Russian Ministry of Education methodological guide 07-2627 (2020),
 * and published logopedic differential-pair guidance (see docs/sound-confusions.md).
 */
const soundConfusions:Record<string,string[]>={
 'а':['о'],'о':['а','у'],'у':['о'],'ы':['и'],'и':['ы'],
 'м':["м'",'н'],"м'":['м',"н'"],'н':["н'",'м'],"н'":['н',"м'"],
 'п':["п'",'б'],"п'":['п',"б'"],'б':["б'",'п'],"б'":['б',"п'"],
 'т':["т'",'д','ц'],"т'":['т',"д'","ч'"],
 'д':["д'",'т'],"д'":['д',"т'"],
 'к':["к'",'г','х'],"к'":['к',"г'","х'"],
 'г':["г'",'к'],"г'":['г',"к'"],
 'х':["х'",'к'],"х'":['х',"к'"],
 'в':["в'",'ф','л'],"в'":['в',"ф'","л'"],
 'ф':["ф'",'в','с'],"ф'":['ф',"в'","с'"],
 'с':["с'",'з','ш','ц',"щ'",'ф'],
 "с'":['с',"з'",'ц',"щ'","ч'","ф'"],
 'з':["з'",'с','ж'],
 "з'":['з',"с'","ж"],
 'ц':['с',"с'","ч'",'т'],
 'ш':['с','ж',"щ'","ч'"],
 'ж':['з','ш',"щ'"],
 "ч'":["т'","щ'",'ц',"с'"],
 "щ'":["с'",'ш',"ч'"],
 "й'":["л'",'р',"р'"],
 'р':["р'",'л',"л'","й'"],
 "р'":['р','л',"л'","й'"],
 'л':["л'",'р',"р'",'в',"в'","й'"],
 "л'":['л','р',"р'","й'","в'"]
};
// Suggestions for automatic selection, not a universal diagnosis. Teachers can
// edit any exclusion without having it silently restored.
const lateOntogenesisSounds=[
 ...groups['Свистящие'],...groups['Шипящие'],...groups['Соноры']
];
const additionalConfusions:Record<string,string[]>={
 'с':['ж'], "с'":['ж'],
 'з':['ш',"ч'","щ'"], "з'":['ш',"ч'","щ'"]
};
/** Similar sounds used for close Conveyor distractors. Ontogenetic exclusions
 * are deliberately NOT included: an unmastered sound need not be confusable.
 */
export function typicalConfusions(sound:string):string[]{
 const pairs=[...(soundConfusions[sound]||[]),...(additionalConfusions[sound]||[])];
 if(groups['Шипящие'].includes(sound))pairs.push(...groups['Свистящие']);
 return [...new Set(pairs)].filter(s=>s!==sound);
}
export function defaultOpposition(sound:string):string[]{
 const suggested=typicalConfusions(sound);
 if(groups['Свистящие'].includes(sound))suggested.push('р',"р'",'л');
 // Early: vowels and consonants in the early group. Late: sibilants,
 // affricates and sonorants, including Й in the project-specific grouping.
 if(groups['Ранний онтогенез'].includes(sound)||groups['Гласные'].includes(sound)){
  suggested.push(...lateOntogenesisSounds);
 }
 return [...new Set(suggested)].filter(s=>s!==sound);
}

/** Suggested exclusions follow the selected target(s) until the teacher edits them.
 * Explicit exclusions must not be silently restored after a teacher unchecks them.
 */
export function changeTargetSound(l:Learning,sound:string,checked:boolean):Learning{
 const sounds=checked?(l.mode==='automation'?[sound]:[...new Set([...l.sounds,sound])]):l.sounds.filter(s=>s!==sound);
 // Undefined means legacy state: explicit existing exclusions are manual.
 // False marks recommendations computed by the picker, not user edits.
 const manual=l.exclusionsEdited===true||(l.exclusionsEdited===undefined&&Boolean(l.excludedSounds?.length));
 const excludedSounds=(manual?(l.excludedSounds||[]):[...new Set(sounds.flatMap(defaultOpposition))]).filter(s=>!sounds.includes(s));
 return {...l,sounds,excludedSounds,exclusionsEdited:manual};
}
export function confirmSoundSelection(draft:Learning):Learning{
 const sounds=[...new Set(draft.sounds)];
 const clean={...draft,sounds,rules:Object.fromEntries(Object.entries(draft.rules).filter(([sound])=>sounds.includes(sound))),excludedSounds:(draft.excludedSounds||[]).filter(sound=>!sounds.includes(sound))};
 return sounds.length===1?changeTargetSound({...clean,mode:'automation'},sounds[0],true):{...clean,mode:sounds.length>1?'differentiation':'automation'};
}

