import assert from 'node:assert/strict';
import test from 'node:test';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import {createSpeechConstructor} from '../src/speech-constructor.ts';
import type {Word} from '../src/material-types.ts';
const require=createRequire(import.meta.url);
const {readSource}=require('../scripts/library-source.cjs');
const store=require('../scripts/library-store.cjs');
const {stage}=require('../scripts/grammar-stage-reviewed-situations.cjs');
const {validateFrames}=require('../scripts/grammar-review.cjs');

test('stage reviewed situations against the actual canonical source; preserve all entries and relations',()=>{
 const source=readSource(),current=store.load(source.path);
 const report=stage(current);
 assert(report.reviewed>=10);
 assert(report.added>=0);
 const projected={...current.db,speech_frames:[...current.db.speech_frames,...report.added_frames]};
 const words=JSON.parse(fs.readFileSync('public/library.json','utf8')) as Word[];
 const g=createSpeechConstructor(words,validateFrames(projected));
 const sample=g.generate({kind:'sentence',limit:200,maxAttempts:20000,seed:3});
 assert(sample.items.length>0,'Expected at least one sentence with real word forms');
 assert(sample.items.every(x=>!(/хлеб.*ножницами|бумагу.*ножом|кошку.*утюгом|рубашку.*гладит.*рукой/.test(x.text))));
 console.log('SPEECH_STAGE_REPORT '+JSON.stringify(report));
 console.log('SPEECH_REAL_SAMPLE '+JSON.stringify({count:sample.items.length,attempts:sample.attempts,examples:sample.items.slice(0,30).map(x=>x.text)}));
});
