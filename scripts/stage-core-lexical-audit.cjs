'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),store=require('./library-store.cjs'),writer=require('./library-analysis-writer.cjs');
const current=store.load(require('./library-source.cjs').resolveSource().path),next=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const before=current.db, old=new Set(before.entries.map(e=>e.id)), cats=new Set(before.categories.map(c=>c.path));
assert.deepEqual(next.entries.filter(e=>old.has(e.id)),before.entries,'Existing lexical entries modified');
assert.deepEqual(next.categories.filter(c=>cats.has(c.path)),before.categories,'Existing category modified');
assert.deepEqual(next.relations,before.relations,'Relations modified');
const additions=next.entries.filter(e=>!old.has(e.id));
for(const e of additions){assert(/^core-lex-[a-f0-9]{24}$/.test(e.id));assert(e.illustrations.senses.length===0);assert(e.phonetic_tags.status==='pending_automatic_analysis');}
const {entries:ae,categories:ac,...at}=next,{entries:be,categories:bc,...bt}=before;assert.deepEqual(at,bt,'Unrelated source metadata modified');
console.log(JSON.stringify(writer.stageVerified(current,next,process.argv[3],{changed:additions.length})));
