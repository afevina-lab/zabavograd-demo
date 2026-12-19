import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {generateExerciseWords} from '../src/exercise-generator.ts';
import {createRequire} from 'node:module';
import type {Word} from '../src/material-types.ts';
const require=createRequire(import.meta.url);
test('approved riddle catalog retains the approved snapshot, rejected clues never reach games',()=>{
 const db=require('../scripts/library-source.cjs').readSource().db;
 if(!db.riddle_catalog)return;
 const published=JSON.parse(fs.readFileSync('public/riddles.json','utf8')),words:Word[]=JSON.parse(fs.readFileSync('public/library.json','utf8'));
 assert.equal(published.length,db.riddle_catalog.length);
 assert(published.length>=511);
 const ids=new Map(published.map((r:any)=>[r.id,r]));
 const blocked=new Set(require('../editorial/reviews/riddle-rejection-blocklist.json').map((r:any)=>r.id));
 for(const r of published){assert.equal(r.status,'accepted');assert(!blocked.has(r.id));assert.equal(r.publication_status,'approved_for_project_publication');}
 for(const w of words)for(const r of w.riddles||[]){const p:any=ids.get(r.id);assert(p);assert.equal(p.text,r.text);assert.equal(p.answer,r.answer);assert.equal(p.game_binding.runtime_id,w.id);assert(!blocked.has(r.id));}
 assert(words.some(w=>w.riddles?.length));
 const rows=generateExerciseWords(words,{game:'matching',task:'riddles',presentation:'word',limit:7});
 assert(rows.length>=2);
 assert(rows.every(w=>w.exercise?.prompt.kind==='text'&&w.exercise?.response.kind==='text'));
});
test('text-only and specifically bound riddle answers do not show an unrelated picture',()=>{
 const word:Word={id:'w',label:'олень',topic:null,subcategory:null,position:'',type:null,opposition:[],weight:100,images:2,variants:[{id:'a',src:'/a.webp'},{id:'b',src:'/b.webp'}] as Word['variants'],riddles:[{id:'x',text:'Загадка А',answer:'северный олень',variantId:'b'},{id:'y',text:'Загадка Б',answer:'оленёнок',textOnly:true}]};
 const rows=generateExerciseWords([word],{game:'transformations',task:'riddles',presentation:'image',limit:7});
 assert.equal(rows.length,1);const response=rows[0].exercise?.response;assert(response?.kind==='image');assert.equal(response.src,'/b.webp');
});
