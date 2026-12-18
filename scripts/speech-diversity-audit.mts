import fs from 'node:fs';
import {createSpeechConstructor} from '../src/speech-constructor.ts';
const read=(p:string)=>JSON.parse(fs.readFileSync(p,'utf8'));
const words=read('public/library.json'),base=read('public/grammar-frames.json'),graph=read('public/semantic-graph.json'),preview=read('public/preview/library-workshop/speech-preview.json');
const frames=new Map(base.frames.map((f:any)=>[f.id,f])),relations=new Map(graph.relations.map((e:any)=>[e.id,e]));
for(const f of preview.candidate?.frames||[])frames.set(f.id,f);
for(const e of preview.candidate?.relations||[])relations.set(e.id,e);
const generator=createSpeechConstructor(words,{...base,frames:[...frames.values()]},{...graph,relations:[...relations.values()]});
const canonicalSound=(s:string)=>['й','ч','щ'].includes(s)?s+"'":s;
const sounds=[...new Set<string>(words.flatMap((w:any)=>[...Object.keys(w.sounds||{}),...Object.values(w.formMaterials||{}).flatMap((f:any)=>Object.keys(f.sounds||{}))]).map(canonicalSound))].filter(s=>s.trim()&&s!=='V').sort();
const nameIds=new Set(words.filter((w:any)=>w.speechName).map((w:any)=>w.id));
const rows=[];
for(const kind of ['phrase','sentence'] as const)for(const sound of sounds){
 if(process.env.SPEECH_AUDIT_KIND&&kind!==process.env.SPEECH_AUDIT_KIND)continue;
 if(process.env.SPEECH_AUDIT_SOUND&&sound!==process.env.SPEECH_AUDIT_SOUND)continue;
 const items=new Map<string,any>();let attempts=0;const funnel:Record<string,number>={};
 for(const seed of (process.env.SPEECH_AUDIT_QUICK==='1'?[17]:[17,71,113])){
  const r=generator.generate({kind,targetSound:sound,limit:process.env.SPEECH_AUDIT_QUICK==='1'?40:200,maxAttempts:process.env.SPEECH_AUDIT_QUICK==='1'?1200:20000,maxWork:process.env.SPEECH_AUDIT_QUICK==='1'?30000:500000,seed,minWords:2,maxWords:8,expandAttributes:true,includeGraphModels:true,diverse:true,diagnose:true});
  attempts+=r.attempts;for(const [k,n] of Object.entries(r.diagnostics||{}))funnel[k]=(funnel[k]||0)+n;for(const item of r.items)items.set(item.text,item);
 }
 const verbs=new Set(),models=new Set(),frameIds=new Set(),tense:Record<string,number>={},numbers:Record<string,number>={},verbCounts:Record<string,number>={};
 const names=new Set<string>();let namedItems=0,full=0;for(const i of items.values()){
  if(i.tokens.some((t:any)=>nameIds.has(t.entryId)))namedItems++;for(const t of i.tokens)if(nameIds.has(t.entryId))names.add(t.entryId);
  if(i.coverage?.sounds===i.coverage?.words)full++;
  if(!i.coverage||10*i.coverage.sounds<7*i.coverage.words)throw Error('Density regression '+i.text);
  models.add(i.model||'frame');if(i.frameId)frameIds.add(i.frameId);
  tense[i.tense||'none']=(tense[i.tense||'none']||0)+1;numbers[i.number||'none']=(numbers[i.number||'none']||0)+1;
  for(const t of i.tokens.filter((t:any)=>t.role==='verb')){verbs.add(t.entryId);verbCounts[t.entryId]=(verbCounts[t.entryId]||0)+1;}
 }
 rows.push({kind,sound,uniqueSampled:items.size,fullDensity:full,distinctVerbs:verbs.size,namedItems,distinctNames:names.size,models:[...models],distinctFrames:frameIds.size,tense,numbers,verbCounts,attempts,funnel,warning:items.size===0?'no_material':kind==='sentence'&&verbs.size<2?'low_verb_diversity':items.size<20?'low_coverage':null,examples:[...items.keys()].slice(0,12)});
}
const output={frameCount:frames.size,relationCount:relations.size,method:process.env.SPEECH_AUDIT_QUICK==='1'?'bounded release sample: one seed x 40 outputs per sound and kind':'bounded sample: 3 seeds x 200 outputs, not total combinatorial count',rows};
fs.writeFileSync(process.argv[2],JSON.stringify(output,null,2)+'\n');console.log(JSON.stringify(rows.map(({examples,verbCounts,...r})=>r),null,2));
