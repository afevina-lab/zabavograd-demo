'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const store=require('../../scripts/library-store.cjs'),writer=require('../../scripts/library-analysis-writer.cjs');
const current=store.load(require('../../scripts/library-source.cjs').resolveSource().path);
const next=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const changed=writer.verifyUpdate(current.db,next,{fields:['translations','translation_candidates']});
const index=new Map(next.entries.map(e=>[e.id,e]));
for(const e of current.db.entries){
 const n=index.get(e.id);
 for(const [lang,old] of Object.entries(e.translations||{})){
  if(old&&typeof old==='object'){
   const v=n.translations?.[lang];assert(v,'Existing translation removed '+e.id);
   for(const [k,value] of Object.entries(old))assert.deepEqual(v[k],value,'Existing translation field modified '+e.id+' '+lang+' '+k);
  }else assert.deepEqual(n.translations?.[lang],old,'Existing translation modified');
 }
 for(const [lang,v] of Object.entries(n.translations||{})){
  if(e.translations?.[lang])continue;
  assert(['en','fr','es','de'].includes(lang));assert.equal(v.status,'machine_checked');assert(v.text&&v.sources?.length&&v.license,'No source provenance');
 }
}
console.log(JSON.stringify(writer.stageVerified(current,next,process.argv[3],{changed})));
