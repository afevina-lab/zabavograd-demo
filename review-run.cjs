'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),store=require('./scripts/library-store.cjs'),writer=require('./scripts/library-analysis-writer.cjs'),{tasks}=require('./scripts/workshop-proposals.cjs'),{translations,screen,extra}=require('./review-input.json');
const current=store.load('outputs/library-modules'),db=structuredClone(current.db),idx=new Map(db.entries.map(e=>[e.id,e])),counts={},owner='2026-12-20T21-44-57-251Z-4f607eef',count=k=>counts[k]=(counts[k]||0)+1;
const reasons={literal:'Прямая связь в указанном значении',same:'Совпадает написание, нельзя считать самостоятельной парой',ambiguous:'Не использовать без уточнения значения или типа связи',complex:'Сложная или неполная схема для простого предложения',context:'Нужен контекст или ограничения на участников',duplicate:'Для этого глагола уже выбрана такая форма',motion:'Движение и направление',simple:'Простое действие или состояние',direct:'Действие с прямым дополнением',instrument:'Действие с инструментом',destination:'Перемещение предмета к цели'};
const all=new Map();
for(const e of db.entries){
 for(const t of tasks(e,idx)) all.set(t.key,[e,t]);
 for(const [key,d] of Object.entries(e.workshop_decisions||{}))if(d.request_id===owner){assert(!all.has(key));all.set(key,[e,d]);count('owner_'+d.type)}
}
assert.equal(all.size,7076);
function replace(e,l,text,review){
 const old=e.translations?.[l];
 if(old?.text===text){count('unchanged');return}
 if(old){assert(!['verified','accepted','approved'].includes(old.status),e.lemma+' '+l);review.previous=old}
 (e.translations??={})[l]={text,part_of_speech:e.part_of_speech,status:review.by==='owner'?'accepted':'suggested',method:'workshop_sense_review',source:review.by==='owner'?'library_workshop':'assistant_review'};
 count('replaced_or_added')
}
for(const [key,[e,t]] of all){
 const human=t.request_id===owner;
 if(t.type==='translation'){
  const [id,l,val,byOwner]=translations[key];assert.equal(id,e.id);assert.equal(human,byOwner);
  if(human)assert.equal(t.decision==='reject'?'-':t.text,val);
  const p=e.translation_candidates[l];assert.equal(p.status,'needs_review');
  p.status=val==='-'?'rejected':'reviewed';
  const review=p.workshop_review={key,by:human?'owner':'assistant',decision:val==='-'?'reject':p.candidates.some(x=>x.text===val)?'select':'edit',text:val==='-'?null:val};
  if(val!=='-')replace(e,l,val,review);
  count(l);continue
 }
 if(human)continue;
 const reason=screen[key];assert(reasons[reason]);
 const reserve=!['same','ambiguous','complex','context','duplicate'].includes(reason);
 const decision=reserve?'reserve':'exclude';
 (e.workshop_decisions??={})[key]={type:t.type,proposal:t.proposal,decision,reason,by:'assistant',usable_for_generation:false};
 count(t.type+'_'+decision);count(reason)
}
for(const [id,l,old,val] of extra){
 const e=idx.get(id);assert.equal(e.translations[l].text,old);
 const review=(e.translation_repairs??={})[l]={by:'assistant',reason:old.startsWith('-')?'inflection_fragment':/ +[-+]/.test(old)?'inflection_annotation':'sense',text:val};
 replace(e,l,val,review);count(review.reason)
}
for(const e of db.entries)assert.equal(tasks(e,idx).length,0,e.lemma);
console.log(JSON.stringify(counts));
const changed=writer.verifyUpdate(current.db,db,{fields:['workshop_decisions','translation_candidates','translations','translation_repairs']});
const result=writer.stageVerified(current,db,'/tmp/modules',{changed});
console.log({changed,sha:result.source_sha256});
fs.writeFileSync('editorial/reviews/workshop-20261221.json',JSON.stringify({source:current.source_sha256,result:result.source_sha256,owner_request:owner,counts,reasons,reserve:'Предварительный отбор без включения в генератор',exclude:'Не использовать в простых детских заданиях. Исходные варианты сохранены.'},null,2)+'\n');