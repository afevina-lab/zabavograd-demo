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

test('stage exact artwork facts, preserve unrelated facts and reject stale artwork',()=>{
 const {apply}=require('../scripts/apply-library-workshop.cjs'),sha='a'.repeat(64),asset='b'.repeat(64);
 const e={id:'a',lemma:'кот',meaning:null,illustrations:{senses:[{id:'s',variants:[{id:'v',src:'/assets/cat.webp'}]}]}};
 const red={id:'red',lemma:'красный',kind:'word',part_of_speech:'adjective',categories:[{path:'Признаки/Цвета'}]};
 const db={entries:[e,red]},op={id:'a',lemma:'кот',meaning:null,source_sha256:sha,kind:'image_observation',target:{sense_id:'s',variant_id:'v',src:'/assets/cat.webp',asset_sha256:asset},expect:null,value:{color:['red']}};
 const packet={format:'zabavograd-workshop-request-v1',request_id:'test',operations:[op]};
 const next=apply(db,packet,{assetHash:()=>asset});
 assert.equal(next.db.entries[0].illustrations.senses[0].variants[0].visual_observations.facts[0].value_id,'red');
 assert.equal(e.illustrations.senses[0].variants[0].visual_observations,undefined);
 assert.throws(()=>apply(db,packet,{assetHash:()=>sha}),/Artwork changed/);
 assert.throws(()=>apply(next.db,packet,{assetHash:()=>asset}),/Observations changed/);
});
test('manual riddle additions respect exact entry and ten-item cap; note is retained separately',()=>{
 const {apply}=require('../scripts/apply-library-workshop.cjs'),e={id:'a',lemma:'кот',meaning:null},db={entries:[e]},base={id:'a',lemma:'кот',meaning:null,source_sha256:'a'.repeat(64)};
 const op={...base,kind:'riddle_add',expect:[],value:{text:'Кто мурлычет?',answer:'кот',source:'Авторская'}};
 const note={...base,kind:'editorial_decision',value:'Проверить значение'};
 const packet={format:'zabavograd-workshop-request-v1',request_id:'test',operations:[op,note]};
 const next=apply(db,packet);
 assert.equal(next.db.entries[0].riddles[0].eligible_for_games,false);assert.equal(next.decisions.length,1);assert.equal(e.riddles,undefined);
 assert.throws(()=>apply(next.db,packet),/Riddles changed/);
 assert.throws(()=>apply(db,packet,{denied:[{text:'Кто мурлычет?'}]}),/rejected/);
});

test('picture decisions stay on one variant and detect concurrent rejection',async()=>{
 const {apply}=require('../scripts/apply-library-workshop.cjs');
 const {default:proposals}=await import('../public/preview/library-workshop/picture-proposals.mjs');
 const p=proposals.find(x=>x.value.color.length===1&&x.value.shape),other={...p,target:{...p.target,variant_id:'other',src:'/assets/other.webp'}};
 assert.equal(p.id,other.id);
 assert.notEqual(p.target.variant_id,other.target.variant_id);
 const variants=[p,other].map(x=>({id:x.target.variant_id,src:x.target.src}));
 const entry={id:p.id,lemma:p.lemma,meaning:p.meaning,illustrations:{senses:[{id:p.target.sense_id,variants}]}};
 const attributes=Object.entries(p.value).map(([field,[id]])=>({id,kind:'word',part_of_speech:'adjective',categories:[{path:'Признаки/'+(field==='color'?'Цвета':'Форма')}]}));
 const db={entries:[entry,...attributes]};
 const options={assetHash:()=>p.target.asset_sha256};
 const op={...p,kind:'picture_rejection',source_sha256:'a'.repeat(64),expect:null,value:{},review:{decision:'reject',proposal:p.value,prior:null}};
 const packet={format:'zabavograd-workshop-request-v1',request_id:'picture',operations:[op]};
 const rejected=apply(db,packet,options).db;
 const first=rejected.entries[0].illustrations.senses[0].variants[0];
 assert.equal(first.visual_observations,undefined);
 assert.equal(first.picture_review.decision,'reject');
 assert.throws(()=>apply(rejected,packet,options),/Review changed/);
 op.kind='image_observation';op.review.decision='accept';op.value=p.value;
 const result=apply(db,packet,options).db.entries[0].illustrations.senses[0].variants;
 assert.equal(result[0].visual_observations.facts.length,2);
 assert.deepEqual(result[1],variants[1]);
 op.value={color:p.value.color};
 assert.throws(()=>apply(db,packet,options),/Proposal changed/);
 op.review.decision='edit';
 assert.equal(apply(db,packet,options).db.entries[0].illustrations.senses[0].variants[0].visual_observations.facts.length,1);
});

test('review each precise proposal once, even when one entry has several questions',()=>{
 const {apply}=require('../scripts/apply-library-workshop.cjs');
 const entry={id:'a',lemma:'мяч',kind:'word',language:'ru',part_of_speech:'noun',translation_candidates:{en:{status:'needs_review',candidates:[{text:'ball'}]},fr:{status:'needs_review',candidates:[{text:'ballon'}]}}};
 const db={entries:[entry],relations:[]};
 const tasks=build(db,'a'.repeat(64)).catalog.rows[0].suggestions;
 assert.equal(tasks.length,2);
 const op={id:'a',lemma:'мяч',source_sha256:'a'.repeat(64),kind:'proposal_decision',key:tasks[0].key,expect:'ball',value:{decision:'accept',text:'ball'}};
 const packet={format:'zabavograd-workshop-request-v1',request_id:'other',operations:[op]};
 const next=apply(db,packet).db;
 assert.equal(build(next,op.source_sha256).catalog.rows[0].review,1);
 assert.throws(()=>apply(next,packet),/already decided/);
 assert.equal(entry.workshop_decisions,undefined);
});
test('review suggestions target distinct pictures',async()=>{
 const {default:pictures}=await import('../public/preview/library-workshop/picture-proposals.mjs');
 assert.equal(new Set(pictures.map(p=>p.target.asset_sha256)).size,pictures.length);
 for(const p of pictures)assert.match(p.target.asset_sha256,/^[a-f0-9]{64}$/);
});
