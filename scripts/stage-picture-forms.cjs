'use strict';
const fs=require('node:fs'),store=require('./library-store.cjs'),writer=require('./library-analysis-writer.cjs');
const current=store.load(require('./library-source.cjs').resolveSource().path);
const next=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const changed=writer.verifyUpdate(current.db,next,{fields:['morphology','part_of_speech','translations','translation_candidates']});
console.log(JSON.stringify(writer.stageVerified(current,next,process.argv[3],{changed})));
