import type {Word,SoundOccurrence} from './material-types.ts';
import {createSpeechSemantics} from './speech-semantics.ts';
import type {SpeechGraph,RoleSelector,RoleConstraint} from './speech-semantics.ts';

export type SpeechRole={role:string;case:'nom'|'gen'|'dat'|'acc'|'ins'|'prep'|'none';preposition:string;required:boolean;allowed_entry_ids?:string[];selector?:RoleSelector};
export type SpeechFrame={id:string;verb_id:string;semantic_intent:string;roles:SpeechRole[];constraints?:RoleConstraint[]};
export type SpeechFrames={schema:'speech_frames_game_v1';frames:SpeechFrame[]};
export type SpeechToken={entryId:string;label:string;role:string;phonemes?:readonly string[]|null;eligibleSounds?:readonly string[];sounds?:Record<string,SoundOccurrence[]>;gramCase?:SpeechRole['case'];number?:'sing'|'plur'};
export type SpeechItem={kind:'phrase'|'sentence';text:string;tokens:SpeechToken[];frameId?:string;model?:string;relationIds?:string[];tense?:'present'|'past'|'future';number?:'sing'|'plur';coverage?:{words:number;sounds?:number;letters?:number;prepositions?:number;prepositionSounds?:number;prepositionLetters?:number}};
export type SpeechOptions={kind:'phrase'|'sentence';limit?:number;maxAttempts?:number;anchorIds?:readonly string[];targetSound?:string;excludeSounds?:readonly string[];seed?:number;minWords?:number;maxWords?:number;targetSounds?:readonly string[];soundPosition?:string;targetLetters?:readonly string[];excludeLetters?:readonly string[];allTargets?:boolean;maxAge?:number;category?:string;categoryScope?:'any'|'all';frameIds?:readonly string[];expandAttributes?:boolean;includeGraphModels?:boolean;modelIds?:readonly string[];allowedLetters?:readonly string[];diverse?:boolean;diagnose?:boolean};
const cases={nom:'nomn',gen:'gent',dat:'datv',acc:'accs',ins:'ablt',prep:'loct'} as const;
const genders:Record<string,string>={'м':'masc','ж':'femn','ср':'neut',masc:'masc',femn:'femn',neut:'neut'};
const norm=(s:string)=>s.normalize('NFC').toLocaleLowerCase('ru').replace(/\u0301/g,'');
const canonicalSound=(s:string)=>['й','ч','щ'].includes(s)?s+"'":s;
const usable=(w:Word|undefined):w is Word=>!!w&&w.weight>0&&!w.dataDisputed&&!w.aliasOf;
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
 function preposition(label:string):SpeechToken|undefined{
  if(!label)return;
  const matches=preps.get(norm(label));
  return matches?.length===1?token(matches[0],label,'preposition'):{entryId:'',label,role:'preposition'};
 }
 function* candidates(kind:SpeechOptions['kind'],seed:number,options:SpeechOptions):Generator<SpeechItem|null>{
  const targets=targetIds(options),priority=(ids:readonly string[])=>shuffled(ids,seed).sort((a,b)=>Number(targets.has(b))-Number(targets.has(a)));
  function* forFrame(frame:SpeechFrame):Generator<SpeechItem|null>{
   if(options.frameIds?.length&&!options.frameIds.includes(frame.id))return;
   const v=index.get(frame.verb_id);if(!verb(v))return;
   const agent=frame.roles.find(r=>r.role==='agent');
   if(kind==='sentence'&&(!agent||agent.case!=='nom'||agent.preposition))return;
   const dependents=frame.roles.filter(r=>r.role!=='agent');
   // The reviewed situation is the unit of compatibility. Never merge roles
   // of independent frames. Optional slots may be omitted, required ones may not.
   if(kind==='phrase'&&!dependents.length)return;
   const pool=new Map([...pools.get(frame.id)!].map(([r,ids])=>[r,priority(ids)]));
   const subjects=kind==='sentence'?(pool.get('agent')||[]):[null];
   function* expand(at:number,tokens:SpeechToken[],used:Set<string>,n:number,tense?:SpeechItem['tense'],number?:SpeechItem['number']):Generator<SpeechItem|null>{
    if(at===dependents.length){
     if(kind==='phrase'&&!n){yield null;return;}
     if(!semantic.compatible(frame.verb_id,frame.constraints||[],new Map(tokens.filter(t=>t.role!=='preposition').map(t=>[t.role,t.entryId])))){yield null;return;}
     yield {kind,text:format(tokens,kind),tokens,frameId:frame.id,model:'frame',tense,number,relationIds:semantic.explain(frame.verb_id,frame.roles,frame.constraints||[],new Map(tokens.filter(t=>t.role!=='preposition').map(t=>[t.role,t.entryId])))};return;
    }
    const role=dependents[at];
    if(!role.required)yield* expand(at+1,tokens,used,n,tense,number);
    for(const id of (pool.get(role.role)||[])){
     if(used.has(id)){yield null;continue;}
     const object=index.get(id);
     const forms=role.case==='none'&&['manner','time'].includes(role.role)&&adverb(object)?[token(object,object.label,role.role)]:noun(object)?nominalNumbers(object).map(number=>nominal(object,role.case,role.role,number)):[];
     const p=preposition(role.preposition);
     if(role.preposition&&!p){yield null;continue;}
     if(!forms.length){yield null;continue;}
     for(const t of forms){if(!t){yield null;continue;}
      const next=[...tokens,...(p?[p]:[]),t];
      if(!semantic.compatible(frame.verb_id,frame.constraints||[],new Map(next.filter(x=>x.role!=='preposition').map(x=>[x.role,x.entryId])))){yield null;continue;}
      yield* expand(at+1,next,new Set([...used,id]),n+1,tense,number);
     }
    }
   }
   for(const subjectId of subjects){
    const subject=subjectId?index.get(subjectId):undefined;
    if(kind==='phrase'){
     const action=token(v,v.label,'verb');if(action)yield* expand(0,[action],new Set(),0);continue;
    }
    if(!noun(subject)){yield null;continue;}
    for(const number of nominalNumbers(subject)){
     const t=nominal(subject,'nom','agent',number);if(!t)continue;
     const person=number==='plur'?'3pl':'3sg';
     const gender=genders[subject.gender||'']||genders[String(subject.grammar?.gender||'')];
     const past=number==='plur'?'past_plur':gender?'past_'+gender:'';
     const variants=[['present',v.inflections?.['present_'+person]],['past',past?v.inflections?.[past]:undefined],['future',v.inflections?.['future_'+person]]] as const;
     for(const [tense,label] of variants){
      const action=token(v,label,'verb');if(action)yield* expand(0,[t,action],new Set([subjectId!]),0,tense,number);
     }
     if(!v.inflections?.['future_'+person]&&v.inflections?.['present_'+person]&&auxiliary.length===1){
      const aux=token(auxiliary[0],auxiliary[0].inflections?.['future_'+person],'auxiliary'),action=token(v,v.label,'verb');
      if(aux&&action)yield* expand(0,[t,aux,action],new Set([subjectId!]),0,'future',number);
     }
    }
   }
  }
  // Interleave bounded frame searches so a large participant pool cannot starve the rest.
  const ordered=shuffled(data.frames,seed).sort((a,b)=>{const score=(f:SpeechFrame)=>Number(targets.has(f.verb_id))+f.roles.filter(r=>(pools.get(f.id)?.get(r.role)||[]).some(id=>targets.has(id))).length;return score(b)-score(a);});
  function* lexicalModels():Generator<SpeechItem|null>{
  if(options.frameIds?.length)return;
  if(kind==='phrase')for(const w of shuffled(attrs,seed)){
   for(const fact of w.semanticFacts?.typicalAttributes||[]){
    const a=index.get(fact.id),gender=genders[w.gender||'']||genders[String(w.grammar?.gender||'')];
    const n=nominal(w,'nom','noun');
    const plural=(w.grammar?.surface as {number?:string}|undefined)?.number==='plur';
    const t=adj(a)&&(gender||plural)?token(a,a.inflections?.[plural?'nomn_plur':gender+'_nomn_sing'],'attribute'):undefined;
    if(!n||!t){yield null;continue;}
    const tokens=[t,n];yield {kind,text:format(tokens,kind),tokens,model:'attribute'};
   }
  }
  if(options.includeGraphModels&&graph){
   // Productive constructions based solely on verified lexical relations.
   // No unverified agent inference for a transitive verb or preposition.
   const eating=data.frames.map(f=>index.get(f.verb_id)).find(w=>verb(w)&&w.label==='есть'&&w.inflections?.present_3sg==='ест');
   for(const e of shuffled(graph.relations,seed)){
    if(e.characteristicness&&e.characteristicness!=='characteristic')continue;
    const a=index.get(e.subject_id),b=index.get(e.object_id);
    if(kind==='phrase'&&e.type==='typical_degree_of'&&adverb(a)&&adj(b)){const x=token(a,a.label,'degree'),y=token(b,b.label,'attribute');if(x&&y){const tokens=[x,y];yield {kind,text:format(tokens,kind),tokens,model:'degree',relationIds:[e.id]};}continue;}
    if(kind==='phrase'&&e.type==='typical_manner_of'&&adverb(a)&&verb(b)){const x=token(a,a.label,'manner'),y=token(b,b.label,'verb');if(x&&y){const tokens=[x,y];yield {kind,text:format(tokens,kind),tokens,model:'manner',relationIds:[e.id]};}continue;}
    if(!noun(a))continue;
    if(kind==='phrase'&&['part_of','belongs_to'].includes(e.type)&&noun(b)){
     const x=nominal(a,'nom','part'),y=nominal(b,'gen','whole');if(!x||!y){yield null;continue;}
     const tokens=[x,y];yield {kind,text:format(tokens,kind),tokens,model:'part-whole',relationIds:[e.id]};
    }
    if(kind==='phrase'&&e.type==='made_of'&&noun(b)){
     const x=nominal(a,'nom','noun'),p=preposition('из'),y=nominal(b,'gen','material');
     if(!x||!p||!y){yield null;continue;}
     const tokens=[x,p,y];yield {kind,text:format(tokens,kind),tokens,model:'material',relationIds:[e.id]};
    }
    if(kind==='sentence'&&e.type==='is_a'&&noun(b)){
     const x=nominal(a,'nom','noun'),y=nominal(b,'nom','whole');
     const an=(a.grammar?.surface as {number?:string}|undefined)?.number,bn=(b.grammar?.surface as {number?:string}|undefined)?.number;
     if(!x||!y||an==='plur'&&bn!=='plur'||bn==='plur'&&an!=='plur'){yield null;continue;}
     const tokens=[x,y];yield {kind,text:x.label.charAt(0).toLocaleUpperCase('ru')+x.label.slice(1)+' — '+y.label+'.',tokens,model:'classification',relationIds:[e.id]};
    }
    if(kind==='sentence'&&e.type==='typically_has_property'&&adj(b)){
     const x=nominal(a,'nom','noun'),plural=(a.grammar?.surface as {number?:string}|undefined)?.number==='plur',gender=genders[a.gender||'']||genders[String(a.grammar?.gender||'')];
     const y=plural||gender?token(b,b.inflections?.[plural?'nomn_plur':gender+'_nomn_sing'],'attribute'):undefined;
     if(!x||!y){yield null;continue;}
     const tokens=[x,y];yield {kind,text:format(tokens,kind),tokens,model:'description',relationIds:[e.id]};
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
  if(targets.size||options.diverse){let streams=[lexicalModels(),...ordered.map(forFrame)];while(streams.length){const next:typeof streams=[];for(const stream of streams){let done=false;for(let i=0;i<8;i++){const n=stream.next();if(n.done){done=true;break;}yield n.value;}if(!done)next.push(stream);}streams=next;}}else{for(const frame of ordered)yield* forFrame(frame);yield* lexicalModels();}
 }
 function* variants(item:SpeechItem,options:SpeechOptions):Generator<SpeechItem>{
  yield item;
  // Time adjuncts are derived from existing lexical entries, not canned sentences.
  if(item.kind==='sentence'&&item.tense&&!item.tokens.some(t=>t.role==='time'||t.role==='circumstance')&&item.tokens.length<(options.maxWords??12)){
   const label={past:'вчера',present:'сегодня',future:'завтра'}[item.tense];
   const matches=words.filter(w=>usable(w)&&norm(w.label)===label);
   if(matches.length===1){const t=token(matches[0],label,'circumstance');if(t){const tokens=[t,...item.tokens];yield {...item,tokens,text:format(tokens,item.kind)};}}
  }
  if(!options.expandAttributes||['attribute','classification','description'].includes(item.model||''))return;
  const max=options.maxWords??12;
  function* expand(at:number,tokens:SpeechToken[],changed:boolean):Generator<SpeechItem>{
   if(tokens.length+item.tokens.length-at>max)return;
   if(at===item.tokens.length){if(changed)yield {...item,tokens,text:format(tokens,item.kind)};return;}
   const t=item.tokens[at],w=index.get(t.entryId);
   yield* expand(at+1,[...tokens,t],changed);
   if(!noun(w)||!t.gramCase||t.gramCase==='none')return;
   const plural=t.number?t.number==='plur':(w.grammar?.surface as {number?:string}|undefined)?.number==='plur',gender=genders[w.gender||'']||genders[String(w.grammar?.gender||'')],animacy=w.grammar?.animacy;
   if(!plural&&!gender)return;
   const base=cases[t.gramCase];
   let key=plural?base+'_plur':gender+'_'+base+'_sing';
   if(t.gramCase==='acc'&&(plural||gender==='masc')){
    if(animacy!=='anim'&&animacy!=='inan')return;
    key+='_'+animacy;
   }
   for(const fact of w.semanticFacts?.typicalAttributes||[]){
    const a=index.get(fact.id),attribute=adj(a)?token(a,a.inflections?.[key],'attribute'):undefined;
    if(attribute)yield* expand(at+1,[...tokens,attribute,t],true);
   }
  }
  yield* expand(0,[],false);
 }

 return {
  generate(options:SpeechOptions):{items:SpeechItem[];attempts:number;shortfall:number;diagnostics?:Record<string,number>}{
   const limit=Math.max(0,Math.min(200,Math.floor(options.limit??20)));
   const budget=Math.max(0,Math.min(20000,Math.floor(options.maxAttempts??Math.max(500,limit*50))));
   const anchors=new Set(options.anchorIds||[]),excluded=new Set((options.excludeSounds||[]).map(canonicalSound));
   const targets=[...new Set([...(options.targetSounds||[]),...(options.targetSound?[options.targetSound]:[])].map(canonicalSound))];
   const letters=(options.targetLetters||[]).map(norm),excludedLetters=(options.excludeLetters||[]).map(norm),alphabet=new Set((options.allowedLetters||[]).map(norm));
   const targeted=targets.length>0||letters.length>0,ranked=targeted||options.diverse;
   const diagnostics:Record<string,number>={};const tick=(k:string)=>{if(options.diagnose)diagnostics[k]=(diagnostics[k]||0)+1;};
   const items:SpeechItem[]=[],seen=new Set<string>(),groups=new Map<string,{items:SpeechItem[];count:number;score:number;bonus:number}>();let attempts=0,random=(options.seed??0)|0;
   const rand=()=>{random=(Math.imul(random,1664525)+1013904223)|0;return (random>>>0)/4294967296;};
   const min=Math.max(2,options.minWords??2),max=Math.max(min,options.maxWords??12);
   const matchTargets=(values:readonly string[],match:(v:string)=>boolean)=>!values.length||(options.allTargets?values.every(match):values.some(match));
   if(!limit||!budget)return {items,attempts,shortfall:limit};
   outer:for(const candidate of candidates(options.kind,options.seed??0,options)){
    if(!candidate){tick('missing_form_or_incompatible_candidate');if(++attempts>=budget)break;continue;}
    for(const item of variants(candidate,options)){
     attempts++;
     // Length includes prepositions; the target-density threshold does not.
     // Matching prepositions are a bonus, not a way to rescue weak content.
     const surface=item.tokens.flatMap(t=>t.label.trim().split(/\s+/).filter(Boolean).map(label=>({label,t})));
     const key=norm(item.text),length=surface.length;
     const lexical=surface.filter(w=>w.t.role!=='preposition'),prepositions=surface.filter(w=>w.t.role==='preposition'),densityLength=lexical.length;
     const anchorOK=!anchors.size||item.tokens.some(t=>anchors.has(t.entryId));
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
     else if(!soundOK)tick('excluded_or_unknown_phonetics');
     else if(!targetOK)tick('target_sound_density_rejected');
     else if(!letterOK)tick('letter_rejected');
     else if(!catOK||!ageOK)tick('category_or_age_rejected');
     else if(seen.has(key))tick('duplicate_surface');
     else tick('passes_filters_before_model_selection');
     if((!options.modelIds?.length||options.modelIds.includes(item.model||'frame'))&&length>=min&&length<=max&&anchorOK&&soundOK&&targetOK&&letterOK&&catOK&&ageOK&&!seen.has(key)){
      seen.add(key);
      const result=targeted?{...item,coverage:{words:densityLength,...(soundHits!==undefined?{sounds:soundHits}:{}),...(letterHits!==undefined?{letters:letterHits}:{}),...(prepositions.length?{prepositions:prepositions.length,...(prepSoundHits!==undefined?{prepositionSounds:prepSoundHits}:{}),...(prepLetterHits!==undefined?{prepositionLetters:prepLetterHits}:{})}:{})}}:item;
      if(!ranked)items.push(result);else{
       // Keep diverse models within each density tier, never let a lower tier
       // displace a higher one. Inspect the entire bounded search when targeted.
       const groupKey=score+'|'+bonus+'|'+(item.tokens.find(t=>t.role==='verb')?.entryId||'nominal')+'|'+(item.frameId||item.model||'other')+'|'+(item.tense||'none'),group=groups.get(groupKey)||{items:[],count:0,score,bonus};
       group.count++;if(group.items.length<limit)group.items.push(result);else{const at=Math.floor(rand()*group.count);if(at<limit)group.items[at]=result;}groups.set(groupKey,group);
      }
     }
     if(!ranked&&items.length>=limit||attempts>=budget)break outer;
    }
   }
   if(ranked){
    const tiers=[...new Map([...groups.values()].map(g=>[g.score+'|'+g.bonus,{score:g.score,bonus:g.bonus}])).values()].sort((a,b)=>b.score-a.score||b.bonus-a.bonus);
    for(const {score,bonus} of tiers){
     const streams=shuffled([...groups.values()].filter(g=>g.score===score&&g.bonus===bonus),options.seed??0).map(g=>shuffled(g.items,options.seed??0));
     for(let i=0;items.length<limit&&streams.some(s=>i<s.length);i++)for(const s of streams){if(i<s.length)items.push(s[i]);if(items.length>=limit)break;}
     if(items.length>=limit)break;
    }
   }
   return {items,attempts,shortfall:limit-items.length,...(options.diagnose?{diagnostics:{...diagnostics,budget_exhausted:Number(attempts>=budget)}}:{})};
  }
 };
}
