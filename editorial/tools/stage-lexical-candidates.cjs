'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const store=require('../../scripts/library-store.cjs'),writer=require('../../scripts/library-analysis-writer.cjs');
const current=store.load(require('../../scripts/library-source.cjs').resolveSource().path),next=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const oldIds=new Set(current.db.entries.map(e=>e.id)),oldEntries=next.entries.filter(e=>oldIds.has(e.id));
const changed=writer.verifyUpdate(current.db,{...next,entries:oldEntries},{fields:['morphology','selection']});
const norm=s=>s.normalize('NFC').toLocaleLowerCase('ru').replaceAll('ё','е');
const oldLemmas=new Set(current.db.entries.filter(e=>e.kind==='word'&&e.language==='ru').map(e=>norm(e.lemma)));
const seen=new Set(),newEntries=next.entries.filter(e=>!oldIds.has(e.id));
for(const e of newEntries){
 assert(/^candidate-lex-[a-f0-9]{24}$/.test(e.id));assert(!oldLemmas.has(norm(e.lemma))&&!seen.has(norm(e.lemma)),'New duplicate '+e.lemma);seen.add(norm(e.lemma));
 assert(e.illustrations.senses.length===0,'New picture without review');
 assert(e.phonetic_tags.status==='pending_automatic_analysis');
 assert(e.selection.familiarity.components.aoa.status==='own_source_value'&&e.selection.familiarity.components.zipf.status==='own_source_value');
}
for(let i=0;i<oldEntries.length;i++){
 const a=current.db.entries[i],b=oldEntries[i];
 const ma=a.morphology?.data||{},mb=b.morphology?.data||{};
 for(const [k,v] of Object.entries(ma)){
  if(k==='diminutive_variants'){assert.deepEqual(mb[k].slice(0,v.length),v);continue;}
  assert.deepEqual(mb[k],v,'Existing morphology modified '+a.id+' '+k);
 }
 const sa=structuredClone(a.selection),sb=structuredClone(b.selection);
 if(sb?.familiarity?.forms?.diminutive&&!sa?.familiarity?.forms?.diminutive)delete sb.familiarity.forms.diminutive;
 assert.deepEqual(sa,sb,'Existing selection modified '+a.id);
}
console.log(JSON.stringify(writer.stageVerified(current,next,process.argv[3],{changed:changed+newEntries.length,added:newEntries.length})));
