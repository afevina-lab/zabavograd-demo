import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mathMaterial} from '../src/math-material.ts';
const {migrate,numericValue}=createRequire(import.meta.url)('../scripts/library-migrate-number-notation.cjs');
const symbol={id:'digit-2',lemma:'2',legacy_source:{raw:{label:'2'}},illustrations:{senses:[{variants:[{id:'picture-2',src:'/assets/2.webp'}]}]}};
const word={id:'two',lemma:'два',part_of_speech:'numeral',translations:{en:{text:'two'}},phonetic_tags:{data:{sound_tokens:['д','в','а']}}};
test('numeric notation moves losslessly and lexical numerals keep their data',()=>{
 const source={entries:[symbol,word],relations:[]},r=migrate(source);
 assert.deepEqual(r.db.notation_symbols,[symbol]);assert.deepEqual(r.db.entries,[{...word,numeric_value:2}]);assert.equal(r.report.assigned,1);
 assert.deepEqual(source.entries,[symbol,word]);assert.deepEqual(migrate(r.db).db,r.db);
});
test('relations to graphic notation are preserved outside the lexical graph',()=>{
 const relation={id:'link',subject:{id:'two'},object:{id:'digit-2'}};
 const {db}=migrate({entries:[symbol,word],relations:[relation]});
 assert.deepEqual(db.relations,[]);assert.deepEqual(db.notation_relations,[relation]);
});
test('unknown active references block migration rather than silently losing data',()=>{
 assert.throws(()=>migrate({entries:[symbol,{...word,same_lexical_meaning_as:'digit-2'}],relations:[]}),/requires explicit migration/);
});
test('homographs are not guessed and arithmetic is independent of the lexicon',()=>{
 assert.equal(numericValue({lemma:'сорок',part_of_speech:'noun'}),undefined);
 assert.equal(numericValue({lemma:'ноль',part_of_speech:'numeral'}),0);
 assert(mathMaterial({target:10,add:true,subtract:false}).length>0);
});

test('Publication accepts archived digits only when the old identity and images are preserved',()=>{
 const {verifyRetainedWords}=createRequire(import.meta.url)('../scripts/check-library-data-publish.cjs');
 const old={id:'digit-2',label:'2',variants:[{id:'picture-2',src:'/assets/2.webp'}]};
 assert.equal(verifyRetainedWords([old],[],undefined,[{...old,value:2}]),1);
 assert.throws(()=>verifyRetainedWords([old],[],undefined,[{...old,value:3}]),/Invalid notation value/);
 assert.throws(()=>verifyRetainedWords([old],[],undefined,[{...old,value:2,variants:[]}]),/Notation image lost/);
});
