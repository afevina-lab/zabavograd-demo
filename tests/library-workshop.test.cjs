const test=require('node:test'),assert=require('node:assert/strict');
const {build,present}=require('../scripts/build-library-workshop.cjs');
test('canonical detail preserves values, exact relations and per-language coverage',()=>{
 const e={id:'a',lemma:'кот',language:'ru',kind:'word',part_of_speech:'noun',categories:[{path:'Животные'}],selection:{base_weight:75},phonetic_tags:{data:{sound_tokens:['к','о','т'],stress_syllable:1,syllable_count:1}},morphology:{data:{plural_nominative:'коты',diminutive_enabled:false}},translations:{en:{text:'cat'},de:{text:'Katze'}},riddles:[{id:'r',status:'accepted',text:'Загадка'}],illustrations:{senses:[{id:'s',variants:[{id:'v',src:'/assets/words/cat.webp',visual_observations:{facts:[{kind:'attribute',value_id:'c',polarity:'present',status:'verified'}]}}]}]},legacy_source:{raw:{x:1}}};
 const b={id:'b',lemma:'и',kind:'word',language:'ru',part_of_speech:'conjunction',illustrations:{policy:'text_only'}};
 const c={id:'c',lemma:'серый',kind:'word',language:'ru',part_of_speech:'adjective',categories:[{path:'Признаки/Цвета'}]};
 const rel={id:'r1',type:'example',subject:{id:'a',lemma:'кот'},object:{id:'b',lemma:'и'}};
 const result=build({entries:[e,b,c],relations:[rel],review_queue:[]},'a'.repeat(64));
 const [cat,conjunction]=result.catalog.rows;
 assert.equal(cat.status.en,'filled');assert.equal(cat.status.fr,'missing');assert.equal(cat.status.riddles,'filled');assert.equal(cat.status.color,'filled');assert.equal(cat.status.shape,'missing');assert.equal(cat.status.diminutive,'na');assert.equal(cat.status.plural,'filled');assert.equal(cat.status.phonetics,'filled');assert.equal(conjunction.status.morphology,'na');assert.equal(conjunction.status.images,'na');assert.equal(conjunction.status.riddles,'na');
 assert.equal(cat.relations,1);assert.deepEqual(result.details[0][1].entry,e);assert.deepEqual(result.details[0][1].relations,[rel]);assert.equal(result.details[0][1].source_sha256,'a'.repeat(64));
 for(const row of result.catalog.rows)assert.deepEqual(Object.keys(row.status).sort(),Object.keys(result.catalog.labels).sort());
});
test('false and zero remain explicit values rather than empty placeholders',()=>{assert.equal(present(false),true);assert.equal(present(0),true);assert.equal(present([]),false);assert.equal(present(null),false)});
