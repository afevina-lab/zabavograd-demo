import fs from 'node:fs';
import {createSpeechConstructor} from '../src/speech-constructor.ts';
import {createSpeechSemantics} from '../src/speech-semantics.ts';
const read=(p:string)=>JSON.parse(fs.readFileSync(p,'utf8'));
const words=read('public/library.json'),base=read('public/grammar-frames.json'),graph=read('public/semantic-graph.json'),preview=read('public/preview/library-workshop/speech-preview.json');
const frames=new Map<string,any>(base.frames.map((f:any)=>[f.id,f])),relations=new Map<string,any>(graph.relations.map((e:any)=>[e.id,e]));
for(const f of preview.candidate?.frames||[])frames.set(f.id,f);
for(const e of preview.candidate?.relations||[])relations.set(e.id,e);
const allFrames=[...frames.values()],allGraph={...graph,relations:[...relations.values()]};
const semantic=createSpeechSemantics(words,allGraph),generator=createSpeechConstructor(words,{...base,frames:allFrames},allGraph);
const byId=new Map<string,any>(words.map((w:any)=>[w.id,w]));
const soundKey=(s:string)=>['й','ч','щ'].includes(s)?s+"'":s;
const valid=(w:any)=>w&&(w.weight>0||w.speechName?.usage==='child_speech_participant')&&!w.aliasOf&&!w.dataDisputed;
const lex=words.filter(valid);
const raw=new Map<string,Set<string>>(),eligible=new Map<string,Set<string>>(),eligibleForms=new Map<string,Set<string>>(),reasons:Record<string,Record<string,number>>={};
function push(map:Map<string,Set<string>>,s:string,id:string){const a=map.get(s)||new Set();a.add(id);map.set(s,a);}
for(const w of lex)for(const form of [{label:w.label,phonemes:w.phonemes,sounds:w.sounds},...Object.values(w.formMaterials||{})] as any[]){
 if(form.dataDisputed)continue;
 for(const p of form.phonemes||[]){const s=soundKey(p);if(s!=='V'&&s.trim())push(raw,s,w.id);}
 for(const [k,occ] of Object.entries(form.sounds||{}) as [string,any[]][]){const s=soundKey(k);for(const o of occ){const a=reasons[s]??={};a[o.eligibility||'unknown']=(a[o.eligibility||'unknown']||0)+1;}if(occ.some(o=>o.eligibility==='eligible')){push(eligible,s,w.id);push(eligibleForms,s,w.id+'|'+form.label);}}
}
const pools=allFrames.map(f=>({frame:f,roles:f.roles.map((r:any)=>({role:r.role,required:r.required,ids:semantic.resolve(f.verb_id,r)}))}));
const poolIDs=new Set(pools.flatMap(p=>[p.frame.verb_id,...p.roles.flatMap((r:any)=>r.ids)]));
const soundRows=[];
for(const sound of [...new Set([...raw.keys(),...eligible.keys()])].sort()){
 const rawIds=raw.get(sound)||new Set(),ids=eligible.get(sound)||new Set(),p={};
 const pos=(id:string)=>byId.get(id)?.partOfSpeech||'unknown';
 for(const id of ids){const k=pos(id);p[k]=(p[k]||0)+1;}
 const semanticIds=[...ids].filter(id=>poolIDs.has(id)),withVerb=pools.filter(x=>ids.has(x.frame.verb_id)).length,withRoles=pools.filter(x=>x.roles.some((r:any)=>r.ids.some((id:string)=>ids.has(id)))).length;
 const quick=generator.generate({kind:'sentence',targetSound:sound,limit:30,maxAttempts:1200,seed:17,minWords:2,maxWords:8,expandAttributes:true,includeGraphModels:true,diverse:true,diagnose:true});
 soundRows.push({sound,phonetic_entries:rawIds.size,eligible_entries:ids.size,eligible_surface_forms:eligibleForms.get(sound)?.size||0,eligible_by_pos:p,eligible_in_frame_pools:semanticIds.length,frames_with_target_verb:withVerb,frames_with_target_participant:withRoles,occurrence_status:reasons[sound],quick_results:quick.items.length,diagnostics:quick.diagnostics,eligible_without_frame:[...ids].filter(id=>!poolIDs.has(id)).map(id=>({id,label:byId.get(id)?.label,pos:pos(id)})),examples:quick.items.map(x=>x.text).slice(0,8)});
}
const future=lex.filter((w:any)=>w.partOfSpeech==='verb').reduce((a:any,w:any)=>{if(w.inflections?.future_3sg)a.synthetic_3sg++;if(w.inflections?.future_3pl)a.synthetic_3pl++;if(w.inflections?.present_3sg)a.present_3sg++;if(w.inflections?.present_3pl)a.present_3pl++;if(w.inflections?.future_3sg&&w.inflections.future_3sg===w.inflections.present_3sg)a.same_present_future_3sg++;if(w.inflections?.future_3pl&&w.inflections.future_3pl===w.inflections.present_3pl)a.same_present_future_3pl++;return a;},{synthetic_3sg:0,synthetic_3pl:0,present_3sg:0,present_3pl:0,same_present_future_3sg:0,same_present_future_3pl:0});
const auxiliary=words.filter((w:any)=>w.label==='быть').map((w:any)=>({id:w.id,pos:w.partOfSpeech,weight:w.weight,disputed:w.dataDisputed,alias:w.aliasOf,inflections:w.inflections}));
const output={frame_count:allFrames.length,usable_entries:lex.length,future,auxiliary,frames_without_required_participant:pools.filter(p=>p.roles.some((r:any)=>r.required&&!r.ids.length)).map(p=>p.frame.id),rows:soundRows};
fs.writeFileSync(process.argv[2],JSON.stringify(output,null,2));
console.log(JSON.stringify({...output,rows:soundRows.map(({eligible_without_frame,examples,...r})=>r)}));
