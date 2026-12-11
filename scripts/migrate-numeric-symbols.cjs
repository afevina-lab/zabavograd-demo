'use strict';
// Domain-specific, lossless removal of nonlexical decimal notation from the canonical word list.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const store=require('./library-store.cjs');
const {readSource}=require('./library-source.cjs');
const numbers=new Map(Object.entries({ноль:0,нуль:0,один:1,одна:1,одно:1,два:2,две:2,три:3,четыре:4,пять:5,шесть:6,семь:7,восемь:8,девять:9,десять:10,одиннадцать:11,двенадцать:12,тринадцать:13,четырнадцать:14,пятнадцать:15,шестнадцать:16,семнадцать:17,восемнадцать:18,девятнадцать:19,двадцать:20,тридцать:30,сорок:40,пятьдесят:50,шестьдесят:60,семьдесят:70,восемьдесят:80,девяносто:90,сто:100,двести:200,триста:300,четыреста:400,пятьсот:500,шестьсот:600,семьсот:700,восемьсот:800,девятьсот:900,тысяча:1000,миллион:1000000,миллиард:1000000000}));
function plan(input){
 const db=structuredClone(input),removed=db.entries.filter(e=>/^\d+$/u.test(e.lemma)&&Number.isSafeInteger(Number(e.lemma)));
 const ids=new Set(removed.map(e=>e.id)),mapped=[],resources=db.numeric_symbols??[];
 assert(Array.isArray(resources),'Unexpected numeric resources');
 // Retain the original symbol media metadata, not a second lexical word.
 for(const e of removed){
  assert(!resources.some(r=>r.source_id===e.id),'Duplicate symbol resource '+e.id);
  resources.push({source_id:e.id,notation:e.lemma,value:Number(e.lemma),illustrations:e.illustrations});
 }
 db.entries=db.entries.filter(e=>!ids.has(e.id));
 // Never silently delete a relation, reviewed fact, or foreign key. Old records
 // remain recoverable from Git; if a live link exists, stop for explicit migration.
 const refs=[];
 function scan(v,p){
  if(typeof v==='string'){if(ids.has(v)&&refs.length<100)refs.push({path:p,id:v});return;}
  if(v&&typeof v==='object')for(const [k,x]of Object.entries(v)){if(ids.has(k)&&refs.length<100)refs.push({path:p+'/'+k,id:k});scan(x,p+'/'+k);}
 }
 for(const [k,v]of Object.entries(db))if(k!=='numeric_symbols')scan(v,'/'+k);
 assert(!refs.length,'Numeric symbols have live references: '+JSON.stringify(refs));
 for(const e of db.entries){
  const lemma=e.lemma?.toLocaleLowerCase('ru'),value=numbers.get(lemma);
  if(e.language!=='ru'||e.kind!=='word'||value===undefined)continue;
  const pos=e.part_of_speech??e.legacy_source?.raw?.part_of_speech;
  if(pos!=='numeral'&&!(['ноль','нуль','тысяча','миллион','миллиард'].includes(lemma)&&pos==='noun'))continue;
  if(e.numeric_value!==undefined)assert.equal(e.numeric_value,value,'Conflicting numeric value '+e.id);
  else{e.numeric_value=value;mapped.push({id:e.id,lemma:e.lemma,value});}
 }
 if(resources.length)db.numeric_symbols=resources;
 assert.equal(db.entries.length,input.entries.length-removed.length);
 for(const e of db.entries){const before=input.entries.find(x=>x.id===e.id);const {numeric_value:_a,...a}=e,{numeric_value:_b,...b}=before;assert.deepEqual(a,b,'Unrelated entry modified '+e.id);}
 assert.deepEqual(db.relations,input.relations);
 assert.deepEqual(db.categories,input.categories);
 assert.equal(resources.length,(input.numeric_symbols??[]).length+removed.length);
 return {db,report:{before:input.entries.length,after:db.entries.length,removed:removed.map(e=>({id:e.id,notation:e.lemma,images:(e.illustrations?.senses??[]).flatMap(s=>s.variants??[]).map(v=>v.src)})),mapped}};
}
module.exports={plan};
if(require.main===module){
 const current=readSource(),{db,report}=plan(current.db);
 console.log(JSON.stringify({source:current.sha256,...report},null,2));
 assert(report.removed.length||report.mapped.length,'No changes');
 require('./validate-library-contract.cjs').validateLibrary(db);
 const dest=path.resolve(process.argv[2]??'');
 assert(process.argv.length===3&&!fs.existsSync(dest),'Require new candidate directory');
 store.create(dest,db);
 assert.deepEqual(store.load(dest).db,db);
}
