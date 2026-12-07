#!/usr/bin/env node
'use strict';
// Single working-branch audit; no deletion of lexical identities or unverified media.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const store=require('../../scripts/library-store.cjs'),source=require('../../scripts/library-source.cjs'),writer=require('../../scripts/library-analysis-writer.cjs');
const [dest,reportFile]=process.argv.slice(2);
assert(dest&&reportFile);
const cur=store.load(source.resolveSource().path),db=structuredClone(cur.db);
const git=(...args)=>execFileSync('git',args,{maxBuffer:128*1024*1024,encoding:'utf8'}).trim();
const gitBytes=(...args)=>execFileSync('git',args,{maxBuffer:128*1024*1024});
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const norm=v=>String(v??'').normalize('NFC').toLowerCase().replace(/\u0301/g,'').replace(/ё/g,'е').trim();
const stable=o=>Array.isArray(o)?o.map(stable):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,stable(o[k])])):o;
const canonical=o=>JSON.stringify(stable(o));
const add=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)};
const groups=m=>[...m].filter(([,v])=>v.length>1).map(([key,rows])=>({key,rows}));
const brief=e=>({id:e.id,lemma:e.lemma,meaning:e.meaning,part_of_speech:e.part_of_speech,kind:e.kind,alias:e.same_lexical_meaning_as||null,categories:e.categories.map(c=>c.path),images:e.illustrations.senses.flatMap(s=>s.variants.map(v=>v.src))});
const entries=db.entries,byId=new Map(entries.map(e=>[e.id,e])),byLemma=new Map();
for(const e of entries)if(e.language==='ru'&&e.kind==='word')add(byLemma,norm(e.lemma),e);
const targetWords=['муха','шмель','сосна','музыкант'];
const targetSet=new Set(targetWords.map(norm));
const nameRE=/(?:^|[\/_. -])(?:муха|шмель|сосна|музыкант|мультиинструменталист|mukha|muha|mucha|shmel|shmyel|shmiel|sosna|pine(?:[-_ ]tree)?|muzykant|muzikant|musician|multi[-_ ]?instrumentalist|bumblebee|bumble[-_ ]bee|fly|housefly)(?:$|[\/_. -])/iu;
const adult=new Set('курица петух гусь гусыня гусак утка селезень индейка индюк цесарка цесарь перепел перепелка перепёлка'.split(' ').map(norm));
const young=new Set('цыплёнок утёнок гусёнок индюшонок цесарёнок перепелёнок'.split(' ').map(norm));
const ambiguous=new Set(['утка','гусь','перепел','перепелка','цесарь'].map(norm));
const root='Животный мир/',birds=root+'Птицы',dom=root+'Домашние животные',aux=root+'Вспомогательные/Детёныши';
const adultBird=birds+'/Домашние',adultDom=dom+'/Домашние птицы',youngBird=birds+'/Птенцы домашних птиц',youngDom=dom+'/Детёныши/Птенцы домашних птиц';
const original=structuredClone(db);
const report={version:1,source_commit:git('rev-parse','HEAD'),source_sha256:cur.source_sha256,counts:{entries:entries.length,relations:db.relations.length,categories:db.categories.length},category_changes:[],categories_added:[],bird_review:[],family_review:[],family_changes:[],target_images:{},history:{},restored_images:[],duplicates:{},limitations:[]};
const save=()=>fs.writeFileSync(reportFile,JSON.stringify(report,null,2)+'\n');
const cats=new Set(db.categories.map(c=>c.path));
function ensureCat(p){if(cats.has(p))return;const parts=p.split('/'),parents=parts.slice(0,-1).map((_,i)=>parts.slice(0,i+1).join('/'));assert(parents.every(x=>cats.has(x)),'Missing category ancestor '+p);db.categories.push({path:p,parent_paths:parents});cats.add(p);report.categories_added.push(p)}
[adultBird,adultDom,youngBird,youngDom].forEach(ensureCat);
function animalCandidate(e){
 const p=e.categories.map(c=>c.path);
 if(p.some(x=>x.startsWith(birds)||x.startsWith(dom)||x===aux))return true;
 if(p.some(x=>x.startsWith(root+'Дикие животные')))return false;
 if(e.meaning&& !/птиц|домашн|самец|самка|птенец|дет[её]ныш/i.test(String(e.meaning)))return false;
 return !ambiguous.has(norm(e.lemma)) && (byLemma.get(norm(e.lemma))||[]).filter(x=>x.part_of_speech==='noun'||!x.part_of_speech).length===1 && !p.some(x=>!x.startsWith(root));
}
const selected=new Map();
for(const e of entries){
 const l=norm(e.lemma);
 if(e.language!=='ru'||e.kind!=='word'||(!adult.has(l)&&!young.has(l)))continue;
 if((e.part_of_speech&&e.part_of_speech!=='noun')||e.same_lexical_meaning_as||!animalCandidate(e)){report.bird_review.push({entry:brief(e),reason:'ambiguous_or_nonanimal_entry_not_modified'});continue}
 add(selected,l,e);
 const juvenile=young.has(l),needed=juvenile?[youngBird,youngDom]:[adultBird,adultDom],before=structuredClone(e.categories);
 // Keep independent bird traits and auxiliary/lexical eligibility. Replace only erroneous adult
 // memberships for chicks and flat domestic categories superseded by explicit child categories.
 const remove=new Set(juvenile?[adultBird,adultDom,dom+'/Сельскохозяйственные животные',dom+'/Детёныши',dom,birds]:[dom+'/Сельскохозяйственные животные',dom,birds]);
 const prior=before.find(c=>c.path===needed[0])||before.find(c=>remove.has(c.path))||before.find(c=>c.path.startsWith(root));
 e.categories=e.categories.filter(c=>!remove.has(c.path));
 for(const p of needed)if(!e.categories.some(c=>c.path===p))e.categories.push({...structuredClone(prior||{default_selection:!juvenile}),path:p});
 if(canonical(before)!==canonical(e.categories))report.category_changes.push({id:e.id,lemma:e.lemma,before,after:e.categories});
}
const familySets=[['петух','курица','цыплёнок'],['селезень','утка','утёнок'],['гусь','гусыня','гусёнок'],['индюк','индейка','индюшонок'],['цесарь','цесарка','цесарёнок'],['перепел','перепёлка','перепелёнок']];
const endpoint=e=>({id:e.id,lemma:e.lemma});
for(const words of familySets){
 const ls=words.map(norm),roles=['male','female','offspring'],candidates=ls.map(l=>selected.get(l)||[]);
 const relevant=db.relations.filter(r=>r.type==='animal_family'&&[r.male,r.female,r.adult,r.offspring].some(v=>v?.id&&ls.includes(norm(byId.get(v.id)?.lemma))));
 const rows=candidates.map(a=>a.map(brief));
 const rec={words,candidates:rows,before:structuredClone(relevant),issues:[]};
 if(candidates.every(a=>a.length===1)){
  const es=candidates.map(a=>a[0]);
  const exact=relevant.filter(r=>roles.every((k,i)=>!r[k]?.id||r[k].id===es[i].id)&&(!r.adult?.id||es.slice(0,2).some(e=>e.id===r.adult.id)));
  if(relevant.length===1&&exact.length===1){
   const r=exact[0],before=structuredClone(r);
   roles.forEach((k,i)=>{if(!r[k]?.id)r[k]=endpoint(es[i])});
   if(canonical(before)!==canonical(r))report.family_changes.push({id:r.id,before,after:structuredClone(r)});
  }else if(!relevant.length){
   const id='family-domestic-audit-'+sha(Buffer.from(es.map(e=>e.id).join('\0'))).slice(0,20);
   assert(!db.relations.some(r=>r.id===id));
   const r={id,type:'animal_family',male:endpoint(es[0]),female:endpoint(es[1]),offspring:endpoint(es[2]),status:'editorial_verified',characteristicness:'characteristic',characteristicness_origin:{revision:'domestic-bird-audit-20261207',method:'unambiguous_domestic_bird_family',review_required:false}};
   db.relations.push(r);report.family_changes.push({id,before:null,after:r});
  }else rec.issues.push('multiple_or_conflicting_family_records_not_modified');
 }else rec.issues.push('missing_or_ambiguous_unique_family_member');
 rec.after=structuredClone(db.relations.filter(r=>r.type==='animal_family'&&[r.male,r.female,r.adult,r.offspring].some(v=>v?.id&&ls.includes(norm(byId.get(v.id)?.lemma)))));
 report.family_review.push(rec);
}
save();
// Whole-library identities and senses: flag differences instead of equating spelling with meaning.
const idMap=new Map(),lexMap=new Map(),meaningMap=new Map(),senseIds=new Map(),variantIds=new Map(),srcMap=new Map(),formPairs=new Map(),assetHashes=new Map(),filePaths=new Map(),formDetails=[];
for(const e of entries){
 add(idMap,e.id,brief(e));
 const key=[e.language,e.kind,norm(e.lemma)].join('|');
 add(lexMap,key,brief(e));
 add(meaningMap,key+'|'+norm(e.part_of_speech)+'|'+norm(e.meaning),brief(e));
 for(const s of e.illustrations.senses){
  add(senseIds,s.id,{entry:e.id,lemma:e.lemma,label:s.label,meaning:s.meaning});
  for(const v of s.variants){
   const r={entry:e.id,lemma:e.lemma,sense:s.id,variant:v.id,src:v.src,declared_sha256:v.sha256||null};
   add(variantIds,e.id+'|'+s.id+'|'+v.id,r);add(srcMap,v.src,r);
  }
 }
 if(e.language!=='ru'||e.kind!=='word')continue;
 const m=e.morphology?.data||{};
 const forms=[];
 const push=(field,v)=>{if(typeof v==='string'&&norm(v)&&norm(v)!==norm(e.lemma))forms.push({field,value:v})};
 for(const k of ['diminutive','plural_nominative'])push(k,m[k]);
 push('external_diminutive',m.external_diminutive?.value);
 for(const v of m.diminutive_variants||[])push('diminutive_variants',v?.value);
 for(const k of ['lexical_consensus','picture_form_consensus','approved_form_subset','automatic_proposal'])for(const [f,v] of Object.entries(m[k]?.forms||{}))push(k+'.'+f,v);
 for(const f of forms)for(const other of byLemma.get(norm(f.value))||[]){
  if(other.id===e.id||other.same_lexical_meaning_as||e.same_lexical_meaning_as)continue;
  const k=e.id+'|'+other.id;
  add(formPairs,k,f);if(!formDetails.some(x=>x.key===k))formDetails.push({key,base:brief(e),other:brief(other)});
 }
}
const walk=d=>fs.existsSync(d)?fs.readdirSync(d,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(path.join(d,x.name)):[path.join(d,x.name)]):[];
for(const f of walk('public/assets/words').filter(f=>/\.(webp|png|jpe?g|gif)$/i.test(f))){
 const p='/'+f.replace(/^public\//,'');const h=sha(fs.readFileSync(f));filePaths.set(p,h);add(assetHashes,h,p);
}
report.duplicates={
 entry_ids:groups(idMap),relation_ids:groups(new Map([...new Set(db.relations.map(r=>r.id))].map(id=>[id,db.relations.filter(r=>r.id===id).map(r=>r.type)]))),
 same_spelling:groups(lexMap),same_spelling_pos_meaning:groups(meaningMap),sense_ids:groups(senseIds),variant_ids_within_sense:groups(variantIds),
 shared_asset_paths:groups(srcMap),identical_asset_files:groups(assetHashes),
 parallel_forms:formDetails.map(x=>({...x,evidence:formPairs.get(x.key)})),
 missing_linked_assets:[...srcMap].filter(([p])=>p.startsWith('/assets/words/')&&!filePaths.has(p)).map(([src,links])=>({src,links})),
 mismatched_declared_hashes:[...srcMap].flatMap(([src,links])=>filePaths.has(src)?links.filter(x=>x.declared_sha256&&x.declared_sha256!==filePaths.get(src)).map(x=>({...x,actual:filePaths.get(src)})):[]),
 unlinked_word_assets:[...filePaths].filter(([p])=>!srcMap.has(p)).map(([src,sha256])=>({src,sha256}))
};
save();
// Scan reachable Git history, not just current names. Object IDs are evidence even if paths were removed.
const objects=git('rev-list','--objects','--all').split('\n').map(l=>{const i=l.indexOf(' ');return i<0?null:{oid:l.slice(0,i),path:l.slice(i+1)}}).filter(Boolean);
const historicalAssets=objects.filter(o=>/\.(webp|png|jpe?g|gif)$/i.test(o.path)&&nameRE.test(o.path));
const mediaObjects=objects.filter(o=>/\.(webp|png|jpe?g|gif)$/i.test(o.path));
const historicalManifests=objects.filter(o=>/\.json$/i.test(o.path)&&(/(?:image-library|image-pack|image-batches|image.*manifest|image.*audit|pack\d+.*(?:manifest|audit|map)|furniture.*manifest|optimized-image-report|library-image-exceptions)/i.test(o.path)));
const evidence=new Map(),seen=new Set();
function scanValue(v,origin,ancestry=[]){
 if(Array.isArray(v)){for(const x of v)scanValue(x,origin,ancestry);return}
 if(!v||typeof v!=='object')return;
 const label=[v.lemma,v.label,v.meaning,v.word,v.name].find(x=>typeof x==='string'&&targetSet.has(norm(x)));
 const target=label?norm(label):ancestry[0];
 const hasMedia=typeof v.src==='string'||typeof v.file==='string'||typeof v.filename==='string'||Array.isArray(v.variants)||typeof v.path==='string'&&/\.(webp|png|jpe?g)$/i.test(v.path);
 const named=[v.src,v.file,v.filename,v.path].some(x=>typeof x==='string'&&nameRE.test(x));
 if(hasMedia&&(target||named)){
  const key=canonical([target||null,v,origin.path]);
  if(!seen.has(key)){seen.add(key);add(evidence,target||'filename_only',{origin,record:v,ancestor:ancestry[1]||null})}
 }
 const ctx=label?[norm(label),{id:v.id||null,word_id:v.word_id||v.entry_id||null}]:ancestry;
 for(const x of Object.values(v))if(x&&typeof x==='object')scanValue(x,origin,ctx);
}
for(const o of historicalManifests){
 try{scanValue(JSON.parse(git('cat-file','-p',o.oid)),o)}catch(e){report.limitations.push({type:'historical_manifest_unreadable',path:o.path,oid:o.oid,error:String(e).slice(0,200)})}
}
// Current original archive and sense records are also evidence, not permission to reassign an image.
for(const word of targetWords){
 const key=norm(word),matches=byLemma.get(key)||[];
 for(const e of matches)scanValue(e,{path:'canonical_current_entry',oid:e.id});
 report.target_images[word]={entries:matches.map(brief),current_details:matches.map(e=>({id:e.id,illustrations:e.illustrations,archive_image_fields:e.legacy_source?.raw?Object.fromEntries(Object.entries(e.legacy_source.raw).filter(([k])=>/image|illustr|asset/i.test(k))):null})),manifest_evidence:evidence.get(key)||[]};
}
report.history={reachable_objects:objects.length,manifest_versions_scanned:historicalManifests.length,matching_named_assets:historicalAssets,filename_only_manifest_evidence:evidence.get('filename_only')||[]};
// Restore a historical complete sense only when the exact current entry ID, matching label,
// unique historically attested image content and SHA-256 all agree. Never guess based on filename.
for(const word of targetWords){
 const k=norm(word),rows=byLemma.get(k)||[];
 if(rows.length!==1){report.target_images[word].restoration='ambiguous_or_missing_entry';continue}
 const e=rows[0];if(e.illustrations.senses.some(s=>s.variants.length)){report.target_images[word].restoration='already_linked';continue}
 const verified=new Map();
 for(const ev of evidence.get(k)||[]){
  const s=ev.record;
  if(s.word_id!==e.id||typeof s.id!=='string'||!Array.isArray(s.variants)||!s.variants.length||norm(s.label)!==k)continue;
  for(const v of s.variants){
   if(typeof v.src!=='string'||!/^\/assets\/words\/[^/]+\.webp$/i.test(v.src)||v.src.includes('..')||!v.sha256||typeof v.id!=='string')continue;
   if(srcMap.has(v.src)&&srcMap.get(v.src).some(x=>x.entry!==e.id))continue;
   const f='public'+v.src;
   let bytes=null,oid=null;
   if(fs.existsSync(f)&&sha(fs.readFileSync(f))===v.sha256){bytes=fs.readFileSync(f);oid='current'}
   else if(!fs.existsSync(f)){for(const o of mediaObjects.filter(o=>o.path===f||o.path.endsWith('/'+path.basename(f)))){const b=gitBytes('cat-file','-p',o.oid);if(sha(b)===v.sha256){bytes=b;oid=o.oid;break}}}
   if(bytes&&bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP')verified.set(v.sha256,{s,v,bytes,oid,origin:ev.origin});
  }
 }
 if(verified.size!==1){report.target_images[word].restoration=verified.size?'multiple_verified_images_review':'no_unique_verified_historical_sense';continue}
 const {s,v,bytes,oid,origin}=verified.values().next().value;
 const f='public'+v.src;if(!fs.existsSync(f))fs.writeFileSync(f,bytes,{flag:'wx'});
 const copy={...structuredClone(s),variants:[structuredClone(v)]};
 if(e.illustrations.senses.some(x=>x.id===copy.id))e.illustrations.senses=e.illustrations.senses.map(x=>x.id===copy.id?copy:x);else e.illustrations.senses.push(copy);
 e.illustrations.art_status='assigned';
 report.restored_images.push({word,id:e.id,src:v.src,sha256:v.sha256,oid,origin});
 report.target_images[word].restoration='restored_verified_historical_sense';
}
report.limitations.push('Only reachable Git objects and tracked manifests are searchable; local PNG archives and ChatGPT image history are not mounted on Actions. No new images generated. Same spelling, null meaning, shared image and inflection matches are candidates, not proven duplicates. No entries removed without verified sense identity and reference migration.');
report.summary={...report.counts,category_changes:report.category_changes.length,categories_added:report.categories_added.length,bird_review:report.bird_review.length,family_changes:report.family_changes.length,family_review_issues:report.family_review.filter(x=>x.issues.length).length,restored_images:report.restored_images.length,duplicates:Object.fromEntries(Object.entries(report.duplicates).map(([k,v])=>[k,v.length])),historical_assets:historicalAssets.length,manifest_versions_scanned:historicalManifests.length};
save();
// Restrict modifications to category memberships, exact family links, and verified target images.
assert.deepEqual(db.entries.map(e=>e.id),original.entries.map(e=>e.id));
const strip=e=>{const x=structuredClone(e);delete x.categories;delete x.illustrations;return x};
assert.deepEqual(db.entries.map(strip),original.entries.map(strip));
const altered=new Set([...report.category_changes.map(r=>r.id),...report.restored_images.map(r=>r.id)]);
for(let i=0;i<entries.length;i++)if(!altered.has(entries[i].id))assert.deepEqual(entries[i],original.entries[i]);
const otherTop=o=>Object.fromEntries(Object.entries(o).filter(([k])=>!['entries','relations','categories'].includes(k)));
assert.deepEqual(otherTop(db),otherTop(original));
const changed=report.category_changes.length+report.categories_added.length+report.family_changes.length+report.restored_images.length;
report.stage=writer.stageVerified(cur,db,dest,{changed,category_changes:report.category_changes.length,restored_images:report.restored_images.length});
report.result_counts={entries:db.entries.length,relations:db.relations.length,categories:db.categories.length};save();
console.log(JSON.stringify(report.summary,null,2));
