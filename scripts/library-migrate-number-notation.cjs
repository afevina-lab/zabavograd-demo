'use strict';
// Explicit author-approved separation of numeric notation from lexical entries.
// Keep complete old records and relation provenance in the same canonical store.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const store=require('./library-store.cjs');
const names=['ноль','один','два','три','четыре','пять','шесть','семь','восемь','девять','десять','одиннадцать','двенадцать','тринадцать','четырнадцать','пятнадцать','шестнадцать','семнадцать','восемнадцать','девятнадцать','двадцать'];
const values=new Map(names.map((s,i)=>[s,i]));
for(const [s,n] of Object.entries({'нуль':0,'тридцать':30,'сорок':40,'пятьдесят':50,'шестьдесят':60,'семьдесят':70,'восемьдесят':80,'девяносто':90,'сто':100,'двести':200,'триста':300,'четыреста':400,'пятьсот':500,'шестьсот':600,'семьсот':700,'восемьсот':800,'девятьсот':900,'тысяча':1000,'миллион':1000000,'миллиард':1000000000,'триллион':1000000000000}))values.set(s,n);
const norm=s=>String(s||'').normalize('NFC').toLocaleLowerCase('ru').replace(/\u0301/g,'').trim();
const isNotation=e=>/^[0-9]+$/.test(norm(e.lemma))&&Number.isSafeInteger(Number(norm(e.lemma)));
function numericValue(e){
 const s=norm(e.lemma);
 if(!values.has(s))return undefined;
 const pos=e.part_of_speech||e.legacy_source?.raw?.part_of_speech||e.morphology?.data?.lexical_consensus?.part_of_speech||e.morphology?.data?.automatic_proposal?.part_of_speech;
 const numeral=/^(numeral|numr|числительное)$/i.test(pos||'');
 // 'сорок' can also be an inflected noun, 'сто' a noun abbreviation.
 const category=(e.categories||[]).some(c=>/(^|\/)(числа|числительные|цифры|числа и цифры|сч[её]т)(\/|$)/i.test(c.path));
 const meaning=norm(e.meaning);
 if(!numeral&&!category&&!/^(число|числительное|количественное числительное)(\b|\s|$)/u.test(meaning))return undefined;
 return values.get(s);
}
function references(value,ids,key=''){
 if(typeof value==='string')return ids.has(value)&&/(?:^id$|(?:^|_)(?:id|ids)$|Id$|Ids$|^same_lexical_meaning_as$)/.test(key);
 if(Array.isArray(value))return value.some(v=>references(v,ids,key));
 if(value&&typeof value==='object')return Object.entries(value).some(([k,v])=>k!=='legacy_source'&&references(v,ids,k));
 return false;
}
function migrate(db){
 const result=structuredClone(db),previous=result.notation_symbols||[],oldRelations=result.notation_relations||[];
 const symbols=result.entries.filter(isNotation),ids=new Set(symbols.map(e=>e.id));
 assert(previous.every(e=>isNotation(e)),'Unexpected notation record');
 assert(!previous.some(e=>ids.has(e.id)),'Duplicate notation ID');
 const movedRelations=result.relations.filter(r=>references(r,ids));
 result.entries=result.entries.filter(e=>!ids.has(e.id));
 result.relations=result.relations.filter(r=>!references(r,ids));
 // Preserve all historical records byte-for-byte as logical objects, not just images.
 if(symbols.length){result.notation_symbols=[...previous,...symbols];result.notation_relations=[...oldRelations,...movedRelations];}
 let assigned=0;
 for(const e of result.entries){const n=numericValue(e);if(n===undefined)continue;if(e.numeric_value!==undefined)assert.equal(e.numeric_value,n,'Conflicting numeric value '+e.id);else{e.numeric_value=n;assigned++;}}
 // Active linguistic references must not become dangling. Do not guess replacements.
 for(const e of result.entries)assert(!references(e,ids),'Notation reference requires explicit migration: '+e.id+' '+e.lemma);
 for(const field of ['speech_frames','speech_frame_candidates','review_queue'])assert(!references(result[field],ids),'Notation reference in '+field);
 const archive=require('./library-archive-guard.cjs');
 assert.deepEqual(archive.fingerprint(result),archive.fingerprint(db),'Historical archive altered');
 return {db:result,report:{before:db.entries.length,after:result.entries.length,moved:symbols.map(e=>({id:e.id,label:e.lemma,meaning:e.meaning??null,images:(e.illustrations?.senses||[]).flatMap(s=>(s.variants||[]).map(v=>({id:v.id,src:v.src})))})),movedRelations:movedRelations.length,assigned,totalNumericValues:result.entries.filter(e=>Number.isSafeInteger(e.numeric_value)).length}};
}
module.exports={migrate,numericValue,isNotation};
if(require.main===module){
 const root=path.resolve(__dirname,'..'),dir=require('./library-source.cjs').resolveSource(root).path,source=store.load(dir),r=migrate(source.db);
 console.log(JSON.stringify(r.report,null,2));
 assert(r.report.moved.length||r.report.assigned,'No notation migration changes');
 require('./check-library-v2.cjs').checkLibrary(r.db);
 const staging=dir+'.number-notation-candidate';
 store.create(staging,r.db);
 assert.deepEqual(store.load(staging).db,r.db);
 fs.renameSync(dir,dir+'.before-number-notation');
 fs.renameSync(staging,dir);
 fs.rmSync(dir+'.before-number-notation',{recursive:true,force:true});
 fs.writeFileSync(path.join(root,'editorial','number-notation-migration-20261211.json'),JSON.stringify({version:1,source_sha256:source.source_sha256,...r.report},null,2)+'\n');
}
