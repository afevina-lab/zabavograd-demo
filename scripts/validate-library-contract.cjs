'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const schema=JSON.parse(fs.readFileSync(path.join(root,'schemas/library-v2.schema.json'),'utf8'));
// Deliberately limited interpreter for this repository's schema vocabulary.
// Unknown validation keywords fail rather than silently skipping a constraint.
function validate(value,rule,location='$'){
 for(const key of Object.keys(rule))assert(['$schema','$defs','$ref','title','description','type','required','properties','items','const','minimum','maximum'].includes(key),`Unsupported schema keyword ${key}`);
 if(rule.$ref){assert(rule.$ref.startsWith('#/$defs/'));return validate(value,schema.$defs[rule.$ref.slice(8)],location);}
 if(Object.hasOwn(rule,'const'))assert.deepEqual(value,rule.const,location);
 if(rule.type){const actual=Array.isArray(value)?'array':value===null?'null':typeof value;assert.equal(actual,rule.type,`${location}: type`);if(actual==='number'){assert(Number.isFinite(value),location);if(rule.minimum!==undefined)assert(value>=rule.minimum,`${location}: minimum`);if(rule.maximum!==undefined)assert(value<=rule.maximum,`${location}: maximum`);}}
 for(const key of rule.required||[])assert(Object.hasOwn(value,key),`${location}: missing ${key}`);
 for(const [key,child]of Object.entries(rule.properties||{}))if(Object.hasOwn(value,key))validate(value[key],child,`${location}.${key}`);
 if(rule.items)value.forEach((item,i)=>validate(item,rule.items,`${location}[${i}]`));
}
function validateLibrary(db,{assetDir}={}){
 validate(db,schema);
 const ids=new Set(db.entries.map(e=>e.id)),categories=new Set(db.categories.map(c=>c.path));
 assert.equal(ids.size,db.entries.length,'Duplicate entry ID');
 assert.equal(categories.size,db.categories.length,'Duplicate category path');
 assert.equal(new Set(db.relations.map(r=>r.id)).size,db.relations.length,'Duplicate relation ID');
 for(const category of db.categories)for(const parent of category.parent_paths||[])assert(categories.has(parent),`Missing category parent ${parent}`);
 const notation=db.notation_symbols||[],notationIds=new Set(notation.map(e=>e.id));
 assert.equal(notationIds.size,notation.length,'Duplicate notation ID');
 if(db.notation_symbols){assert(db.entries.every(e=>!/^\\d+$/.test(e.lemma)),'Numeric notation leaked into lexical library');}
 for(const entry of notation){validate(entry,schema.$defs.entry);assert(!ids.has(entry.id),'Notation ID still lexical');assert(/^\\d+$/.test(entry.lemma)&&Number.isSafeInteger(Number(entry.lemma)),'Invalid numeric notation');}
 for(const relation of db.notation_relations||[])for(const [key,value]of Object.entries(relation))if(value&&typeof value==='object'&&!Array.isArray(value)&&typeof value.id==='string')assert(ids.has(value.id)||notationIds.has(value.id),'Dangling notation relation '+relation.id+'.'+key);
 for(const entry of [...db.entries,...notation]){if(entry.numeric_value!==undefined)assert(Number.isSafeInteger(entry.numeric_value),'Invalid numeric value '+entry.id);
  for(const category of entry.categories)assert(categories.has(category.path),`Unknown category ${entry.id}: ${category.path}`);
  for(const sense of entry.illustrations.senses||[]){assert.equal(sense.word_id,entry.id,`Sense owner ${sense.id}`);for(const image of sense.variants){assert(image.src.startsWith('/assets/')&&!image.src.includes('..'),`Unsafe image ${image.src}`);const publicDir=require('./library-import.cjs').assetRoot(image.src,path.join(root,'public'),assetDir);assert(fs.existsSync(path.join(publicDir,image.src)),`Missing image ${image.src}`);}}
 }
 for(const relation of db.relations)if(relation.subject||relation.object||relation.child||relation.parent){const endpoints=[relation.subject||relation.child,relation.object||relation.parent];assert(endpoints.every(v=>v&&typeof v.id==='string')&&endpoints[0].id!==endpoints[1].id,'Binary relation needs two distinct entries '+relation.id);}
 for(const relation of db.relations)for(const [key,value]of Object.entries(relation))if(value&&typeof value==='object'&&!Array.isArray(value)&&typeof value.id==='string')assert(ids.has(value.id),`Dangling relation ${relation.id}.${key}: ${value.id}`);
 require('./library-external-proposals.cjs').validate(db);
 require('./semantic-scopes.cjs').validate(db,{assetPath:src=>path.join(require('./library-import.cjs').assetRoot(src,path.join(root,'public'),assetDir),src)});
 return {entries:ids.size,categories:categories.size,relations:db.relations.length};
}
if(require.main===module)console.log(validateLibrary(require('./library-source.cjs').readSource().db));
module.exports={validateLibrary,validate};
