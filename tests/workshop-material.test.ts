import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const {apply}=createRequire(import.meta.url)('../scripts/apply-library-workshop.cjs');
test('Проверка материала сохраняет цвет и прежнее решение по тому же изображению',()=>{
 const list=JSON.parse(readFileSync('public/preview/library-workshop/material-suggestions.json','utf8'));
 const v=list.find(x=>x.word==='карандаш');
 const prior={decision:'accept',proposal:{color:['red']},asset_sha256:v.hash,request_id:'first'};
 const expect={version:1,asset_sha256:v.hash,facts:[{kind:'attribute',value_id:'red',status:'verified',polarity:'present'}]};
 const image={id:v.variant,src:v.src,visual_observations:expect,picture_review:prior};
 const db={entries:[{id:v.id,lemma:v.word,illustrations:{senses:[{id:v.sense,variants:[image]}]}},
 {id:'red',categories:[{path:'Признаки/Цвета'}]},
 {id:v.attribute,part_of_speech:'adjective',kind:'word',categories:[{path:'Признаки/Материал'}]}]};
 const value={material:[v.attribute]};
 for(const decision of ['accept','reject']){
  const op={id:v.id,lemma:v.word,meaning:null,source_sha256:'a'.repeat(64),kind:decision==='reject'?'picture_rejection':'image_observation',target:{sense_id:v.sense,variant_id:v.variant,asset_sha256:v.hash,src:v.src},expect,value:decision==='reject'?{}:value,review:{decision,prior,proposal:value}};
  const result=apply(db,{format:'zabavograd-workshop-request-v1',request_id:'second',operations:[op]},{assetHash:()=>v.hash});
  const after=result.db.entries[0].illustrations.senses[0].variants[0];
  assert.deepEqual(after.visual_observations.facts.map(f=>f.value_id),decision==='accept'?['red',v.attribute]:['red']);
  assert.deepEqual(after.picture_review.previous,prior);
 }
});
