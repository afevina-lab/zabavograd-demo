import type {Word} from './material-types.ts';
import type {Learning,SoundRule,SoundOccurrence} from './learning.ts';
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
export const isSpeechSelection=(l:Learning)=>['automation','differentiation','reading'].includes(l.mode)&&l.sounds.length>0;
const presentTargetCount=(w:Word,s:string,rule:SoundRule)=>Math.max(w.sounds?.[s]?.length||0,soundTargetOccurrences(w,s,rule).length);
export function soundRestriction(w:Word,s:string,rule:SoundRule):boolean{
 if(rule.repeatPreference==='exclude'&&presentTargetCount(w,s,rule)>1)return false;
 if(rule.clusterPreference==='exclude'&&[...(w.sounds?.[s]||[]),...soundTargetOccurrences(w,s,rule).map(r=>r.occurrence)].some(hasCluster))return false;
 return true;
}
export function sharedTargets(w:Word,l:Learning){return l.sounds.filter(s=>presentTargetCount(w,s,l.rules[s]||defaultSoundRule(l.mode))>0).length;}
export function soundSelectionPriority(w:Word,l:Learning):number{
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
