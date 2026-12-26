import test from 'node:test';
import assert from 'node:assert/strict';
import {generateExerciseWords} from '../src/exercise-generator.ts';
import {compatibleTask} from '../src/task-registry.ts';
import type {Word} from '../src/material-types.ts';
const w=(id:string,label:string,extra:Partial<Word>={}):Word=>({id,label,topic:null,subcategory:null,position:'',type:null,opposition:[],weight:70,images:0,acquisitionAge:4,...extra});
test('new relation tasks read exact data already present in library',()=>{
 const wood=w('wood','дерево'),table=w('table','стол',{relations:[{type:'made_of',targetId:'wood',label:'дерево'}]});
 assert(compatibleTask('made-of','matching'));assert.equal(generateExerciseWords([table,wood],{task:'made-of',game:'matching',presentation:'word'}).length,1);
 const write=w('write','писать',{relations:[{type:'purpose_of',targetId:'pen',label:'ручка'}]}),pen=w('pen','ручка');
 assert.equal(generateExerciseWords([write,pen],{task:'tool-action',game:'matching',presentation:'word'}).length,1);
});
test('verified government uses actual stored inflection, not guessed suffix',()=>{
 const verb=w('v','читать',{government:[{case:'acc',preposition:'',role:'patient',participants:['n']}]});
 const noun=w('n','книга',{inflections:{nomn_sing:'книга',accs_sing:'книгу'}});
 const result=generateExerciseWords([verb,noun],{task:'cases',game:'matching',presentation:'word'});
 assert.equal(result.length,1);assert.equal(result[0].answer,'читать книгу');
 assert.equal(generateExerciseWords([verb,w('n','книга')],{task:'cases',game:'matching',presentation:'word'}).length,0);
});
test('paired case exercises omit prompts with two different stored answers',()=>{
 const motion=w('motion','бегать',{government:[
  {case:'acc',preposition:'в',role:'destination',participants:['park']},
  {case:'prep',preposition:'в',role:'location',participants:['park']}
 ]});
 const park=w('park','парк',{inflections:{nomn_sing:'парк',accs_sing:'парк',loct_sing:'парке'}});
 const read=w('read','читать',{government:[
  {case:'acc',preposition:'',role:'patient',participants:['book']}
 ]});
 const book=w('book','книга',{inflections:{nomn_sing:'книга',accs_sing:'книгу'}});
 const rows=generateExerciseWords([motion,park,read,book],{task:'cases',game:'matching',presentation:'word'});
 assert.deepEqual(rows.map(row=>[row.label,row.answer]),[['читать (книга)','читать книгу']]);
});
test('approved riddles are playable without inventing negatives',()=>{
 const noun=w('n','кот',{riddles:[{id:'r',text:'Мурлычет и ловит мышей',answer:'кот'}]});
 const rows=generateExerciseWords([noun],{task:'riddles',game:'matching',presentation:'word'});assert.equal(rows.length,1);assert.equal(rows[0].answer,'кот');
 assert(!compatibleTask('riddles','conveyor'));
});
test('transformations retain alternatives of a semantic source',()=>{
 const a=w('a','предмет',{relations:[{type:'made_of',targetId:'b',label:'бумага'},{type:'made_of',targetId:'c',label:'картон'}]});
 const words=[a,w('b','бумага'),w('c','картон')];
 assert.equal(generateExerciseWords(words,{task:'made-of',game:'transformations',presentation:'word'}).length,2);
 assert.equal(generateExerciseWords(words,{task:'made-of',game:'matching',presentation:'word'}).length,1);
});
