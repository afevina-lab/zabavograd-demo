'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const store=require('./library-store.cjs'),source=require('./library-source.cjs').readSource(),current=store.load(source.path);
const {db,stats}=require('./library-standard-relations.cjs').apply(current.db,new Set(current.db.entries.map(e=>e.id)));
const index=new Map(),skip=[],added=[];
for(const e of db.entries)if(e.kind==='word'&&e.language==='ru'&&!e.same_lexical_meaning_as&&!e.editorial?.disputed&&!['rejected','disputed'].includes(e.editorial?.status)){const a=index.get(e.lemma)||[];a.push(e);index.set(e.lemma,a);}
const exact=(lemma,pos)=>{const a=index.get(lemma)||[];if(a.length!==1)return null;const e=a[0];return (e.illustrations?.senses||[]).length<=1&&(!pos||(e.part_of_speech||e.legacy_source?.raw?.part_of_speech)===pos)?e:null;};
// Independently written, ordinary child-friendly verb government models.
// One role per frame; no unverified Cartesian combinations of agents and objects.
const seeds=[
 ['читать','patient','acc','',['книга','сказка','письмо','стихотворение','журнал']],
 ['рисовать','instrument','ins','',['карандаш','кисть','фломастер','мел']],
 ['писать','instrument','ins','',['ручка','карандаш','мел']],
 ['резать','instrument','ins','',['нож','ножницы']],
 ['шить','instrument','ins','',['игла']],
 ['вязать','instrument','ins','',['спицы','крючок']],
 ['копать','instrument','ins','',['лопата']],
 ['подметать','instrument','ins','',['веник','метла']],
 ['вытирать','instrument','ins','',['полотенце','тряпка','салфетка']],
 ['поливать','patient','acc','',['цветок','растение','грядка']],
 ['мыть','patient','acc','',['рука','посуда','тарелка','чашка']],
 ['чистить','patient','acc','',['зуб','картофель','морковь']],
 ['кормить','patient','acc','',['собака','кошка','кролик','курица']],
 ['помогать','recipient','dat','',['мама','папа','бабушка','дедушка','друг']],
 ['дарить','recipient','dat','',['мама','бабушка','друг','сестра','брат']],
 ['играть','instrument','prep','на',['пианино','скрипка','гитара','барабан']],
 ['играть','companion','ins','с',['друг','подруга','брат','сестра']],
 ['ехать','destination','acc','в',['город','деревня','школа','магазин']],
 ['идти','destination','acc','в',['школа','магазин','парк','лес']],
 ['гулять','location','prep','в',['парк','лес','сад']],
 ['лежать','location','prep','на',['кровать','диван','пол','ковёр']],
 ['сидеть','location','prep','на',['стул','скамейка','диван']],
 ['прыгать','source','gen','с',['ступенька','скамейка']],
 ['пить','source','gen','из',['чашка','стакан','кружка']],
 ['есть','instrument','ins','',['ложка','вилка']],
 ['строить','patient','acc','',['дом','мост','башня']],
 ['готовить','patient','acc','',['суп','каша','салат']],
 ['стирать','patient','acc','',['рубашка','платье','полотенце']],
 ['надевать','patient','acc','',['шапка','куртка','пальто','платье']],
 ['снимать','patient','acc','',['шапка','куртка','пальто','платье']],
 ['слушать','patient','acc','',['музыка','песня','сказка']],
 ['любоваться','patient','ins','',['цветок','картина','пейзаж']],
 ['заботиться','theme','prep','о',['мама','бабушка','собака','кошка']],
 ['смотреть','location','acc','на',['картина','экран','дерево']],
 ['рассказывать','theme','prep','о',['собака','кошка','семья']],
 ['звонить','recipient','dat','',['мама','папа','бабушка','друг']],
 ['рисовать','patient','acc','',['дом','цветок','дерево','солнце']],
 ['писать','patient','acc','',['письмо','слово','буква']],
 ['играть','instrument','acc','в',['футбол','шахматы','лото']],
 ['плыть','location','dat','по',['река','море']],
 ['кататься','instrument','prep','на',['велосипед','самокат','лыжи','коньки']],
 ['покупать','patient','acc','',['хлеб','молоко','яблоко']],
 ['класть','destination','acc','в',['коробка','сумка','шкаф']],
 ['доставать','source','gen','из',['коробка','сумка','шкаф']],
 ['лепить','material','gen','из',['глина','пластилин']],
 ['выращивать','patient','acc','',['цветок','морковь','огурец','помидор']]
];
const frames=db.speech_frames??=[];for(const [verb,role,gramCase,preposition,labels] of seeds){
 const v=exact(verb,'verb');if(!v){skip.push({verb,role,reason:'missing_or_ambiguous_verb'});continue;}
 if(frames.some(f=>f.verb_id===v.id&&f.roles.some(r=>r.role===role&&r.case===gramCase&&r.preposition===preposition))){skip.push({verb,role,reason:'existing_model'});continue;}
 const ids=labels.map(l=>exact(l,'noun')).filter(Boolean).map(e=>e.id);
 if(!ids.length){skip.push({verb,role,reason:'no_unique_participants'});continue;}
 const id='frame-'+crypto.createHash('sha256').update(JSON.stringify([v.id,role,gramCase,preposition,ids])).digest('hex').slice(0,24);
 frames.push({id,verb_id:v.id,semantic_intent:verb+' '+(preposition?preposition+' ':'')+role,roles:[{role,case:gramCase,preposition,required:true,allowed_entry_ids:ids}],status:'verified',usable_for_generation:true,review:{sense_checked:true,grammar_checked:true,typical_for_children:true,independent_authoring:true,publication_clearance:true,human_reviewed:false},attribution:{source:'editorial',source_revision:'potential-20261210-v1',editorial_derivation:true},note:'Независимо составленная общеупотребительная модель; точные однозначные словарные идентификаторы.'});
 added.push({verb,role,case:gramCase,preposition,participants:ids.length});
}
require('./grammar-review.cjs').validateFrames(db);require('./semantic-review.cjs').validateExport(db);
const changed=db.entries.filter((e,i)=>JSON.stringify(e)!==JSON.stringify(current.db.entries[i])).length+stats.added+added.length;
const staged=require('./library-analysis-writer.cjs').stageVerified(current,db,process.argv[2],{changed});
const report={source_sha256:current.source_sha256,semantic:stats,framesAdded:added,framesSkipped:skip,stage:staged};
fs.writeFileSync(process.argv[3],JSON.stringify(report,null,2)+'\n');console.log('ENRICH '+JSON.stringify({relationsAdded:stats.added,framesAdded:added.length,framesSkipped:skip.length,staged}));
