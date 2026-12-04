import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {verifyRetainedWords}=createRequire(import.meta.url)('../scripts/check-library-data-publish.cjs');
const target={id:'main',label:'мяч',meaning:null,kind:'word',categories:['Игрушки','Спорт'],variants:[{id:'ball',src:'/assets/words/ball.webp'}],weight:70,lexicalEligibleByDefault:true};
const alias={...target,id:'duplicate',aliasOf:'main',weight:0,lexicalEligibleByDefault:false,categories:['Спорт']};
test('publication allows removal of an explicit inactive alias with all its material retained',()=>{
 assert.equal(verifyRetainedWords([target,alias],[target]),1);
 assert.equal(verifyRetainedWords([target,alias],[target,alias]),0);
});
test('publication still rejects lost words, senses, categories and images',()=>{
 assert.throws(()=>verifyRetainedWords([target],[]));
 for(const change of [{aliasOf:undefined},{weight:20},{lexicalEligibleByDefault:true},{label:'другое'},{meaning:'другое значение'},{kind:'digit'}])
  assert.throws(()=>verifyRetainedWords([{...alias,...change}],[target]));
 for(const change of [{variants:[]},{categories:['Игрушки']},{aliasOf:'another'}])
  assert.throws(()=>verifyRetainedWords([alias],[{...target,...change}]));
});
