import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {countingImage,generateExerciseWords} from '../src/exercise-generator.ts';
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
 assert.equal(probableUnit({...base,imageability:undefined},{label:'другая подпись',depiction:'default'},true),true);
 assert.equal(autoQuantityAllowed({...base,imageability:{level:'low'},illustrations:{senses:[{variants:[{src:'/x.webp'}]}]}},forms),true);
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

test('diminutive visual mode uses dedicated artwork or half-size original, text mode needs neither',()=>{
 const w={id:'cat',label:'кот',topic:null,subcategory:null,position:'',type:null,opposition:[],weight:90,images:1,variants:[{id:'cat',src:'/cat.webp'}],verifiedForms:{diminutive:'котик'},acquisitionAge:2,formMaterials:{котик:{label:'котик',weight:90,acquisitionAge:2,ageSource:'inherited'}}} as Word;
 const own={...w,id:'kitten',label:'котик',variants:[{id:'kitten',src:'/kitten.webp'}],verifiedForms:{}};
 for(const game of ['memory','matching','transformations'] as const){
  const options={task:'diminutive',game,presentation:'image' as const};
  assert.deepEqual(generateExerciseWords([w],options,undefined,[w])[0]?.exercise?.response,{kind:'image',src:'/cat.webp',label:'котик',scale:.5});
  assert.deepEqual(generateExerciseWords([w],options,undefined,[w,own])[0]?.exercise?.response,{kind:'image',src:'/kitten.webp',label:'котик'});
  const blocked={...w,formMaterials:{котик:{...w.formMaterials!.котик,diminutiveImageAllowed:false,variants:own.variants}}};
  assert.deepEqual(generateExerciseWords([blocked],options,undefined,[blocked,own])[0]?.exercise?.response,{kind:'image',src:'/cat.webp',label:'котик',scale:.5});
  const distinct={...own,meaning:'самостоятельное значение',categories:['Другая тема']};
  assert.deepEqual(generateExerciseWords([w],options,undefined,[w,distinct])[0]?.exercise?.response,{kind:'image',src:'/cat.webp',label:'котик',scale:.5});
  const linked={...w,formMaterials:{котик:{...w.formMaterials!.котик,sourceId:own.id,diminutiveImageAllowed:true,variants:own.variants}}};
  assert.deepEqual(generateExerciseWords([linked],options,undefined,[linked])[0]?.exercise?.response,{kind:'image',src:'/kitten.webp',label:'котик'});
  assert.deepEqual(generateExerciseWords([{...w,variants:[]}],{...options,presentation:'word'},undefined,[w])[0]?.exercise?.response,{kind:'text',text:'котик'});
 }
});

test('quantity eligibility is independent for plural and counting forms',()=>{
 const {generationData}=require('../scripts/library-generation-data.cjs');
 const entry={...base,morphology:{data:{automatic_proposal:{lemma:'карандаш',grammemes:'NOUN,inan,masc',forms:{nomn_sing:'карандаш',nomn_plur:'карандаши',gent_sing:'карандаша',gent_plur:'карандашей'}},form_reviews:{nomn_plur:{status:'disputed'}}}}};
 const count=generationData(entry);
 assert.equal(count.forms.nomn_plur,undefined);
 assert.equal(count.autoQuantity,true);
 assert.deepEqual(count.countForms,{one:'карандаш',two:'карандаша',five:'карандашей'});
 assert.equal(probableUnit(entry,{label:'карандаш'},count.autoQuantity),true);
 const plural=generationData({...entry,morphology:{data:{...entry.morphology.data,form_reviews:{gent_plur:{status:'rejected'}}}}});
 assert.equal(plural.autoQuantity,true);
 assert.equal(plural.forms.nomn_plur,'карандаши');
 assert.equal(plural.countForms,undefined);
});

test('consensus fills missing paradigms but never overrides a rejected form',()=>{
 const {generationData}=require('../scripts/library-generation-data.cjs');
 const w={...base,morphology:{data:{picture_form_consensus:{status:'machine_checked',grammemes:'NOUN,masc',forms:{nomn_sing:'карандаш',nomn_plur:'карандаши',gent_sing:'карандаша',gent_plur:'карандашей'}},form_reviews:{nomn_plur:{status:'rejected'}}}}};
 const g=generationData(w);assert.equal(g.forms.nomn_plur,undefined);assert.equal(g.gender,'м');assert.equal(g.countForms.five,'карандашей');
});
