'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),cp=require('node:child_process');
const store=require('../../scripts/library-store.cjs'),writer=require('../../scripts/library-analysis-writer.cjs');
const cur=store.load(require('../../scripts/library-source.cjs').resolveSource().path),db=structuredClone(cur.db);
const previous=JSON.parse(fs.readFileSync('editorial/reports/category-fill-20261209.json','utf8'));
const allowed=new Map(previous.unresolved.map(x=>[x.id,x.lemma]));
const groups=String.raw`!Природа и окружающий мир/Явления|свет волна луч течение
!Природа и окружающий мир/Звуки|голос бум звучание
!Природа и окружающий мир/Природные объекты|природа пляж почва
!Природа и окружающий мир/Материалы и вещества|уголь смесь
!Природа и окружающий мир/География/Понятия и символика|восток мир
!Время и календарь/Временные представления|настоящее будущее перерыв пауза
!Математические представления/Числа и счёт/Понятия|номер пара счёт
!Математические представления/Геометрические фигуры|форма полоса
!Человек/Части тела/Тело и конечности|бок брюхо
!Человек/Части тела|орган башка
!Человек/Общение и отношения|враг скандал ругань напоминание тайна команда
!Человек/Эмоции и состояния|вина слабость душа взгляд
!Человек/Люди/Общение и социальные роли|автор трус спаситель бродяга шутник толпа банда
!Человек/Люди/Семья|семейство
Человек/Профессии|шут
!Обобщающие понятия|вещь предмет штука техника
!Животный мир/Домашние животные/Сельскохозяйственные животные|конь
!Животный мир/Птицы/Домашние|петушок
!Животный мир/Вспомогательные/Классы животных|порода вид
!Растительный мир и грибы/Вспомогательные/Части растений|сук верхушка
!Природа и окружающий мир/Материалы и вещества|бревно лак
!Дом и быт/Жилище/Части дома|порог вход выход проход ступень люк
!Дом и быт/Части предметов/Части дверей и окон|глазок
!Дом и быт/Предметы домашнего обихода/Прочие бытовые предметы|палка крюк пробка трубка пачка плитка кнопка узел
!Дом и быт/Предметы домашнего обихода/Хранение вещей|тайник
!Дом и быт/Мебель|лавка
!Дом и быт/Уборка и стирка|бардак
!Дом и быт/Бытовая техника и электроника/Электроника|камера батарея
!Дом и быт/Ванная комната и гигиена/Предметы личной гигиены|паста
!Дом и быт/Инструменты/Ручные инструменты|орудие
!Еда и напитки/Ингредиенты|добавка
!Еда и напитки/Готовые блюда|блюдо
!Еда и напитки/Напитки|кипяток
!Еда и напитки/Прочие продукты|крошка
!Игры, творчество и увлечения/Игровые понятия|ход карточка фокус
!Игры, творчество и увлечения/Игрушки|шарик
Игры, творчество и увлечения/Шитьё и рукоделие|клубок
!Игры, творчество и увлечения/Шитьё и рукоделие|лента
!Игры, творчество и увлечения/Спортивный инвентарь|свисток
!Игры, творчество и увлечения/Спортивные занятия|зарядка
!Игры, творчество и увлечения/Музыка и выступления|бал сцена представление
!Игры, творчество и увлечения/Литература и кино|история глава обложка
Игры, творчество и увлечения/Сказочные персонажи и предметы|царица джин гигант инопланетянин
!Игры, творчество и увлечения/Сказочные персонажи и предметы|царство королевство клад
!Общество и окружающая среда/Город и село/Улицы и общественные пространства|качели площадка аттракцион столб
!Общество и окружающая среда/Город и село/Здания и учреждения|лагерь
!Общество и окружающая среда/Транспорт и специальная техника/Дорожные понятия|путь
!Общество и окружающая среда/Транспорт и специальная техника/Части транспорта|шина
!Общество и окружающая среда/Транспорт и специальная техника/Личный транспорт|коляска
!Общество и окружающая среда/Учёба и образование/Язык и речь|предложение знак
!Общество и окружающая среда/Учёба и образование/Школьная жизнь|звонок кружок учение экскурсия ошибка
!Общество и окружающая среда/Информация и связь|запись канал список
!Общество и окружающая среда/Торговля и покупки|очередь сдача мелочь
!Общество и окружающая среда/Безопасность|стража ловушка
!Расширенный словарь/Специальные предметы и занятия|добыча чучело
!Расширенный словарь/Культура и религия|крест гроб могила
!Расширенный словарь/Камни и украшения|цепочка
!Расширенный словарь/Абстрактные понятия/Пространство и положение|участок стрелка спуск подъём
!Расширенный словарь/Абстрактные понятия/Состояния и свойства|пятно норма
!Расширенный словарь/Абстрактные понятия/Изменения и процессы|пуск разлив посещение
!Расширенный словарь/Абстрактные понятия/Движения тела и действия|удар сидение поход
!Расширенный словарь/Абстрактные понятия/Количество и состав|кусок куча ком комок пучок набор
`;
const cats=new Set(db.categories.map(c=>c.path)),proposals=new Map(),added=[];
const newPath='Расширенный словарь/Абстрактные понятия/Количество и состав';
function ensure(p){if(cats.has(p))return;assert.equal(p,newPath);const parts=p.split('/'),parents=parts.slice(0,-1).map((_,i)=>parts.slice(0,i+1).join('/'));assert(parents.every(x=>cats.has(x)));db.categories.push({path:p,parent_paths:parents});cats.add(p);added.push(p)}
for(const l of groups.trim().split('\n')){const [raw,words]=l.split('|'),context=raw.startsWith('!'),path=context?raw.slice(1):raw;assert(cats.has(path)||path===newPath,path);for(const lemma of words.split(' ')){assert(!proposals.has(lemma),'duplicate '+lemma);proposals.set(lemma,{path,default_selection:!context,typicality:context?'conditional':'typical',typicality_origin:{revision:'category-remainder-20261209',method:'editorial_lexical_group',review_required:context}})}}
const changes=[],unresolved=[],corrections=[],eligibilityChanges=[];
const ghostId='candidate-lex-f2847b7dd3d9342e53b9212a';
for(const e of db.entries){
 if(e.categories.length||!allowed.has(e.id))continue;
 assert.equal(e.lemma,allowed.get(e.id));
 if(e.id===ghostId){
  // Existing spelling is a valid separate action noun, but user explicitly meant ghost.
  // Keep old source provenance and do not reuse the old lemma's machine/age values.
  const ghost=db.entries.find(x=>x.id!==e.id&&x.language==='ru'&&x.lemma==='привидение');
  if(ghost){
   // The requested ghost already exists. Do not turn a distinct, correctly spelled
   // Russian action noun into a duplicate ghost, and do not expose it in topic games.
   const path='Расширенный словарь/Абстрактные понятия/Изменения и процессы';
   assert(cats.has(path));
   e.categories=[{path,default_selection:false,typicality:'conditional',typicality_origin:{revision:'category-remainder-20261209',method:'editorial_lexical_group',review_required:false}}];
   changes.push({id:e.id,lemma:e.lemma,categories:e.categories,excluded_from_topic_selection:true,requested_ghost_id:ghost.id,requested_ghost_categories:ghost.categories});
   continue;
  }
  const old=structuredClone(e);
  // Reject a rename if a relation still points at the old semantic identity.
  if(db.relations.some(r=>JSON.stringify(r).includes(e.id))){unresolved.push({id:e.id,lemma:e.lemma,reason:'old_label_has_semantic_relations'});continue;}
  const category={path:'Игры, творчество и увлечения/Сказочные персонажи и предметы',default_selection:true,typicality:'typical',typicality_origin:{revision:'category-remainder-20261209',method:'owner_confirmed_meaning',review_required:false}};
  e.lemma='привидение';e.meaning='призрак';
  e.categories=[category];e.lexical_eligible_by_default=true;
  e.selection={base_weight:50,scope:old.selection.scope||'general',weight_source:'provisional_editorial_pending_norms'};
  e.morphology={status:'pending_automatic_analysis',data:{}};
  e.phonetic_tags={status:'pending_automatic_analysis',data:{}};
  for(const k of ['machine_analysis','translations','translation_candidates','syllables','syllable_analysis','consolidated_form'])delete e[k];
  e.editorial={...old.editorial,status:'owner_confirmed_meaning',note:'Owner correction 2026-12-09: привидение (призрак). Lemma-specific norms, translations, morphology and phonetics require refresh; provisional weight 50.'};
  corrections.push({id:e.id,before:old,after:structuredClone(e)});
  changes.push({id:e.id,lemma:e.lemma,categories:e.categories});continue;
 }
 const category=proposals.get(e.lemma);
 if(!category){unresolved.push({id:e.id,lemma:e.lemma,reason:'no_mapping'});continue}
 ensure(category.path);
 e.categories=[structuredClone(category)];
 if(category.default_selection&&e.lexical_eligible_by_default===false&&!e.same_lexical_meaning_as){e.lexical_eligible_by_default=true;eligibilityChanges.push(e.id);}
 changes.push({id:e.id,lemma:e.lemma,categories:e.categories});
}
// Imported candidates were blocked only because they had no taxonomy. Enable clear
// default memberships assigned by this and the preceding reviewed pass.
for(const e of db.entries){
 if(!e.id.startsWith('candidate-lex-')||e.lexical_eligible_by_default!==false||e.same_lexical_meaning_as)continue;
 if(!e.categories.some(c=>c.default_selection&&c.typicality_origin?.revision==='category-fill-20261209'))continue;
 e.lexical_eligible_by_default=true;eligibilityChanges.push(e.id);
}
const report={corrections,eligibilityChanges,source_commit:cp.execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),source_sha256:cur.source_sha256,before:cur.db.entries.filter(e=>!e.categories.length).length,after:db.entries.filter(e=>!e.categories.length).length,changes,added,unresolved,notes:['Contextual memberships do not become default subject exercises; lexical sense confirmation can promote them.','Ghost spelling corrected if no existing ghost or stale relation; derived data reset and provisional weight marked.']};
const check=structuredClone(db);
for(const c of corrections)check.entries[check.entries.findIndex(e=>e.id===c.id)]=c.before;
const ids=[...new Set([...changes.map(x=>x.id),...eligibilityChanges])].filter(id=>!corrections.some(c=>c.id===id));
writer.verifyUpdate(cur.db,{...check,categories:cur.db.categories},{fields:['categories','lexical_eligible_by_default'],ids});
assert.deepEqual(db.entries.map(e=>e.id),cur.db.entries.map(e=>e.id));
assert.equal(report.before-report.after,changes.length);
fs.writeFileSync(process.argv[3],JSON.stringify(report,null,2)+'\n');
report.stage=writer.stageVerified(cur,db,process.argv[2],{changed:changes.length+added.length+eligibilityChanges.length,category_changes:changes.length});
fs.writeFileSync(process.argv[3],JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({before:report.before,after:report.after,changes:changes.length,unresolved},null,2));
