import type {TextMaterial,Word,SoundOccurrence} from './material-types.ts';
import {createSpeechSemantics} from './speech-semantics.ts';
import type {SpeechGraph,RoleSelector,RoleConstraint} from './speech-semantics.ts';

export type SpeechRole={role:string;case:'nom'|'gen'|'dat'|'acc'|'ins'|'prep'|'none';preposition:string;required:boolean;allowed_entry_ids?:string[];selector?:RoleSelector};
export type SpeechFrame={id:string;verb_id:string;semantic_intent:string;roles:SpeechRole[];constraints?:RoleConstraint[]};
export type SpeechFrames={schema:'speech_frames_game_v1';frames:SpeechFrame[]};
export type SpeechToken={entryId:string;label:string;role:string;phonemes?:readonly string[]|null;eligibleSounds?:readonly string[];sounds?:Record<string,SoundOccurrence[]>;gramCase?:SpeechRole['case'];number?:'sing'|'plur'};
export type SpeechItem={kind:'phrase'|'sentence';text:string;tokens:SpeechToken[];frameId?:string;model?:string;relationIds?:string[];tense?:'present'|'past'|'future';number?:'sing'|'plur';coverage?:{words:number;sounds?:number;letters?:number;prepositions?:number;prepositionSounds?:number;prepositionLetters?:number}};
export function speechTextMaterial(item:SpeechItem):TextMaterial{
 return {
  text:item.text,unit:item.kind,
  source:{kind:'speech-constructor',entryIds:item.tokens.map(token=>token.entryId),
   frameId:item.frameId,model:item.model,relationIds:item.relationIds}
 };
}
export type SpeechOptions={kind:'phrase'|'sentence';limit?:number;maxAttempts?:number;maxWork?:number;anchorIds?:readonly string[];excludedEntryIds?:readonly string[];targetSound?:string;excludeSounds?:readonly string[];seed?:number;minWords?:number;maxWords?:number;targetSounds?:readonly string[];soundPosition?:string;targetLetters?:readonly string[];excludeLetters?:readonly string[];allTargets?:boolean;maxAge?:number;category?:string;categoryScope?:'any'|'all';frameIds?:readonly string[];expandAttributes?:boolean;includeGraphModels?:boolean;modelIds?:readonly string[];allowedLetters?:readonly string[];diverse?:boolean;diagnose?:boolean};
const cases={nom:'nomn',gen:'gent',dat:'datv',acc:'accs',ins:'ablt',prep:'loct'} as const;
const genders:Record<string,string>={'м':'masc','ж':'femn','ср':'neut',masc:'masc',femn:'femn',neut:'neut'};
const norm=(s:string)=>s.normalize('NFC').toLocaleLowerCase('ru').replace(/\u0301/g,'');
const canonicalSound=(s:string)=>['й','ч','щ'].includes(s)?s+"'":s;
const usable=(w:Word|undefined):w is Word=>!!w&&(w.weight>0||w.speechName?.usage==='child_speech_participant')&&!w.dataDisputed&&!w.aliasOf;
const noun=(w:Word|undefined):w is Word=>usable(w)&&w.partOfSpeech==='noun';
const verb=(w:Word|undefined):w is Word=>usable(w)&&w.partOfSpeech==='verb';
const adj=(w:Word|undefined):w is Word=>usable(w)&&w.partOfSpeech==='adjective';
function token(w:Word,label:string|undefined,role:string):SpeechToken|undefined{
 if(!label||!label.trim()||/\s/.test(label.trim()))return;
 const form=w.formMaterials?.[label];
 if(form?.dataDisputed)return;
 const base=norm(label)===norm(w.label),rawSounds=base?w.sounds:form?.sounds;
 const sounds=Object.fromEntries([...new Set(Object.keys(rawSounds||{}).map(canonicalSound))].map(s=>[s,Object.entries(rawSounds||{}).filter(([k])=>canonicalSound(k)===s).flatMap(([,v])=>v)]));
 const eligibleSounds=Object.entries(sounds).filter(([,occurrences])=>occurrences.some(o=>o.eligibility==='eligible')).map(([sound])=>sound);
 return {entryId:w.id,label,role,phonemes:(base?w.phonemes:form?.phonemes)?.map(canonicalSound),eligibleSounds,sounds};
}
function nominal(w:Word,r:SpeechRole['case'],role:string,requested?:'sing'|'plur'){
 if(r==='none')return;
 const number=requested||((w.grammar?.surface as {number?:string}|undefined)?.number==='plur'?'plur':'sing');
 const loc2=role==='location'&&r==='prep'&&number==='sing'?w.inflections?.loct2_sing:undefined;
 const t=token(w,loc2||w.inflections?.[cases[r]+'_'+number],role);return t?{...t,gramCase:r,number}:undefined;
}
function nominalNumbers(w:Word):('sing'|'plur')[]{
 if(w.speechName)return ['sing'];
 const base=(w.grammar?.surface as {number?:string}|undefined)?.number==='plur'||!w.inflections?.nomn_sing&&!!w.inflections?.nomn_plur?'plur':'sing';
 return w.autoQuantityAllowed===true&&w.inflections?.nomn_sing&&w.inflections?.nomn_plur?[base,base==='sing'?'plur':'sing']:[base];
}
function format(tokens:SpeechToken[],kind:SpeechOptions['kind']){
 const text=tokens.map(t=>t.label).join(' ');
 return kind==='sentence'?text.charAt(0).toLocaleUpperCase('ru')+text.slice(1)+'.':text;
}
function shuffled<T>(arr:readonly T[],seed:number):T[]{
 const out=[...arr];let s=seed|0;
 for(let i=out.length-1;i>0;i--){s=(Math.imul(s,1664525)+1013904223)|0;const j=(s>>>0)%(i+1);[out[i],out[j]]=[out[j],out[i]];}
 return out;
}
/** Index once per library revision. Only runtime-exported frames and typical
 * lexical facts participate. Drafts, unlisted participants and guessed forms
 * never substitute for unavailable data. No implicit subject inference. */
