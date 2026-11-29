'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=process.argv[2],read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const previous=read(path.join(dir,'library.json')),next=read('public/library.json'),ids=new Set(next.map(w=>w.id));
for(const word of previous)assert(ids.has(word.id),'Runtime entry lost '+word.id);
for(const word of next)for(const v of word.variants||[]){
 assert(v.src.startsWith('/assets/')&&!v.src.includes('..'),'Unsafe image path');
 assert(fs.existsSync(path.join(dir,v.src)),'Asset not published '+v.src);
}
console.log(JSON.stringify({ok:true,previous:previous.length,entries:next.length}));
