'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {transform}=require('../scripts/apply-approved-vocabulary-restrictions.cjs');

test('removes approved entries and their relations while restricting manual-only words',()=>{
 const source={entries:[
  {id:'a',lemma:'Хрен',categories:[]},
  {id:'b',lemma:'Война',categories:[{path:'Тема',default_selection:true}]},
  {id:'c',lemma:'Мир',categories:[]},
 ],relations:[{id:'r',child:{id:'a'},parent:{id:'c'}}],categories:[]};
 const result=transform(source);
 assert.deepEqual(result.removed,['Хрен']);
 assert.equal(result.relationsRemoved,1);
 assert.equal(result.db.entries.length,2);
 assert.equal(result.db.entries[0].lexical_eligible_by_default,false);
 assert.equal(result.db.entries[0].pedagogical_context,'history');
 assert.equal(result.db.entries[0].categories[0].default_selection,false);
});
