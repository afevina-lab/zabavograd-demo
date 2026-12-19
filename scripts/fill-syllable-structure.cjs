'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),store=require('./library-store.cjs'),writer=require('./library-analysis-writer.cjs'),{classify,legacyType,levels}=require('./library-syllable-classification.cjs');
const taxonomy=require('../outputs/library-syllable-structure.json');
const current=store.load(require('./library-source.cjs').resolveSource().path),db=structuredClone(current.db),stats={eligible:0,classified:0,pictured:0,picturedClassified:0,excluded:0,missing:[],byCode:{},byLevel:{},corrections:[]};
const eligible=e=>e.kind==='word'&&e.language==='ru'&&/^[а-яё]+$/iu.test(e.lemma)&&!e.same_lexical_meaning_as&&!e.editorial?.disputed&&!['disputed','rejected'].includes(e.editorial?.status)&&!['preposition','conjunction','particle','pronoun','interjection'].includes(e.part_of_speech||e.legacy_source?.raw?.part_of_speech);
for(const e of db.entries){
 if(!eligible(e)){stats.excluded++;continue;}
 stats.eligible++;const pictured=e.illustrations?.senses?.some(s=>s.variants?.length);if(pictured)stats.pictured++;
 const h=e.phonetic_tags,d=h?.data;
 const t=h?.status==='filled_with_explicit_extended_cases'?d?.sound_tokens:h?.status==='automatic_candidate_needs_review'?(e.machine_analysis?.phonetic?.sound_tokens||d?.sound_tokens):null;
 let value=classify(t);
 if(!value){stats.missing.push({id:e.id,lemma:e.lemma,pictured:!!pictured,reason:t?.length?'outside_approved_structure_taxonomy':'phonetics_missing'});continue;}
 const approved=taxonomy.corrections[e.id];if(approved){stats.corrections.push({id:e.id,lemma:e.lemma,computed:value.code,approved});value={...value,code:approved,level:levels[approved]};}
 h.data??={};h.data.syllable_structure={...value,source:'approved_extended_syllable_taxonomy',revision:'zabavograd-20261125-v1',status:'machine_checked',human_reviewed:!!approved};
 // Keep verified historical type unchanged. Fill only a compatible legacy numeric value.
 if(h.data.markova_type==null&&h.data.markova_type_candidate==null&&legacyType(value.code)!==null)h.data.markova_type_candidate=legacyType(value.code);
 stats.classified++;if(pictured)stats.picturedClassified++;stats.byCode[value.code]=(stats.byCode[value.code]||0)+1;stats.byLevel[value.level]=(stats.byLevel[value.level]||0)+1;
}
const changed=writer.verifyUpdate(current.db,db,{fields:['phonetic_tags']});
const stage=writer.stageVerified(current,db,process.argv[2],{changed});fs.writeFileSync(process.argv[3],JSON.stringify({...stats,changed,stage},null,2)+'\n');
console.log('SYLLABLE_STRUCTURE '+JSON.stringify({...stats,missing:stats.missing.length,changed}));
