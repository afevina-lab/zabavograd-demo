'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function verifyRetainedWords(previous,next){
 const byId=new Map(next.map(w=>[w.id,w]));let consolidated=0;
 for(const word of previous){
  if(byId.has(word.id))continue;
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
const consolidated=verifyRetainedWords(previous,next);
for(const word of next)for(const v of word.variants||[]){
 assert(v.src.startsWith('/assets/')&&!v.src.includes('..'),'Unsafe image path');
 assert(fs.existsSync(path.join(dir,v.src)),'Asset not published '+v.src);
}
console.log(JSON.stringify({ok:true,previous:previous.length,entries:next.length,consolidated}));
}
