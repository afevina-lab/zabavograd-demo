'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'../public'),raw=fs.readFileSync(path.join(root,'library.json'));
const revision=createHash('sha256').update(raw).digest('hex'),words=JSON.parse(raw);
const keys={phonetics:['sounds','letters','soundTokens','phoneticStatus'],morphology:['formMaterials','inflections','inflectionStatus','inflectionAutomaticCounting','grammar'],semantics:['relations','semanticFacts','kindOf','genusAncestors','generalization'],translations:['translations']};
const owner=new Map(Object.entries(keys).flatMap(([section,fields])=>fields.map(field=>[field,section])));
const sections=Object.fromEntries(Object.keys(keys).map(key=>[key,[]]));
const core=words.map(word=>{
 const base={},details=Object.fromEntries(Object.keys(keys).map(k=>[k,{id:word.id}]));
 for(const [key,value] of Object.entries(word)){const section=owner.get(key);if(section)details[section][key]=value;else base[key]=value;}
 const restored={...base};for(const [section,row] of Object.entries(details)){if(Object.keys(row).length>1)sections[section].push(row);Object.assign(restored,row);}
 assert.deepEqual(restored,word,'Runtime split lost data for '+word.id);return base;
});
function write(file,payload){const dest=path.join(root,file),data=JSON.stringify(payload);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,data);console.log('Runtime section '+file+': '+Buffer.byteLength(data)+' bytes');}
write('library-index.json',{schema:1,revision,words:core});
for(const [section,rows] of Object.entries(sections))write('library-sections/'+section+'.json',{schema:1,revision,section,rows});
