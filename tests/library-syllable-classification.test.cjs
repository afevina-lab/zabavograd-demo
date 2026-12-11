'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{classify,legacyType}=require('../scripts/library-syllable-classification.cjs');
test('approved extended taxonomy classifies spoken clusters and closure',()=>{
 const cases=[['м а м а','1'],['м а ш и н а','2'],['д о м','3'],['п а р о м','4'],['к а ш к а','5'],['к р а н','6.1'],['с т о л','11'],['м о с т','12'],['в з г л'+"'" +' а т','12.2'],['с т р а х','12.2'],['с т р а с т'+"'",'12.3'],['п а р т ф'+"'" +' э л'+"'",'13.1'],['к а р а н д а ш','9']];
 // кран has one syllable, an initial two-consonant cluster.
 cases[5][1]='11';
 for(const [s,code]of cases)assert.equal(classify(s.split(' '))?.code,code,s);
 assert.equal(classify(['а']),null);assert.equal(classify(['м','ы']),null);assert.equal(classify(['V']),null);assert.equal(legacyType('13'),12);assert.equal(legacyType('14'),13);assert.equal(legacyType('12.3'),null);
});