export function createSpeechConstructor(words:readonly Word[],data:SpeechFrames,graph?:SpeechGraph){
 if(data.schema!=='speech_frames_game_v1'||!Array.isArray(data.frames))throw Error('Некорректные грамматические рамки');
 const index=new Map(words.map(w=>[w.id,w]));
 const semantic=createSpeechSemantics(words,graph);
 const participantKey=(id:string)=>{const w=index.get(id);return w?.speechName?'name-family:'+w.speechName.family:id;};
 const samePerson=(id:string,used:ReadonlySet<string>)=>{if(used.has(id))return true;const w=index.get(id);return !!w?.speechName&&[...used].some(other=>{const o=index.get(other);return !!o?.speechName&&(participantKey(other)===participantKey(id)||norm(o.label)===norm(w.label));});};
 const nameRank=(id:string)=>index.get(id)?.speechName?.style==='short'?1:index.get(id)?.speechName?2:0;
 const pools=new Map(data.frames.map(f=>[f.id,new Map(f.roles.map(r=>[r.role,semantic.resolve(f.verb_id,r)]))]));
 const preps=new Map<string,Word[]>();
 for(const w of words)if(usable(w)&&w.partOfSpeech==='preposition'){
  const key=norm(w.label);preps.set(key,[...(preps.get(key)||[]),w]);
 }
 const adverb=(w:Word|undefined):w is Word=>usable(w)&&w.partOfSpeech==='adverb';
 const phoneticIndex=new Map<string,Set<string>>(),letterIndex=new Map<string,Set<string>>();
 function addIndex(map:Map<string,Set<string>>,key:string,id:string){const set=map.get(key)||new Set<string>();set.add(id);map.set(key,set);}
 for(const w of words.filter(usable))for(const form of [{label:w.label,sounds:w.sounds},...Object.values(w.formMaterials||{})]){for(const [sound,occ] of Object.entries(form.sounds||{}))if(occ.some(o=>o.eligibility==='eligible'))addIndex(phoneticIndex,canonicalSound(sound),w.id);for(const l of new Set(norm(form.label)))if(/[а-яё]/u.test(l))addIndex(letterIndex,l,w.id);}
 function targetIds(options:SpeechOptions){const out=new Set<string>();for(const s of [...(options.targetSounds||[]),...(options.targetSound?[options.targetSound]:[])])for(const id of phoneticIndex.get(canonicalSound(s))||[])out.add(id);for(const l of options.targetLetters||[])for(const id of letterIndex.get(norm(l))||[])out.add(id);return out;}
 const auxiliary=words.filter(w=>w.partOfSpeech==='verb'&&!w.dataDisputed&&!w.aliasOf&&norm(w.label)==='быть'&&!!(w.inflections?.future_3sg||w.inflections?.future_3pl));
 const attrs=words.filter(w=>noun(w)&&w.semanticFacts?.typicalAttributes?.length);
 // A time adjunct depends only on the immutable library revision, never on a participant.
 // Avoid repeatedly normalizing every dictionary entry for every sentence prefix.
 const timeTokens=new Map<NonNullable<SpeechItem['tense']>,SpeechToken>();
 for(const [tense,label] of [['past','вчера'],['present','сегодня'],['future','завтра']] as const){
  const matches=words.filter(w=>usable(w)&&norm(w.label)===label);
  const t=matches.length===1?token(matches[0],label,'circumstance'):undefined;
  if(t)timeTokens.set(tense,t);
 }
 function preposition(label:string):SpeechToken|undefined{
  if(!label)return;
  const matches=preps.get(norm(label));
  return matches?.length===1?token(matches[0],label,'preposition'):{entryId:'',label,role:'preposition'};
 }

 const attributeCache=new Map<string,SpeechToken[]>();
 function attributesFor(t:SpeechToken):SpeechToken[]{
  const k=[t.entryId,t.gramCase,t.number].join('|');const cached=attributeCache.get(k);if(cached)return cached;
  const w=index.get(t.entryId),out:SpeechToken[]=[];
  if(noun(w)&&t.gramCase&&t.gramCase!=='none'){
   const plural=t.number?t.number==='plur':(w.grammar?.surface as {number?:string}|undefined)?.number==='plur',gender=genders[w.gender||'']||genders[String(w.grammar?.gender||'')],animacy=w.grammar?.animacy;
   if(plural||gender){
    const base=cases[t.gramCase];let key=plural?base+'_plur':gender+'_'+base+'_sing';
    if(t.gramCase==='acc'&&(plural||gender==='masc')){
     if(animacy!=='anim'&&animacy!=='inan'){attributeCache.set(k,out);return out;}
     key+='_'+animacy;
    }
    for(const fact of w.semanticFacts?.typicalAttributes||[]){
     const a=index.get(fact.id),attribute=adj(a)?token(a,a.inflections?.[key],'attribute'):undefined;
     if(attribute)out.push(attribute);
    }
   }
  }
  attributeCache.set(k,out);return out;
 }
 type Gain=[number,number];
 const zero:Gain=[0,0],plus=(a:Gain,b:Gain):Gain=>[a[0]+b[0],a[1]+b[1]];
 function densityPlanner(options:SpeechOptions){
  const sounds=[...new Set([...(options.targetSounds||[]),...(options.targetSound?[options.targetSound]:[])].map(canonicalSound))],letters=(options.targetLetters||[]).map(norm);
  const targeted=!!(sounds.length||letters.length);
  const matchSound=(t:SpeechToken,s:string)=>!!(t.phonemes?.includes(s)&&t.eligibleSounds?.includes(s)&&(!options.soundPosition||t.sounds?.[s]?.some(o=>o.eligibility==='eligible'&&o.position===options.soundPosition)));
  const score=(t:SpeechToken):Gain=>t.role==='preposition'?zero:[sounds.length?(sounds.some(s=>matchSound(t,s))?3:-7):0,letters.length?(letters.some(l=>norm(t.label).includes(l))?3:-7):0];
  const boundToken=(t:SpeechToken,expand=!!options.expandAttributes):Gain=>{
   const g=score(t);if(!expand)return g;
   const a=attributesFor(t).map(score);
   return [g[0]+Math.max(0,...a.map(x=>x[0])),g[1]+Math.max(0,...a.map(x=>x[1]))];
  };
  const sum=(tokens:readonly SpeechToken[],expand=true):Gain=>tokens.reduce((a,t)=>plus(a,boundToken(t,expand&&!!options.expandAttributes)),zero);
  // Upper bounds are deliberately optimistic: different attributes may maximize
  // different dimensions, and a time adjunct may not fit the requested length.
  // Hence pruning cannot discard a valid final surface on density grounds.
  const possible=(g:Gain)=>!targeted||g[0]>=0&&g[1]>=0;
  const rank=(g:Gain)=>(sounds.length&&letters.length?Math.min(...g)*10:0)+g[0]+g[1];
  const timeGain=(tense?:SpeechItem['tense']):Gain=>{
   if(!tense||options.kind!=='sentence')return zero;
   const t=timeTokens.get(tense);if(!t)return zero;
   const g=score(t);return [Math.max(0,g[0]),Math.max(0,g[1])];
  };
  return {targeted,score,boundToken,sum,possible,rank,timeGain};
 }

 function* candidates(kind:SpeechOptions['kind'],seed:number,options:SpeechOptions,record:(k:string,n?:number)=>void):Generator<SpeechItem|null>{
  const targets=targetIds(options),priority=(ids:readonly string[])=>shuffled(ids,seed).sort((a,b)=>Number(targets.has(b))-Number(targets.has(a)));
  const planner=densityPlanner(options);
  function* forFrame(frame:SpeechFrame):Generator<SpeechItem|null>{
   if(options.frameIds?.length&&!options.frameIds.includes(frame.id))return;
   const v=index.get(frame.verb_id);if(!verb(v))return;
   const agent=frame.roles.find(r=>r.role==='agent');
   if(kind==='sentence'&&(!agent||agent.case!=='nom'||agent.preposition))return;
   const dependents=frame.roles.filter(r=>r.role!=='agent');
   if(kind==='phrase'&&!dependents.length)return;
   const pool=new Map([...pools.get(frame.id)!].map(([r,ids])=>[r,priority(ids)]));
   type Choice={tokens:SpeechToken[];id?:string;gain:Gain};
   const choices:Choice[][]=dependents.map(role=>{
    const out:Choice[]=role.required?[]:[{tokens:[],gain:zero}];
    const p=preposition(role.preposition);
    if(role.preposition&&!p)return out;
    for(const id of pool.get(role.role)||[]){
     const object=index.get(id);
     const forms=role.case==='none'&&['manner','time'].includes(role.role)&&adverb(object)?[token(object,object.label,role.role)]:noun(object)?nominalNumbers(object).map(number=>nominal(object,role.case,role.role,number)):[];
     if(!forms.length)record('role_missing_surface_form');
     for(const t of forms){if(!t){record('role_missing_surface_form');continue;}
      const tokens=[...(p?[p]:[]),t];out.push({tokens,id,gain:planner.sum(tokens)});
     }
    }
    if(planner.targeted)out.sort((a,b)=>planner.rank(b.gain)-planner.rank(a.gain)||nameRank(a.id||'')-nameRank(b.id||''));
    return out;
   });
   if(choices.some(x=>!x.length)){record('frame_missing_required_surface_form');if(!planner.targeted)yield null;return;}
   const suffix:Gain[]=Array.from({length:choices.length+1},()=>[0,0]);
   for(let i=choices.length-1;i>=0;i--)suffix[i]=plus(suffix[i+1],[Math.max(...choices[i].map(c=>c.gain[0])),Math.max(...choices[i].map(c=>c.gain[1]))]);
   type Start={tokens:SpeechToken[];id?:string;tense?:SpeechItem['tense'];number?:SpeechItem['number'];gain:Gain};
   const starts:Start[]=[];
   const pushStart=(tokens:SpeechToken[],id?:string,tense?:SpeechItem['tense'],number?:SpeechItem['number'])=>{
    const gain=plus(planner.sum(tokens),planner.timeGain(tense));
    if(planner.possible(plus(gain,suffix[0])))starts.push({tokens,id,tense,number,gain});else record('surface_prefix_density_pruned');
   };
   if(kind==='phrase'){const action=token(v,v.label,'verb');if(action)pushStart([action]);}
   else for(const subjectId of pool.get('agent')||[]){
    record('subject_candidates_checked');
    const subject=index.get(subjectId);if(!noun(subject))continue;
    for(const number of nominalNumbers(subject)){
     const t=nominal(subject,'nom','agent',number);if(!t){record('subject_missing_surface_form');continue;}
     const person=number==='plur'?'3pl':'3sg';
     const gender=genders[subject.gender||'']||genders[String(subject.grammar?.gender||'')];
     const past=number==='plur'?'past_plur':gender?'past_'+gender:'';
     const present=v.inflections?.['present_'+person],future=v.inflections?.['future_'+person],aspect=v.grammar?.aspect;
     // Some earlier paradigms contain identical labels under both tense keys.
     // Do not call an imperfective present form a synthetic future.
     const synthetic=aspect==='impf'||present===future&&aspect!=='perf'?undefined:future;
     const realPresent=aspect==='perf'?undefined:present;
     const variants=[['present',realPresent],['past',past?v.inflections?.[past]:undefined],['future',synthetic]] as const;
     for(const [tense,label] of variants){const action=token(v,label,'verb');if(action)pushStart([t,action],subjectId,tense,number);}
     if(!synthetic&&realPresent&&auxiliary.length===1){
      const aux=token(auxiliary[0],auxiliary[0].inflections?.['future_'+person],'auxiliary'),action=token(v,v.label,'verb');
      if(aux&&action)pushStart([t,aux,action],subjectId,'future',number);else record('auxiliary_missing_surface_form');
     }
    }
   }
   if(planner.targeted)starts.sort((a,b)=>planner.rank(b.gain)-planner.rank(a.gain));
   function* expand(at:number,tokens:SpeechToken[],used:Set<string>,n:number,gain:Gain,tense?:SpeechItem['tense'],number?:SpeechItem['number']):Generator<SpeechItem|null>{
    if(tokens.length>(options.maxWords??12)){record('prefix_length_pruned');return;}
    if(!planner.possible(plus(gain,suffix[at]))){record('surface_prefix_density_pruned');return;}
    if(at===dependents.length){
     if(kind==='phrase'&&!n){if(!planner.targeted)yield null;return;}
     const selected=new Map(tokens.filter(t=>t.role!=='preposition').map(t=>[t.role,t.entryId]));
     if(!semantic.compatible(frame.verb_id,frame.constraints||[],selected)){record('semantic_incompatibility');if(!planner.targeted)yield null;return;}
     yield {kind,text:format(tokens,kind),tokens,frameId:frame.id,model:'frame',tense,number,relationIds:semantic.explain(frame.verb_id,frame.roles,frame.constraints||[],selected)};return;
    }
    for(const c of choices[at]){
     record('participant_combinations_checked');
     if(c.id&&samePerson(c.id,used)){record('duplicate_participant');if(!planner.targeted)yield null;continue;}
     const nextGain=plus(gain,c.gain);
     if(!planner.possible(plus(nextGain,suffix[at+1]))){record('surface_prefix_density_pruned');continue;}
     const next=[...tokens,...c.tokens];
     if(!semantic.compatible(frame.verb_id,frame.constraints||[],new Map(next.filter(x=>x.role!=='preposition').map(x=>[x.role,x.entryId])))){record('semantic_incompatibility');if(!planner.targeted)yield null;continue;}
     yield* expand(at+1,next,c.id?new Set([...used,c.id]):used,n+Number(!!c.id),nextGain,tense,number);
    }
   }
   for(const s of starts)yield* expand(0,s.tokens,new Set(s.id?[s.id]:[]),0,s.gain,s.tense,s.number);
  }
  // Interleave bounded frame searches so a large participant pool cannot starve the rest.
  const ordered=shuffled(data.frames,seed).sort((a,b)=>{const score=(f:SpeechFrame)=>Number(targets.has(f.verb_id))+f.roles.filter(r=>(pools.get(f.id)?.get(r.role)||[]).some(id=>targets.has(id))).length;return score(b)-score(a);});
  function* lexicalModels():Generator<SpeechItem|null>{
  if(options.frameIds?.length)return;
  if(kind==='phrase')for(const w of shuffled(attrs,seed).sort((a,b)=>Number(targets.has(b.id))-Number(targets.has(a.id)))){
   for(const fact of w.semanticFacts?.typicalAttributes||[]){
    const a=index.get(fact.id),gender=genders[w.gender||'']||genders[String(w.grammar?.gender||'')];
    for(const number of nominalNumbers(w)){
     const n=nominal(w,'nom','noun',number),plural=number==='plur';
     const t=adj(a)&&(gender||plural)?token(a,a.inflections?.[plural?'nomn_plur':gender+'_nomn_sing'],'attribute'):undefined;
     if(!n||!t){yield null;continue;}
     const tokens=[t,n];yield {kind,text:format(tokens,kind),tokens,model:'attribute'};
    }
   }
  }
  if(options.includeGraphModels&&graph){
   // Productive constructions based solely on verified lexical relations.
   // No unverified agent inference for a transitive verb or preposition.
   const eating=data.frames.map(f=>index.get(f.verb_id)).find(w=>verb(w)&&w.label==='есть'&&w.inflections?.present_3sg==='ест');
   for(const e of shuffled(graph.relations,seed).sort((a,b)=>Number(targets.has(b.subject_id))+Number(targets.has(b.object_id))-Number(targets.has(a.subject_id))-Number(targets.has(a.object_id)))){
    if(e.characteristicness&&e.characteristicness!=='characteristic')continue;
    const a=index.get(e.subject_id),b=index.get(e.object_id);
    if(kind==='phrase'&&e.type==='typical_degree_of'&&adverb(a)&&adj(b)){const x=token(a,a.label,'degree'),y=token(b,b.label,'attribute');if(x&&y){const tokens=[x,y];yield {kind,text:format(tokens,kind),tokens,model:'degree',relationIds:[e.id]};}continue;}
    if(kind==='phrase'&&e.type==='typical_manner_of'&&adverb(a)&&verb(b)){const x=token(a,a.label,'manner'),y=token(b,b.label,'verb');if(x&&y){const tokens=[x,y];yield {kind,text:format(tokens,kind),tokens,model:'manner',relationIds:[e.id]};}continue;}
    if(!noun(a))continue;
    if(kind==='phrase'&&['part_of','belongs_to'].includes(e.type)&&noun(b)){
     for(const xn of nominalNumbers(a))for(const yn of nominalNumbers(b)){
      const x=nominal(a,'nom','part',xn),y=nominal(b,'gen','whole',yn);if(!x||!y){yield null;continue;}
      const tokens=[x,y];yield {kind,text:format(tokens,kind),tokens,model:'part-whole',relationIds:[e.id]};
     }
    }
    if(kind==='phrase'&&['made_of','made_from'].includes(e.type)&&noun(b)){
     for(const xn of nominalNumbers(a))for(const yn of nominalNumbers(b)){
      const x=nominal(a,'nom','noun',xn),p=preposition('из'),y=nominal(b,'gen','material',yn);
      if(!x||!p||!y){yield null;continue;}
      const tokens=[x,p,y];yield {kind,text:format(tokens,kind),tokens,model:'material',relationIds:[e.id]};
     }
    }
    if(kind==='sentence'&&e.type==='is_a'&&noun(b)){
     const x=nominal(a,'nom','noun'),y=nominal(b,'nom','whole');
     const an=(a.grammar?.surface as {number?:string}|undefined)?.number,bn=(b.grammar?.surface as {number?:string}|undefined)?.number;
     if(!x||!y||an==='plur'&&bn!=='plur'||bn==='plur'&&an!=='plur'){yield null;continue;}
     const tokens=[x,y];yield {kind,text:x.label.charAt(0).toLocaleUpperCase('ru')+x.label.slice(1)+' — '+y.label+'.',tokens,model:'classification',relationIds:[e.id]};
    }
    if(kind==='sentence'&&e.type==='typically_has_property'&&adj(b)){
     for(const number of nominalNumbers(a)){
      const x=nominal(a,'nom','noun',number),plural=number==='plur',gender=genders[a.gender||'']||genders[String(a.grammar?.gender||'')];
      const labels=plural||gender?[b.inflections?.[plural?'nomn_plur':gender+'_nomn_sing'],b.inflections?.[plural?'short_plur':'short_'+gender]]:[];
      if(!x){yield null;continue;}
      for(const label of new Set(labels)){const y=token(b,label,'attribute');if(!y)continue;
       const tokens=[x,y];yield {kind,text:format(tokens,kind),tokens,model:'description',relationIds:[e.id],number};
      }
     }
    }
    if(kind==='sentence'&&e.type==='typical_voice'&&verb(b)){
     const x=nominal(a,'nom','agent'),plural=(a.grammar?.surface as {number?:string}|undefined)?.number==='plur',y=token(b,b.inflections?.[plural?'present_3pl':'present_3sg'],'verb');
     if(!x||!y){yield null;continue;}
     const tokens=[x,y];yield {kind,text:format(tokens,kind),tokens,model:'voice',relationIds:[e.id]};
    }
    if(kind==='sentence'&&e.type==='eats'&&noun(b)&&verb(eating)){
     const x=nominal(a,'nom','agent'),plural=(a.grammar?.surface as {number?:string}|undefined)?.number==='plur',y=token(eating,eating.inflections?.[plural?'present_3pl':'present_3sg'],'verb'),z=nominal(b,'acc','food');
     if(!x||!y||!z){yield null;continue;}
     const tokens=[x,y,z];yield {kind,text:format(tokens,kind),tokens,model:'food',relationIds:[e.id]};
    }
   }
  }
  }
  if(planner.targeted||options.diverse){let streams=[lexicalModels(),...ordered.map(forFrame)];while(streams.length){const next:typeof streams=[];for(const stream of streams){let done=false;for(let i=0;i<8;i++){const n=stream.next();if(n.done){done=true;break;}yield n.value;}if(!done)next.push(stream);}streams=next;}}else{for(const frame of ordered)yield* forFrame(frame);yield* lexicalModels();}
 }
 function* variants(item:SpeechItem,options:SpeechOptions):Generator<SpeechItem>{
  yield item;
  // Time adjuncts are derived from existing lexical entries, not canned sentences.
  if(item.kind==='sentence'&&item.tense&&!item.tokens.some(t=>t.role==='time'||t.role==='circumstance')&&item.tokens.length<(options.maxWords??12)){
   const t=timeTokens.get(item.tense);if(t){const tokens=[t,...item.tokens];yield {...item,tokens,text:format(tokens,item.kind)};}
  }
  if(!options.expandAttributes||['attribute','classification','description'].includes(item.model||''))return;
  const max=options.maxWords??12;
  function* expand(at:number,tokens:SpeechToken[],changed:boolean):Generator<SpeechItem>{
   if(tokens.length+item.tokens.length-at>max)return;
   if(at===item.tokens.length){if(changed)yield {...item,tokens,text:format(tokens,item.kind)};return;}
   const t=item.tokens[at];
   yield* expand(at+1,[...tokens,t],changed);
   for(const attribute of attributesFor(t))yield* expand(at+1,[...tokens,attribute,t],true);
  }
  yield* expand(0,[],false);
 }

 return {
  generate(options:SpeechOptions):{items:SpeechItem[];attempts:number;shortfall:number;diagnostics?:Record<string,number>}{
   const limit=Math.max(0,Math.min(200,Math.floor(options.limit??20)));
   const budget=Math.max(0,Math.min(20000,Math.floor(options.maxAttempts??Math.max(500,limit*50))));
   const anchors=new Set(options.anchorIds||[]),excluded=new Set((options.excludeSounds||[]).map(canonicalSound));
   const excludedEntries=new Set(options.excludedEntryIds);
   const targets=[...new Set([...(options.targetSounds||[]),...(options.targetSound?[options.targetSound]:[])].map(canonicalSound))];
   const letters=(options.targetLetters||[]).map(norm),excludedLetters=(options.excludeLetters||[]).map(norm),alphabet=new Set((options.allowedLetters||[]).map(norm));
   const targeted=targets.length>0||letters.length>0,ranked=targeted||options.diverse;
   const diagnostics:Record<string,number>={};const stop=Symbol('speech work limit');let work=0,workExhausted=false;
   const workBudget=Math.max(1000,Math.min(2000000,Math.floor(options.maxWork??Math.max(50000,budget*50))));
   const tick=(k:string,n=1)=>{if(options.diagnose)diagnostics[k]=(diagnostics[k]||0)+n;work+=n;if(work>workBudget){workExhausted=true;throw stop;}};
   const items:SpeechItem[]=[],seen=new Set<string>(),groups=new Map<string,{items:SpeechItem[];count:number;score:number;bonus:number;nameStyle:number}>();let attempts=0,random=(options.seed??0)|0;
   const rand=()=>{random=(Math.imul(random,1664525)+1013904223)|0;return (random>>>0)/4294967296;};
   const min=Math.max(2,options.minWords??2),max=Math.max(min,options.maxWords??12);
   const matchTargets=(values:readonly string[],match:(v:string)=>boolean)=>!values.length||(options.allTargets?values.every(match):values.some(match));
   if(!limit||!budget)return {items,attempts,shortfall:limit};
   const density=densityPlanner(options);
   try{outer:for(const candidate of candidates(options.kind,options.seed??0,options,tick)){
    if(!candidate){tick('missing_form_or_incompatible_candidate');if(++attempts>=budget)break;continue;}
    if(!density.possible(plus(density.sum(candidate.tokens),density.timeGain(candidate.tense)))){tick('candidate_density_bound_pruned');continue;}
    for(const item of variants(candidate,options)){
     attempts++;
     // Length includes prepositions; the target-density threshold does not.
     // Matching prepositions are a bonus, not a way to rescue weak content.
     const surface=item.tokens.flatMap(t=>t.label.trim().split(/\s+/).filter(Boolean).map(label=>({label,t})));
     const key=norm(item.text),length=surface.length;
     const lexical=surface.filter(w=>w.t.role!=='preposition'),prepositions=surface.filter(w=>w.t.role==='preposition'),densityLength=lexical.length;
     const anchorOK=!anchors.size||item.tokens.some(t=>anchors.has(t.entryId));
     const entriesOK=!excludedEntries.size||item.tokens.every(t=>!excludedEntries.has(t.entryId));
     const known=excluded.size===0||item.tokens.every(t=>t.phonemes?.length);
     const soundOK=known&&item.tokens.every(t=>!t.phonemes?.some(s=>excluded.has(s)));
     const soundMatch=(w:typeof surface[number],s:string)=>w.label===w.t.label&&!!(w.t.phonemes?.includes(s)&&w.t.eligibleSounds?.includes(s)&&(!options.soundPosition||w.t.sounds?.[s]?.some(o=>o.eligibility==='eligible'&&o.position===options.soundPosition)));
     const soundHits=targets.length?lexical.filter(w=>targets.some(s=>soundMatch(w,s))).length:undefined;
     const letterHits=letters.length?lexical.filter(w=>letters.some(l=>norm(w.label).includes(l))).length:undefined;
     const prepSoundHits=targets.length?prepositions.filter(w=>targets.some(s=>soundMatch(w,s))).length:undefined;
     const prepLetterHits=letters.length?prepositions.filter(w=>letters.some(l=>norm(w.label).includes(l))).length:undefined;
     const bonus=(prepSoundHits??0)+(prepLetterHits??0);
     const targetOK=matchTargets(targets,s=>surface.some(w=>soundMatch(w,s)))&&(soundHits===undefined||densityLength>0&&10*soundHits>=7*densityLength);
     const letterOK=matchTargets(letters,l=>surface.some(w=>norm(w.label).includes(l)))&&(letterHits===undefined||densityLength>0&&10*letterHits>=7*densityLength)&&!excludedLetters.some(l=>surface.some(w=>norm(w.label).includes(l)))&&(!alphabet.size||surface.every(w=>[...norm(w.label)].filter(c=>/[а-яё]/u.test(c)).every(c=>alphabet.has(c))));
     const score=targeted?Math.min(soundHits===undefined?1:soundHits/Math.max(1,densityLength),letterHits===undefined?1:letterHits/Math.max(1,densityLength)):0;
     const content=item.tokens.filter(t=>!['preposition','verb','attribute'].includes(t.role)).map(t=>index.get(t.entryId));
     const categoryMatch=(w:Word|undefined)=>!!w?.categories?.some(p=>p===options.category||p.startsWith(options.category+'/'));
     const catOK=!options.category||(options.categoryScope==='all'?content.length>0&&content.every(categoryMatch):content.some(categoryMatch));
     const ageOK=options.maxAge===undefined||item.tokens.filter(t=>t.role!=='preposition').every(t=>{const w=index.get(t.entryId),age=w?.formMaterials?.[t.label]?.acquisitionAge??w?.acquisitionAge;return typeof age==='number'&&age<=options.maxAge!;});
     tick('surface_candidates');
     if(length<min||length>max)tick('length_rejected');
     else if(!anchorOK)tick('anchor_rejected');
     else if(!entriesOK)tick('entry_exclusion_rejected');
     else if(!soundOK)tick('excluded_or_unknown_phonetics');
     else if(!targetOK)tick('target_sound_density_rejected');
     else if(!letterOK)tick('letter_rejected');
     else if(!catOK||!ageOK)tick('category_or_age_rejected');
     else if(seen.has(key))tick('duplicate_surface');
     else tick('passes_filters_before_model_selection');
     if((!options.modelIds?.length||options.modelIds.includes(item.model||'frame'))&&length>=min&&length<=max&&anchorOK&&entriesOK&&soundOK&&targetOK&&letterOK&&catOK&&ageOK&&!seen.has(key)){
      seen.add(key);
      const result=targeted?{...item,coverage:{words:densityLength,...(soundHits!==undefined?{sounds:soundHits}:{}),...(letterHits!==undefined?{letters:letterHits}:{}),...(prepositions.length?{prepositions:prepositions.length,...(prepSoundHits!==undefined?{prepositionSounds:prepSoundHits}:{}),...(prepLetterHits!==undefined?{prepositionLetters:prepLetterHits}:{})}:{})}}:item;
      if(!ranked)items.push(result);else{
       // Keep diverse models within each density tier, never let a lower tier
       // displace a higher one. Inspect the entire bounded search when targeted.
       const nameStyle=item.tokens.some(t=>{const n=index.get(t.entryId)?.speechName;return n&&n.style!=='short';})?1:0;
       const groupKey=score+'|'+bonus+'|'+nameStyle+'|'+(item.tokens.find(t=>t.role==='verb')?.entryId||'nominal')+'|'+(item.frameId||item.model||'other')+'|'+(item.tense||'none'),group=groups.get(groupKey)||{items:[],count:0,score,bonus,nameStyle};
       group.count++;if(group.items.length<limit)group.items.push(result);else{const at=Math.floor(rand()*group.count);if(at<limit)group.items[at]=result;}groups.set(groupKey,group);
      }
     }
     if(!ranked&&items.length>=limit||attempts>=budget)break outer;
    }
   }
   }catch(error){if(error!==stop)throw error;}
   if(ranked){
    const tiers=[...new Map([...groups.values()].map(g=>[g.score+'|'+g.bonus+'|'+g.nameStyle,{score:g.score,bonus:g.bonus,nameStyle:g.nameStyle}])).values()].sort((a,b)=>b.score-a.score||b.bonus-a.bonus||a.nameStyle-b.nameStyle);
    for(const {score,bonus,nameStyle} of tiers){
     const streams=shuffled([...groups.values()].filter(g=>g.score===score&&g.bonus===bonus&&g.nameStyle===nameStyle),options.seed??0).map(g=>shuffled(g.items,options.seed??0));
     for(let i=0;items.length<limit&&streams.some(s=>i<s.length);i++)for(const s of streams){if(i<s.length)items.push(s[i]);if(items.length>=limit)break;}
     if(items.length>=limit)break;
    }
   }
   return {items,attempts,shortfall:limit-items.length,...(options.diagnose?{diagnostics:{...diagnostics,budget_exhausted:Number(attempts>=budget),work_units:work,work_budget_exhausted:Number(workExhausted)}}:{})};
  }
 };
}
