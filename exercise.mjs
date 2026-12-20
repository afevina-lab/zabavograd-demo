import {createSpeechConstructor} from './src/speech-constructor.ts';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),words=require('./public/library.json'),data=require('./public/grammar-frames.json'),graph=require('./public/semantic-graph.json');
const gen=createSpeechConstructor(words,data,graph),idx=new Map(words.map(w=>[w.id,w])),fail=[],sample=[];
for(const id of require('/tmp/ids.json')){
 const f=data.frames.find(f=>f.id===id);
 const r=gen.generate({kind:'sentence',frameIds:[id],limit:4,diagnose:true});
 if(!r.items.length){fail.push([f.semantic_intent,[f.verb_id,...f.roles.flatMap(x=>x.allowed_entry_ids)].map(k=>{const w=idx.get(k);return [w?.label,w?.dataDisputed,w?.aliasOf,Object.keys(w?.inflections||{}).slice(0,3)]}),r.diagnostics]);continue}
 assert(r.items.every(x=>x.frameId===id));
 sample.push(r.items[0].text);
}
console.log('SAMPLE',JSON.stringify(sample));console.log('FAILURES',JSON.stringify(fail));assert.equal(fail.length,0);
