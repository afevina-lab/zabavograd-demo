import type {Word} from './material-types.ts';
import {createSpeechSemantics} from './speech-semantics.ts';
import type {SpeechGraph,RoleSelector,RoleConstraint} from './speech-semantics.ts';

export type SpeechRole={role:string;case:'nom'|'gen'|'dat'|'acc'|'ins'|'prep'|'none';preposition:string;required:boolean;allowed_entry_ids?:string[];selector?:RoleSelector};
export type SpeechFrame={id:string;verb_id:string;semantic_intent:string;roles:SpeechRole[];constraints?:RoleConstraint[]};
export type SpeechFrames={schema:'speech_frames_game_v1';frames:SpeechFrame[]};
export type SpeechToken={entryId:string;label:string;role:string;phonemes?:readonly string[]|null;eligibleSounds?:readonly string[]};
export type SpeechItem={kind:'phrase'|'sentence';text:string;tokens:SpeechToken[];frameId?:string};
export type SpeechOptions={kind:'phrase'|'sentence';limit?:number;maxAttempts?:number;anchorIds?:readonly string[];targetSound?:string;excludeSounds?:readonly string[];seed?:number};
const cases={nom:'nomn',gen:'gent',dat:'datv',acc:'accs',ins:'ablt',prep:'loct'} as const;
const genders:Record<string,string>={'м':'masc','ж':'femn','ср':'neut',masc:'masc',femn:'femn',neut:'neut'};
const norm=(s:string)=>s.normalize('NFC').toLocaleLowerCase('ru').replace(/\u0301/g,'');
const usable=(w:Word|undefined):w is Word=>!!w&&!w.dataDisputed&&!w.aliasOf;
const noun=(w:Word|undefined):w is Word=>usable(w)&&w.partOfSpeech==='noun';
const verb=(w:Word|undefined):w is Word=>usable(w)&&w.partOfSpeech==='verb';
const adj=(w:Word|undefined):w is Word=>usable(w)&&w.partOfSpeech==='adjective';
function token(w:Word,label:string|undefined,role:string):SpeechToken|undefined{
 if(!label||!label.trim()||/\s/.test(label.trim()))return;
 const form=w.formMaterials?.[label];
 if(form?.dataDisputed)return;
 const base=norm(label)===norm(w.label),sounds=base?w.sounds:form?.sounds;
 const eligibleSounds=Object.entries(sounds||{}).filter(([,occurrences])=>occurrences.some(o=>o.eligibility==='eligible')).map(([sound])=>sound);
 return {entryId:w.id,label,role,phonemes:base?w.phonemes:form?.phonemes,eligibleSounds};
}
function nominal(w:Word,r:SpeechRole['case'],role:string){
 if(r==='none')return;
 const number=(w.grammar?.surface as {number?:string}|undefined)?.number==='plur'?'plur':'sing';
 return token(w,w.inflections?.[cases[r]+'_'+number],role);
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
 const attrs=words.filter(w=>noun(w)&&w.semanticFacts?.typicalAttributes?.length);
 function preposition(label:string):SpeechToken|undefined{
  if(!label)return;
  const matches=preps.get(norm(label));
  return matches?.length===1?token(matches[0],label,'preposition'):{entryId:'',label,role:'preposition'};
 }
 function* candidates(kind:SpeechOptions['kind'],seed:number):Generator<SpeechItem|null>{
  for(const frame of shuffled(data.frames,seed)){
   const v=index.get(frame.verb_id);if(!verb(v))continue;
   const agent=frame.roles.find(r=>r.role==='agent');
   if(kind==='sentence'&&(!agent||agent.case!=='nom'||agent.preposition))continue;
   const dependents=frame.roles.filter(r=>r.role!=='agent');
   // The reviewed situation is the unit of compatibility. Never merge roles
   // of independent frames. Optional slots may be omitted, required ones may not.
   if(kind==='phrase'&&!dependents.length)continue;
   const pool=pools.get(frame.id)!;
   const subjects=kind==='sentence'?shuffled(pool.get('agent')||[],seed):[null];
   function* expand(at:number,tokens:SpeechToken[],used:Set<string>,n:number):Generator<SpeechItem|null>{
    if(at===dependents.length){
     if(kind==='phrase'&&!n){yield null;return;}
     if(!semantic.compatible(frame.verb_id,frame.constraints||[],new Map(tokens.filter(t=>t.role!=='preposition').map(t=>[t.role,t.entryId])))){yield null;return;}
     yield {kind,text:format(tokens,kind),tokens,frameId:frame.id};return;
    }
    const role=dependents[at];
    if(!role.required)yield* expand(at+1,tokens,used,n);
    for(const id of shuffled(pool.get(role.role)||[],seed+at)){
     if(used.has(id)){yield null;continue;}
     const object=index.get(id);
     const t=noun(object)?nominal(object,role.case,role.role):undefined;
     if(!t){yield null;continue;}
     const p=preposition(role.preposition);
     if(role.preposition&&!p){yield null;continue;}
     const next=[...tokens,...(p?[p]:[]),t];
     if(!semantic.compatible(frame.verb_id,frame.constraints||[],new Map(next.filter(x=>x.role!=='preposition').map(x=>[x.role,x.entryId])))){yield null;continue;}
     yield* expand(at+1,next,new Set([...used,id]),n+1);
    }
   }
   for(const subjectId of subjects){
    const tokens:SpeechToken[]=[];
    const subject=subjectId?index.get(subjectId):undefined;
    if(kind==='sentence'){
     const t=noun(subject)?nominal(subject,'nom','agent'):undefined;
     if(!t){yield null;continue;}tokens.push(t);
    }
    const plural=(subject?.grammar?.surface as {number?:string}|undefined)?.number==='plur';
    const action=token(v,kind==='sentence'?v.inflections?.[plural?'present_3pl':'present_3sg']:v.label,'verb');
    if(!action){yield null;continue;}
    tokens.push(action);
    yield* expand(0,tokens,new Set(subjectId?[subjectId]:[]),0);
   }
  }
  if(kind==='phrase')for(const w of shuffled(attrs,seed)){
   for(const fact of w.semanticFacts?.typicalAttributes||[]){
    const a=index.get(fact.id),gender=genders[w.gender||'']||genders[String(w.grammar?.gender||'')];
    const n=nominal(w,'nom','noun');
    const plural=(w.grammar?.surface as {number?:string}|undefined)?.number==='plur';
    const t=adj(a)&&(gender||plural)?token(a,a.inflections?.[plural?'nomn_plur':gender+'_nomn_sing'],'attribute'):undefined;
    if(!n||!t){yield null;continue;}
    const tokens=[t,n];yield {kind,text:format(tokens,kind),tokens};
   }
  }
 }
 return {
  generate(options:SpeechOptions):{items:SpeechItem[];attempts:number;shortfall:number}{
   const limit=Math.max(0,Math.min(200,Math.floor(options.limit??20)));
   const budget=Math.max(0,Math.min(20000,Math.floor(options.maxAttempts??Math.max(500,limit*50))));
   const anchors=new Set(options.anchorIds||[]),excluded=new Set(options.excludeSounds||[]);
   const phonetic=!!options.targetSound||excluded.size>0;
   const items:SpeechItem[]=[],seen=new Set<string>();let attempts=0;
   if(!limit||!budget)return {items,attempts,shortfall:limit};
   for(const item of candidates(options.kind,options.seed??0)){
    attempts++;
    if(item){
     const key=norm(item.text);
     const anchorOK=!anchors.size||item.tokens.some(t=>anchors.has(t.entryId));
     const known=!phonetic||item.tokens.every(t=>t.phonemes?.length);
     const soundOK=known&&item.tokens.every(t=>!t.phonemes?.some(s=>excluded.has(s)));
     const targetOK=!options.targetSound||item.tokens.some(t=>t.phonemes?.includes(options.targetSound!)&&t.eligibleSounds?.includes(options.targetSound!));
     if(anchorOK&&soundOK&&targetOK&&!seen.has(key)){seen.add(key);items.push(item);}
    }
    if(items.length>=limit||attempts>=budget)break;
   }
   return {items,attempts,shortfall:limit-items.length};
  }
 };
}
