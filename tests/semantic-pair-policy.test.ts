import test from 'node:test';
import assert from 'node:assert/strict';
import {generateExerciseWords} from '../src/exercise-generator.ts';
import {pairAccepts,pairsConflict} from '../src/semantic-pair-policy.ts';
import type {Word} from '../src/material-types.ts';
const word=(id:string,label:string,extra:Partial<Word>={}):Word=>({id,label,topic:null,subcategory:null,position:'',type:null,opposition:[],weight:70,images:0,acquisitionAge:4,...extra});
const eats=(targetId:string,label:string)=>({type:'eats',targetId,label});
test('secondary relations and genus descendants block both directions, never create answers',()=>{
 const carrot=word('carrot','морковь',{categories:['Еда и напитки/Овощи'],genusAncestors:[{id:'veg',lemma:'овощ'}]});
 const grass=word('grass','трава'),veg=word('veg','овощ'),rabbit=word('rabbit','кролик',{relations:[eats('carrot','морковь')]});
 const pig=word('pig','свинья',{relations:[eats('grass','трава')],pairExclusions:[{type:'eats',targetIds:[],targetCategories:['Еда и напитки/Овощи']}]});
 const all=[carrot,grass,veg,rabbit,pig],byId=new Map(all.map(w=>[w.id,w]));
 const a={word:rabbit,target:'carrot',all:new Set(['carrot'])},b={word:pig,target:'grass',all:new Set(['grass'])};
 assert(pairsConflict(a,b,['eats'],byId));assert(pairsConflict(b,a,['eats'],byId));
 assert(pairAccepts({word:pig,target:'grass',all:new Set(['veg'])},'carrot',['eats'],byId));
 for(let seed=0;seed<8;seed++){
  const rows=generateExerciseWords(all,{task:'nutrition',game:'matching',presentation:'word',seed});
  assert.equal(rows.length,1);assert(!rows.some(w=>w.exercise?.sourceId==='pig'&&w.answer==='морковь'));
 }
 const sequential=generateExerciseWords(all,{task:'nutrition',game:'transformations',presentation:'word'});
 assert.equal(sequential.length,2);
});
test('possible property is blocking only, not a typical positive answer',()=>{
 const red=word('red','красный'),green=word('green','зелёный');
 const a=word('a','яблоко',{relations:[{type:'typically_has_property',targetId:'red',label:'красный'},{type:'possibly_has_property',targetId:'green',label:'зелёный'}]});
 const b=word('b','огурец',{relations:[{type:'typically_has_property',targetId:'green',label:'зелёный'}]});
 const rows=generateExerciseWords([a,b,red,green],{task:'property-object',game:'matching',presentation:'word'});
 assert.equal(rows.length,1);
});
test('rare or unrelated associations are not inferred',()=>{
 const cat=word('cat','кошка'),grass=word('grass','трава'),byId=new Map([['cat',cat],['grass',grass]]);
 assert.equal(pairAccepts({word:cat,target:'fish',all:new Set(['fish'])},'grass',['eats'],byId),false);
});
