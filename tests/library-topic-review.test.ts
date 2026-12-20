import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {learningPool,initialLearning} from '../src/learning.ts';
import {defaultFilters} from '../src/model.ts';
const require=createRequire(import.meta.url);
const {plan,verifyPublishedCategories}=require('../scripts/library-topic-review.cjs');
const {fingerprint}=require('../scripts/library-store.cjs');
test('topic changes require exact existing sense and category snapshot',()=>{
 const db={schema_version:2,entries:[{id:'a',lemma:'нора',categories:[],selection:{base_weight:50},legacy_source:{raw:{label:'нора'}},illustrations:{senses:[]}}],categories:[{path:'Животные',parent_paths:[]}],relations:[{id:'r'}]};
 const packet={version:1,source_sha256:fingerprint(db),add_categories:[],category_changes:[{id:'a',lemma:'нора',before:[],categories:[{path:'Животные',default_selection:true}]}],import_operations:[]};
 const next=plan(db,packet);assert.deepEqual(next.relations,db.relations);assert.deepEqual(next.entries[0].legacy_source,db.entries[0].legacy_source);
 for(const change of [p=>p.source_sha256='0'.repeat(64),p=>p.category_changes[0].lemma='другое',p=>p.category_changes[0].before=[{}],p=>p.category_changes[0].meaning='changed',p=>p.category_changes[0].categories[0].path='unknown']){
  const p=structuredClone(packet);change(p);assert.throws(()=>plan(db,p));
 }
});
test('published category permission is limited to exact old and new lists',()=>{
 const packet={runtime_category_changes:[{id:'a',before:[],after:['Животные']}]};
 verifyPublishedCategories('a',[],['Животные'],packet);
 assert.throws(()=>verifyPublishedCategories('b',[],['Животные'],packet));
 assert.throws(()=>verifyPublishedCategories('a',['other'],['Животные'],packet));
 assert.throws(()=>verifyPublishedCategories('a',[],['other'],packet));
});
test('all established records have topics; imported unresolved themes are explicitly not lexical material',()=>{
 const db=require('../scripts/library-source.cjs').readSource().db;
 const names=db.entries.filter(e=>e.speech_name?.usage==='child_speech_participant');
 assert(names.length>0);
 for(const e of names){
  assert(e.selection.base_weight>0);
  assert(e.categories.some(c=>c.path==='Человек/Имена'));
 }
 const pending=db.entries.filter(e=>!e.categories.length);
 for(const e of pending){
  if(e.id==='ru-service-verb-byt'){
   assert(e.selection.base_weight>0);assert.equal(e.lexical_eligible_by_default,false);assert.equal(e.illustrations.senses.length,0);continue;
  }
  assert(/^candidate-lex-[a-f0-9]{24}$/.test(e.id),'Established record without topic '+e.id);
  assert.equal(e.editorial?.source,'aoa-lexical-candidates-20261207','Unknown source for unclassified word '+e.id);
  assert.equal(e.lexical_eligible_by_default,false,'Unclassified word must not be used as thematic material '+e.id);
  assert.equal(e.illustrations.senses.length,0,'Illustrated word still needs thematic classification '+e.id);
 }
 for(const l of ['грядка','клумба','теплица','урожай','ученик','дневник','перемена','гнездо','дупло','поводок','бинт','пластырь','сироп','лекарство','таблетка','касса','монета','весна','лето','осень','зима','колесо','подошва','соль','сметана'])assert(db.entries.some(e=>e.lemma===l),l);
 const runtime=require('../public/library.json');
 const runtimeById=new Map(runtime.map(w=>[w.id,w]));
 for(const e of pending){const w=runtimeById.get(e.id);assert(w,'Imported word lost '+e.id);assert.equal(w.lexicalEligibleByDefault,false);assert.deepEqual(w.categories,[]);}
 const furniture=learningPool(runtime,defaultFilters,{...initialLearning,mode:'lexical',categoryPaths:['Дом и быт/Мебель']});
 assert(furniture.some(w=>w.label==='стул'));assert(!furniture.some(w=>w.label==='трон'));
 const dishes=learningPool(runtime,defaultFilters,{...initialLearning,mode:'lexical',categoryPaths:['Дом и быт/Посуда и кухонные принадлежности/Посуда для приготовления пищи']});
 assert(dishes.some(w=>w.label==='кастрюля'));assert(!dishes.some(w=>w.label==='котёл'));

 for(const [l,prefix]of [['трон','Дом и быт/Мебель'],['котёл','Дом и быт/Посуда']]){
  const w=runtime.find(e=>e.label===l);assert(w);assert(!w.categories.some(p=>p.startsWith(prefix)));assert(w.categories.includes('Игры, творчество и увлечения/Сказочные персонажи и предметы'));
 }
 for(const l of ['кровать','стол','стул','шкаф'])assert(runtime.find(e=>e.label===l).categories.includes('Дом и быт/Мебель'));
 for(const l of ['сервант','сотейник','личи'])assert(runtime.find(e=>e.label===l).categories.every(p=>p.startsWith('Расширенный словарь/')));
 assert(!runtime.some(e=>['сансевиерия','скалярия','спатифиллум','хлорофитум'].includes(e.label)));
});
test('all word illustrations are linked except the two explicit author exclusions',()=>{
 const r=require('../scripts/library-image-audit.cjs').audit(require('../scripts/library-source.cjs').readSource().db);
 assert.equal(r.missing.length,0);assert.equal(r.unexpected_unlinked.length,0);assert.equal(r.unexpected_links.length,0);assert.equal(r.unlinked.length,2);
});

test('published spelling correction permits only explicit proper-name capitalization',()=>{
 const p={import_operations:[{lemma:'Дед Мороз',proper_name:true}]},id=require('../scripts/library-import.cjs').nounId('Дед Мороз');
 const verify=require('../scripts/library-topic-review.cjs').verifyPublishedLabel;verify(id,'дед мороз','Дед Мороз',p);
 assert.throws(()=>verify(id,'дед мороз','другой',p));assert.throws(()=>verify('other','дед мороз','Дед Мороз',p));assert.throws(()=>verify(id,'другой','Дед Мороз',p));
});
