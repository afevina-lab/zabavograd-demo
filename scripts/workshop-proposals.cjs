'use strict';
const {createHash}=require('node:crypto');
const language={en:'английский',fr:'французский',es:'испанский',de:'немецкий'};
const relation={is_a:'относится к группе',part_of:'является частью',instance_of:'является примером',synonym:'близко по значению',antonym:'противоположно по значению'};
function question(form){
 return String(form||'').replace(/[{}]/g,'').replace(/ADV \/ PR(куда|где|откуда) \+ Sx/g,'$1?')
 .replace(/PR(куда|где|откуда) \+ Sx/g,'$1?').replace(/PRтраект \+ Sx/g,'каким путём?')
 .replace(/\b(?:APRO|SPRO|ANUM|NUM|A)(nom|gen|dat|acc|ins|loc)\b/g,(word,ending)=>{
  const part=word.startsWith('NUM')||word.startsWith('ANUM')?'числительное':word.includes('PRO')?'местоимение':'прилагательное';
  return part+' ('+({nom:'И.',gen:'Р.',dat:'Д.',acc:'В.',ins:'Т.',loc:'П.'})[ending]+')';
 })
 .replace(/\b(Sy|CLi|PR|Vger|V|CONJ|ADVPRO|PRAEDIC|S|Acomp|Abrev|Vindic)\b/g,x=>({Sy:'существительное',CLi:'часть предложения',PR:'предлог',Vger:'деепричастие',V:'глагол',CONJ:'союз',ADVPRO:'местоименное наречие',PRAEDIC:'слово состояния',S:'существительное',Acomp:'сравнительная степень',Abrev:'краткое прилагательное',Vindic:'глагол в изъявительном наклонении'})[x])
 .replace(/\b(Snom|Sacc|Sins|Sdat|Sgen|Sloc|Spart|ADV|Vinf|CL|Conj|Rel|Sx|Adj)\b/g,x=>({
 Snom:'кто или что?',Sacc:'кого или что?',Sins:'кем или чем?',Sdat:'кому или чему?',Sgen:'кого или чего?',Sloc:'ком или чём?',Spart:'чего? (часть)',ADV:'как?',Vinf:'что делать?',CL:'часть предложения',Conj:'союз',Rel:'союзное слово',Sx:'существительное',Adj:'какой?'
 })[x]).replace(/ \+ /g,' ');
}
function tasks(e,index){
 const result=[],seen=new Set();
 const add=(type,title,proposal,why,source,identity,choices)=>{
  if(!proposal)return;
  const key=createHash('sha256').update(JSON.stringify([e.id,e.lemma,e.meaning,type,title,proposal,identity])).digest('hex').slice(0,32);
  if(seen.has(key)||e.workshop_decisions?.[key])return;
  seen.add(key);result.push({key,type,title,proposal,why,source,...(choices?.length>1?{choices}:{})});
 };
 for(const [lang,p] of Object.entries(e.translation_candidates||{})){
  if(p.status!=='needs_review')continue;
  const choices=[...new Set((p.candidates||[]).map(x=>x.text).filter(Boolean))];
  const current=e.translations?.[lang]?.text;
  add('translation','Перевод на '+(language[lang]||lang),choices.join(' / '),
   (choices.length===1&&current===choices[0]?'Этот перевод уже указан. Подтвердите, что он подходит к значению слова, или предложите исправление.':(current?'Сейчас в библиотеке «'+current+'». ':'')+(choices.length>1?'Выберите перевод, который соответствует этому значению слова.':'Подходит ли перевод к этому значению слова?')),p.source,[lang,current,p.candidates],choices);
 }
 for(const p of [...(e.semantic_review_proposals||[]),...(e.external_linguistic_proposals||[])]){
  if(['accepted','verified','rejected'].includes(p.status))continue;
  if(p.slots?.length){
   const parts=p.slots.map(s=>question(s.form));
   const roles=p.slots.map(s=>s.role);
   const phrase=[...(p.slots[0].form==='Snom'?[parts.shift()]:[]),e.lemma,...parts].join(' · ');
   const readable=roles.map(x=>String(x||'').replace(/агенс/g,'исполнитель').replace(/пациенс/g,'объект действия').replace(/бенефициант/g,'получатель').replace(/посессор/g,'владелец')).join(' → ');
   add('frame','Схема фразы',phrase,'Можно ли построить понятную ребёнку фразу по этой схеме? Роли участников — '+readable+'.','FrameBank',p.slots);
  }else{
   const target=index.get(p.object_id||p.object?.id);
   const label=target?.lemma||p.object?.lemma||p.object_label;
   const kind=p.relation_type||p.type;
   const text=label?'«'+e.lemma+'» — '+(relation[kind]||'связано со словом')+' «'+label+'»'+(target?.meaning?' ('+target.meaning+')':''):p.text;
   add('relation','Смысловая связь',text,'Верна ли связь именно для этих значений слов? При совпадении написания проверьте, о каком предмете идёт речь.',p.source==='ruwordnet'?'RuWordNet':p.source,[kind,p.object_id,label]);
  }
 }
 const p=e.phonetic_tags?.review_proposal;
 if(p)add('speech','Звуковой разбор',(p.sound_tokens||[]).join(' ')+' · ударный слог '+p.stress_syllable,
  'Проверьте звуки и ударение. '+(p.reason||''),p.source,p);
 return result;
}
module.exports={tasks};
