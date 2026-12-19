'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../public');
const files=['library-index.json',...['phonetics','morphology','semantics','translations'].map(s=>'library-sections/'+s+'.json'),'library.json','semantic-graph.json','grammar-frames.json','preview/library-workshop/speech-preview.json',...['memory','matching','sorting','conveyor','transformations','maze'].map(g=>'task-catalogs/'+g+'.json')];
for(const file of files){
 const original=fs.readFileSync(path.join(root,file)),dest=path.join(root,file+'.gz');
 let packed;
 try{const previous=fs.readFileSync(dest);if(zlib.gunzipSync(previous).equals(original))packed=previous}catch{}
 if(!packed){packed=zlib.gzipSync(original,{level:9});assert(zlib.gunzipSync(packed).equals(original));fs.writeFileSync(dest,packed)}
 console.log('Runtime pack '+file+': '+original.length+' -> '+packed.length+' bytes ('+Math.round(100*packed.length/original.length)+'%)');
}
