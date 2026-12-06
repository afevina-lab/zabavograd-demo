import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {countingImage} from '../src/exercise-generator.ts';
import {transformationAnswer} from '../src/transformations.ts';
import type {Word} from '../src/material-types.ts';
const require=createRequire(import.meta.url);
const {autoQuantityAllowed,probableUnit}=require('../scripts/library-quantity-policy.cjs');
const {links}=require('../scripts/import-diminutives.cjs');
const {diminutive}=require('../scripts/library-diminutive-policy.cjs');
const forms={nomn_sing:'карандаш',nomn_plur:'карандаши'};
const base={lemma:'карандаш',part_of_speech:'noun',imageability:{level:'high'},categories:[{path:'Дом и быт/Канцелярия'}]};
test('concrete nouns not on a fixed whitelist are eligible for automatic quantity',()=>{
 assert.equal(autoQuantityAllowed(base,forms,'NOUN,inan,masc'),true);
 assert.equal(autoQuantityAllowed({...base,categories:[{path:'Человек/Одежда, обувь и аксессуары/Обувь'}]},forms),false);
 assert.equal(autoQuantityAllowed({...base,imageability:{level:'low'}},forms),false);
 assert.equal(autoQuantityAllowed({...base,morphology:{data:{counting_enabled:false}}},forms),false);
 assert.equal(autoQuantityAllowed(base,forms,'NOUN,inan,masc,Sgtm'),false);
 assert.equal(probableUnit(base,{label:'карандаш'},true),true);
 assert.equal(probableUnit(base,{label:'карандаш',quantity_observation:{count:2}},true),false);
 assert.equal(probableUnit(base,{label:'карандаш',depiction:'группа'},true),false);
});
test('unit priority and plural fallback',()=>{
 const w={label:'карандаш',autoQuantityAllowed:true,inflections:forms,variants:[{id:'a',src:'/a.webp',quantityUnit:'inferred'},{id:'b',src:'/b.webp',depictedCount:1}]} as Word;
 assert.equal(countingImage(w)?.id,'b');
 assert.equal(countingImage({...w,variants:[w.variants![0]]})?.id,'a');
 assert.equal(countingImage({...w,autoQuantityAllowed:false,variants:[w.variants![0]]}),undefined);
 assert.equal(transformationAnswer(w,'many'),'карандаши');
});
test('external diminutive requires explicit relation, preserves editorial form and rejected state',()=>{
 const r={lang_code:'ru',pos:'noun',word:'котик',senses:[{tags:['diminutive','form-of'],form_of:[{word:'кот'}]}]};
 assert.deepEqual(links(r),[['кот','котик']]);
 assert.deepEqual(links({...r,senses:[{tags:['diminutive','derogatory'],form_of:[{word:'кот'}]}]}),[]);
 const external={value:'котик',status:'machine_checked'};
 assert.equal(diminutive({morphology:{data:{external_diminutive:external}}}),'котик');
 assert.equal(diminutive({morphology:{data:{external_diminutive:external,diminutive:'коток'}}}),'коток');
 assert.equal(diminutive({morphology:{data:{external_diminutive:external,form_reviews:{diminutive:{status:'rejected'}}}}}),undefined);
});
