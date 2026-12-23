#!/usr/bin/env node
'use strict';

const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const store=require('./library-store.cjs');

const REMOVE='бандит воровство хрен понос рвота убить убивать застрелить сожрать убитый душить гроб смертельный умерший умирающий банда выстрел выстрелить бешеный тошнота скандал ругань дурной топить винтовка'.split(' ');
const RESTRICT=['курить','враг','война','стрелять','голый'];
const CONTEXT={война:'history',стрелять:'explicit_context',голый:'nonhuman_only'};
const norm=s=>String(s??'').toLocaleLowerCase('ru').replaceAll('ё','е').trim();

function references(v,ids){
 if(typeof v==='string')return ids.has(v);
 if(Array.isArray(v))return v.some(x=>references(x,ids));
 return !!v&&typeof v==='object'&&Object.values(v).some(x=>references(x,ids));
}

function transform(source){
 const db=structuredClone(source),remove=new Set(REMOVE.map(norm)),restricted=new Set(RESTRICT.map(norm));
 const removedEntries=db.entries.filter(e=>remove.has(norm(e.lemma))),removedIds=new Set(removedEntries.map(e=>e.id));
 db.entries=db.entries.filter(e=>!removedIds.has(e.id));
 const beforeRelations=db.relations.length;
 db.relations=db.relations.filter(r=>!references(r,removedIds));
 let restrictedCount=0;
 for(const entry of db.entries){
  const lemma=norm(entry.lemma);if(!restricted.has(lemma))continue;
  entry.lexical_eligible_by_default=false;
  entry.pedagogical_eligibility='manual_only';
  entry.pedagogical_context=CONTEXT[lemma]||'explicit_context';
  for(const category of entry.categories||[])category.default_selection=false;
  restrictedCount++;
 }
 assert(!references(db,removedIds),'Removed vocabulary is still referenced');
 return {db,removed:removedEntries.map(e=>e.lemma),relationsRemoved:beforeRelations-db.relations.length,restricted:restrictedCount};
}

function replaceModules(directory,db){
 const parent=path.dirname(directory),base=path.basename(directory);
 const stage=path.join(parent,'.'+base+'-restrictions-'+process.pid),backup=path.join(parent,'.'+base+'-backup-'+process.pid);
 store.create(stage,db);
 try{
  fs.renameSync(directory,backup);
  fs.renameSync(stage,directory);
  fs.rmSync(backup,{recursive:true,force:true});
 }catch(error){
  if(!fs.existsSync(directory)&&fs.existsSync(backup))fs.renameSync(backup,directory);
  throw error;
 }finally{
  if(fs.existsSync(stage))fs.rmSync(stage,{recursive:true,force:true});
 }
}

function main(){
 const root=path.resolve(__dirname,'..'),source=require('./library-source.cjs').readSource(root);
 const result=transform(source.db);
 if(!result.removed.length&&!result.restricted)throw Error('Approved vocabulary targets are absent');
 replaceModules(source.path,result.db);
 const verified=require('./library-source.cjs').readSource(root);
 console.log('APPROVED_VOCABULARY '+JSON.stringify({...result,db:undefined,source:source.sha256,result:verified.sha256}));
}

module.exports={transform,references};
if(require.main===module)try{main();}catch(error){console.error(error.stack);process.exitCode=1;}
