'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function audit(db,publicDir=path.resolve(__dirname,'../public')){
 const files=[];
 function walk(dir){for(const x of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,x.name);if(x.isDirectory())walk(f);else files.push('/'+path.relative(publicDir,f).replaceAll('\\','/'));}}
 walk(path.join(publicDir,'assets'));
 const images=files.filter(f=>/\.(webp|png|jpe?g|gif|svg|avif)$/i.test(f));
 const dictionary=images.filter(f=>f.startsWith('/assets/words/'));
 const linked=new Map(),missing=[];let variants=0;
 const ids=new Set(db.entries.map(e=>e.id));
 for(const e of db.entries)for(const s of e.illustrations?.senses||[]){
  assert.equal(s.word_id,e.id,'Wrong image owner '+s.id);assert(ids.has(s.word_id));
  for(const v of s.variants||[]){variants++;if(!fs.existsSync(path.join(publicDir,v.src)))missing.push({word_id:e.id,src:v.src});if(!linked.has(v.src))linked.set(v.src,[]);linked.get(v.src).push(e.id);}
 }
 const exceptions=require('../editorial/library-image-exceptions.json').unlinked;
 const orphan=dictionary.filter(f=>!linked.has(f));
 const allowed=new Set(exceptions.map(x=>x.src));
 return {entries:db.entries.length,asset_images:images.length,interface_images:images.length-dictionary.length,dictionary_files:dictionary.length,linked_dictionary_files:dictionary.filter(f=>linked.has(f)).length,variants,missing,unlinked:orphan.map(src=>({src,reason:exceptions.find(x=>x.src===src)?.reason||null})),unexpected_unlinked:orphan.filter(f=>!allowed.has(f)),unexpected_links:exceptions.filter(x=>linked.has(x.src)).map(x=>x.src)};
}
module.exports={audit};
if(require.main===module){const r=audit(require('./library-source.cjs').readSource().db);console.log(JSON.stringify(r,null,2));assert.equal(r.missing.length,0);assert.equal(r.unexpected_unlinked.length,0);assert.equal(r.unexpected_links.length,0);}
