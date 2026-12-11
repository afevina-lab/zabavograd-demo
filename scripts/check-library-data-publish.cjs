'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function verifyRetainedWords(previous,next,migration,notation=[]){
 const notationById=new Map(notation.map(row=>[row.id,row]));
 const approved=new Map((migration?.removed||[]).map(r=>[r.id,r]));
 const byId=new Map(next.map(w=>[w.id,w]));let consolidated=0;
 for(const word of previous){
  if(byId.has(word.id))continue;
  const symbol=notationById.get(word.id);
  if(symbol){assert.equal(symbol.label,word.label,'Notation label changed');assert(/^\d+$/.test(symbol.label)&&Number(symbol.label)===symbol.value,'Invalid notation value');for(const image of word.variants||[])assert(symbol.variants?.some(v=>v.id===image.id&&v.src===image.src),'Notation image lost '+image.id);consolidated++;continue;}
  const change=approved.get(word.id);
  if(change){
   assert.equal(word.label,change.label,'Explicit migration old label differs '+word.id);
   assert.equal(word.meaning??null,change.meaning??null,'Explicit migration old meaning differs '+word.id);
   if(change.target_id){
    const target=byId.get(change.target_id);
    assert(target&&!target.aliasOf&&target.label===change.target_label,'Normalized target missing '+word.id);
    for(const image of word.variants||[])assert(target.variants?.some(v=>v.id===image.id&&v.src===image.src),'Normalized image lost '+image.id);
   }else assert.equal(change.reason,'explicit_author_removal','Invalid removal authorization '+word.id);
   consolidated++;continue;
  }
  const target=word.aliasOf&&byId.get(word.aliasOf);
  assert(target&&!target.aliasOf&&word.weight===0&&word.lexicalEligibleByDefault===false,'Runtime entry lost '+word.id);
  assert.equal(target.label,word.label,'Alias spelling differs '+word.id);
  assert.equal(target.meaning??null,word.meaning??null,'Alias meaning differs '+word.id);
  assert.equal(target.kind,word.kind,'Alias kind differs '+word.id);
  for(const category of word.categories||[])assert(target.categories?.includes(category),'Alias category lost '+category);
  for(const image of word.variants||[])assert(target.variants?.some(v=>v.id===image.id&&v.src===image.src),'Alias image lost '+image.id);
  consolidated++;
 }
 return consolidated;
}
module.exports={verifyRetainedWords};
if(require.main===module){
const dir=process.argv[2],read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const previous=read(path.join(dir,'library.json')),next=read('public/library.json');
const migrationFile=path.join(__dirname,'../editorial/library-normalization-20261204.json');
const consolidated=verifyRetainedWords(previous,next,fs.existsSync(migrationFile)?read(migrationFile):undefined,(require('./library-source.cjs').readSource().db.notation_symbols||[]).map(e=>({id:e.id,label:e.lemma,value:Number(e.lemma),variants:(e.illustrations?.senses||[]).flatMap(s=>s.variants||[])})));
for(const word of next)for(const v of word.variants||[]){
 assert(v.src.startsWith('/assets/')&&!v.src.includes('..'),'Unsafe image path');
 assert(fs.existsSync(path.join(dir,v.src)),'Asset not published '+v.src);
}
console.log(JSON.stringify({ok:true,previous:previous.length,entries:next.length,consolidated}));
}
