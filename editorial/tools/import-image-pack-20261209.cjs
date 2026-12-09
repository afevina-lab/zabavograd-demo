#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const store=require('../../scripts/library-store.cjs'),source=require('../../scripts/library-source.cjs');
const importer=require('../../scripts/library-import.cjs');
const root=path.resolve(__dirname,'../..'), [input,reportFile]=process.argv.slice(2);
assert(input&&reportFile,'Need validated extracted assets and report path');
const norm=s=>String(s??'').normalize('NFC').toLocaleLowerCase('ru').replaceAll('ё','е').trim();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const current=store.load(source.resolveSource(root).path),db=structuredClone(current.db),registryPath=path.join(root,'outputs/image-library.json'),registry=JSON.parse(fs.readFileSync(registryPath,'utf8'));
const pack='image-pack-20261209';
const rows=[
['avtobus','автобус'],['blyudtse','блюдце'],['byk','бык'],['vishnya','вишня',null,null,2,'Две вишни на общей плодоножке; не выдавать как один предмет.'],
['druzya','друг',null,'друзья',3,'Только форма множественного числа; не изображение единственного числа.'],
['zhivotnye','животное',null,'животные',null,'Обобщающая группа животных, не единичное животное.'],
['kaban','кабан'],['kapusta','капуста'],['katushka','катушка'],['kefir','кефир',null,null,null,'Продукт, изображён в упаковке.'],
['klubok','клубок'],['kofta','кофта'],['koshka','кошка'],['krysa','крыса'],['kubik','кубик'],
['kubiki','кубик',null,'кубики',3,'Только форма множественного числа.'],
['limon','лимон'],['molniya','молния',null,null,null,'Атмосферное явление, не застёжка.'],
['moped','мопед'],['mototsikl','мотоцикл'],['orel','орёл'],
['perets','перец','сладкий овощной перец'],['plastilin','пластилин',null,null,null,'Материал для лепки.'],
['plashch','плащ'],['samolet','самолёт'],['semya','семья',null,null,1,'Одна семья, не число отдельных людей.'],
['skvorets','скворец'],['smetana','сметана',null,null,null,'Молочный продукт.'],
['sova','сова'],['soroka','сорока'],['stakan','стакан'],['strekoza','стрекоза'],
['tvorog','творог',null,null,null,'Молочный продукт.'],['trolleybus','троллейбус'],
['fasol','фасоль',null,null,null,'Стручки и зёрна; не единичный счётный предмет.'],
['chaynik-elektricheskiy','чайник','электрический чайник'],['chaynik','чайник','заварочный чайник'],
['chashka','чашка'],['yubka','юбка'],['yula','юла'],
['yabloko-zheltoe','яблоко',null,null,1,'Жёлтое яблоко.','яблоко жёлтое'],
['yabloko-zelenoe','яблоко',null,null,1,'Зелёное яблоко.','яблоко зелёное'],
['yabloko-krasnoe-s-listikom','яблоко',null,null,1,'Красное яблоко с листиком.','яблоко красное с листиком'],
['yabloko','яблоко',null,null,1,'Красное яблоко.','яблоко']];
assert.equal(rows.length,44);
const inventory=JSON.parse(fs.readFileSync(path.join(input,'verified-assets.json'),'utf8'));
const wanted=rows.map(r=>r[0]+'-20261209.webp').sort();
assert.deepEqual(Object.keys(inventory).sort(),wanted);
const report={version:1,source_sha256:current.source_sha256,archive:'library_media_request_20261209.zip',images:[],forms:[],unresolved:[]};
const save=()=>fs.writeFileSync(reportFile,JSON.stringify(report,null,2)+'\n');
const entries=(lemma)=>db.entries.filter(e=>e.language==='ru'&&e.kind==='word'&&norm(e.lemma)===norm(lemma));
const variants=e=>(e.illustrations?.senses||[]).flatMap(s=>s.variants||[]);
function resolve(lemma,meaning){
 let c=entries(lemma).filter(e=>!e.same_lexical_meaning_as);
 if(meaning)c=c.filter(e=>norm(e.meaning)===norm(meaning));
 if(lemma==='молния'&&c.length>1)c=c.filter(e=>e.categories.some(x=>/Погодные явления/i.test(x.path))||/атмосфер|гроз|разряд/i.test(e.meaning||''));
 if(lemma==='мопед'&&c.length>1)c=c.filter(e=>e.categories.some(x=>/Транспорт/.test(x.path)));
 if(lemma==='мопед'&&c.length===0&&entries(lemma).length===0){
  const category='Общество и окружающая среда/Транспорт и специальная техника/Личный транспорт';
  const created=importer.plan(db,[{type:'create_noun',lemma:'мопед',meaning:'Лёгкое двухколёсное моторное транспортное средство.',categories:[category],proposed_weight:50,reason:'Новая иллюстрация автора; отдельное значение, не мотоцикл.'}]).db;
  const added=created.entries[created.entries.length-1];
  db.entries.push(added);db.provenance=created.provenance;
  c=[added];
 }
 if(c.length!==1)throw Error('Expected exactly one active sense: '+lemma+' / '+(meaning||'')+'; candidates '+JSON.stringify(c.map(e=>[e.id,e.meaning])));
 return c[0];
}
function form(target,label){
 const found=entries(label);
 const exact=found.filter(e=>e.same_lexical_meaning_as===target.id&&e.consolidated_form?.role==='plural');
 if(exact.length===1&&found.length===1)return exact[0];
 assert(exact.length<=1&&found.length<=1,'Ambiguous plural '+label);
 let f=found[0];
 if(f){
  assert(!f.same_lexical_meaning_as||f.same_lexical_meaning_as===target.id,'Conflicting plural alias '+label);
  const linked=db.relations.filter(r=>Object.values(r).some(v=>v&&typeof v==='object'&&v.id===f.id));
  assert(!linked.length,'Existing plural has relations requiring review: '+label);
 }else{
  const id=pack+'-form-'+sha(target.id+'\0'+label).slice(0,20);
  assert(!db.entries.some(e=>e.id===id));
  const metric=target.selection?.familiarity?.forms?.plural_nominative;
  f={id,lemma:label,meaning:target.meaning??null,language:'ru',kind:'word',part_of_speech:'noun',selection:{base_weight:metric?.familiarity_score??target.selection.base_weight,scope:target.selection.scope||'general',weight_source:metric?.familiarity_score!=null?'existing_plural_familiarity':'inherited_from_lemma_pending_own_norms'},lexical_eligible_by_default:false,categories:structuredClone(target.categories),phonetic_tags:{status:'pending_automatic_analysis',data:{}},morphology:{status:'pending_automatic_analysis',data:{}},illustrations:{policy:'illustration_planned',planned_variants:1,art_status:'not_assigned',senses:[]},legacy_source:null,editorial:{source:pack,status:'needs_review',note:'Форма множественного числа; не самостоятельная лексема.'}};
  db.entries.push(f);
 }
 f.same_lexical_meaning_as=target.id;f.consolidated_form={role:'plural',target_id:target.id,diminutive_image_allowed:false,decision:'author_approved_20261209'};
 f.lexical_eligible_by_default=false;
 target.morphology??={status:'pending_automatic_analysis',data:{}};target.morphology.data??={};
 const m=target.morphology.data;m.plural_nominative=label;(m.form_reviews??={}).nomn_plur={status:'verified',source:'author_approved_20261209'};
 (m.consolidated_forms??={})[f.id]={label,role:'plural',diminutive_image_allowed:false,source_id:f.id};
 report.forms.push({lemma:target.lemma,target_id:target.id,label,form_id:f.id,existing:!!found[0]});return f;
}
const allKnown=new Map();
for(const e of db.entries)for(const v of variants(e)){if(v.sha256)allKnown.set(v.sha256,{e,v});}
const plan=[];
for(const row of rows){
 const [slug,lemma,meaning,plural,count=1,note,customLabel]=row;
 try {
  const target=resolve(lemma,meaning),owner=plural?form(target,plural):target;
  const name=slug+'-20261209.webp',asset=inventory[name],src='/assets/words/'+name;
  assert(asset&&/^[a-f0-9]{64}$/.test(asset.sha256)&&asset.width>0&&asset.height>0,'Missing verified asset');
  const bytes=fs.readFileSync(path.join(input,name));assert.equal(sha(bytes),asset.sha256);
  const old=allKnown.get(asset.sha256);
  if(old){assert.equal(old.e.id,owner.id,'Same asset already belongs to another entry');assert(fs.existsSync(path.join(root,'public',old.v.src)),'Existing link lacks file');report.images.push({label:customLabel||plural||lemma,word_id:owner.id,src:old.v.src,status:'already_linked',sha256:asset.sha256});continue;}
  const dest=path.join(root,'public',src);assert(!fs.existsSync(dest),'Asset path collision '+src);
  assert(owner.illustrations&&Array.isArray(owner.illustrations.senses),'Missing illustration policy '+owner.id);
  assert(owner.illustrations.senses.length<=1,'Multiple senses in entry; inspect '+owner.id);
  const sense=owner.illustrations.senses[0]||{id:owner.id+'-'+pack+'-sense',word_id:owner.id,label:owner.lemma,meaning:owner.meaning??owner.lemma,topic:null,subcategory:null,variants:[]};
  assert.equal(sense.word_id,owner.id);
  const v={id:pack+'-'+slug+'-image',src,label:customLabel||plural||lemma,sha256:asset.sha256,width:asset.width,height:asset.height,format:'webp',source:pack,review_note:note||'Иллюстрация соответствует указанному значению.'};
  if(count===1)v.quantity_observation={status:'verified',count:1,review_method:'visual_single_object',asset_sha256:asset.sha256};
  else v.quantity_observation={status:'not_eligible_for_single_unit',review_note:'Группа объектов или вещество; не использовать как единичный объект для счёта.',asset_sha256:asset.sha256};
  sense.variants.push(v);owner.illustrations.senses=[sense];owner.illustrations.art_status='assigned';owner.illustrations.planned_variants=Math.max(sense.variants.length,owner.illustrations.planned_variants||0);
  const rs=registry.senses.find(s=>s.id===sense.id);
  if(rs){assert.equal(rs.word_id,owner.id,'Registry owner mismatch');assert(!rs.variants.some(x=>x.src===src||x.sha256===asset.sha256));rs.variants.push(structuredClone(v));}
  else registry.senses.push(structuredClone(sense));
  allKnown.set(asset.sha256,{e:owner,v});plan.push({name,src,dest,asset});
  report.images.push({label:v.label,lemma:target.lemma,word_id:owner.id,src,sha256:asset.sha256,status:'linked',form:plural?'plural':null});
 }catch(e){report.unresolved.push({asset:row[0],lemma:row[1],reason:e.message});}
}
save();
assert.equal(report.unresolved.length,0,'Unresolved mappings: '+JSON.stringify(report.unresolved));
assert.equal(report.images.length,44);
assert.equal(variants(resolve('друг')).length,0,'Singular друг must remain without picture');
assert.deepEqual(db.relations,current.db.relations,'Relations changed');
assert.deepEqual(db.categories,current.db.categories,'Category taxonomy changed');
for(const old of current.db.entries){const e=db.entries.find(x=>x.id===old.id);assert(e,'Lost word');assert.deepEqual(e.legacy_source,old.legacy_source,'Archive changed');for(const v of variants(old))assert(variants(e).some(x=>x.id===v.id&&x.src===v.src),'Existing picture lost');}
for(const p of plan){fs.copyFileSync(path.join(input,p.name),p.dest,fs.constants.COPYFILE_EXCL);importer.verifyAsset(p.src,p.asset.sha256,path.join(root,'public'));}
fs.writeFileSync(registryPath,JSON.stringify(registry,null,2)+'\n');
require('../../scripts/validate-library-contract.cjs').validateLibrary(db);
const dir=source.resolveSource(root).path,next=dir+'-image-pack-stage';
store.create(next,db);
assert.equal(store.load(next).db.entries.length,db.entries.length);
fs.rmSync(dir,{recursive:true});fs.renameSync(next,dir);
report.result_source_sha256=store.load(dir).source_sha256;report.summary={total:report.images.length,new_links:plan.length,already_linked:report.images.length-plan.length,form_records:report.forms.length};save();
console.log(JSON.stringify(report.summary));
