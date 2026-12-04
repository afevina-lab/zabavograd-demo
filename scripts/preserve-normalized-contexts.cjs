'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const store=require('./library-store.cjs'),source=require('./library-source.cjs').readSource(),db=structuredClone(source.db);
const report=JSON.parse(fs.readFileSync('editorial/reports/library-normalization-20261204.json','utf8')),by=new Map(db.entries.map(e=>[e.id,e]));
const merged=new Map(report.merged.map(r=>[r.id,r.target_id])),renamed=new Map(report.renamed.map(r=>[r.id,r.from]));
const targetId=id=>merged.get(id)||id;
const roles={
 'ручка чашки':{role:'part_of',target:'чашка',category_path:'Дом и быт/Части предметов/Части посуды'},
 'дверная ручка':{role:'part_of',target:'дверь',category_path:'Дом и быт/Части предметов/Части дверей и окон'},
 'носик чайника':{role:'part_of',target:'чайник',target_id:'ru-home-20261105-444ca938'},
 'гаечный ключ':{role:'subtype'},
 'воздушный шар':{role:'subtype'},
 'северный олень':{role:'subtype',category_path:'Животный мир/Дикие животные/Севера'},
 'чайная ложка':{role:'subtype',category_path:'Дом и быт/Посуда и кухонные принадлежности/Столовые приборы'},
 'кухонные весы':{role:'subtype',category_path:'Дом и быт/Бытовая техника и электроника/Кухонная техника'}
};
const templates=new Map();
for(const row of [...report.merged,...report.renamed]){
 const spec=roles[row.from];if(!spec)continue;
 const entry=by.get(row.target_id||row.id);assert(entry);
 const target=spec.target_id?by.get(spec.target_id):spec.target?db.entries.find(e=>e.language==='ru'&&e.kind==='word'&&e.lemma===spec.target):null;
 if(spec.target)assert(target,'Missing context target '+row.from);
 const template={label:row.from,role:spec.role,...(target?{target_id:target.id,target_label:target.lemma}:{}),...(spec.category_path?{category_path:spec.category_path}:{}),status:'awaiting_image',scoped_relations:[]};
 (entry.variant_context_templates??=[]).push(template);templates.set(row.id,template);
}
const retained=[],archived=[];
for(const r of report.removed_relations){
 const keys=['subject','object','child','parent','male','female','offspring'].filter(k=>r[k]?.id);
 const changed=keys.find(k=>templates.has(r[k].id));
 if(!changed)continue;
 const other=keys.find(k=>k!==changed),dest=other&&targetId(r[other].id),owner=targetId(r[changed].id);
 if(!dest||!by.has(dest)||dest===owner){archived.push(r.id);continue;}
 const t=templates.get(r[changed].id);
 t.scoped_relations.push({source_relation_id:r.id,type:r.type,direction:changed==='subject'||changed==='child'?'forward':'inverse',target_id:dest,target_label:by.get(dest).lemma,characteristicness:r.characteristicness??'contextual'});
 retained.push(r.id);
}
// The measuring function applies to ordinary scales as well; retain it as a valid global edge.
for(const r of report.removed_relations){
 if(r.type!=='used_for'||r.subject?.lemma!=='кухонные весы')continue;
 const id=targetId(r.subject.id),e=by.get(id),o=by.get(r.object.id);
 if(!e||!o)continue;
 if(!db.relations.some(x=>x.type==='used_for'&&x.subject?.id===id&&x.object?.id===o.id))db.relations.push({...r,subject:{...r.subject,id:e.id,lemma:e.lemma,meaning:e.meaning??null}});
}
// Ensure a scope never becomes an asserted visible fact without an actual image.
for(const [id,t] of templates){const e=by.get(targetId(id));assert(e.variant_context_templates.includes(t));}
require('./check-library-v2.cjs').checkLibrary(db);
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});const m=store.create(path.join(out,'candidate-source'),db);
report.pending_image_contexts=[...templates].map(([id,t])=>({source_id:id,entry_id:targetId(id),...t}));
report.template_relation_ids=retained;report.self_or_removed_target_relation_ids=archived;
report.result_source_sha256=m.source_sha256;report.relations_after=db.relations.length;
fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({templates:templates.size,scoped_template_relations:retained.length,relations:db.relations.length,sha:m.source_sha256}));
