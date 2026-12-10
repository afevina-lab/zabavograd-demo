'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const store=require('./library-store.cjs'),source=require('./library-source.cjs').readSource(),current=store.load(source.path);
const original=current.db,db=structuredClone(original);
const paths=new Set(db.categories.map(c=>c.path)),index=new Map(db.entries.map(e=>[e.id,e]));
const safe=e=>e.kind==='word'&&e.language==='ru'&&!e.same_lexical_meaning_as&&!e.editorial?.disputed&&!['disputed','rejected'].includes(e.editorial?.status);
const pos=e=>e.part_of_speech||e.legacy_source?.raw?.part_of_speech||e.morphology?.data?.lexical_consensus?.part_of_speech;
const byLemma=new Map();for(const e of db.entries.filter(safe)){const a=byLemma.get(e.lemma)||[];a.push(e);byLemma.set(e.lemma,a);}
const originalMissing=db.entries.filter(e=>safe(e)&&!e.categories.length),added=[],review=[];
const abstractPath='Расширенный словарь/Абстрактные понятия';
if(!paths.has(abstractPath)){db.categories.push({path:abstractPath,parent_paths:['Расширенный словарь']});paths.add(abstractPath);}
for(const path of ['Человек/Профессии/Спортсмены','Человек/Профессии/Музыканты'])if(!paths.has(path)){db.categories.push({path,parent_paths:['Человек','Человек/Профессии']});paths.add(path);}
const rules={
 'Человек/Люди/Семья':'отец мать дед бабушка дедушка сын дочь брат сестра внук внучка тётя дядя',
 'Человек/Люди/Дети и взрослые':'ребята дитя ребёнок девушка парень малыш подросток',
 'Человек/Части тела':'горло',
 'Человек/Здоровье':'рана болезнь кашель стрижка',
 'Человек/Эмоции и состояния':'боль настроение смех плач ужас радость грусть страх удивление злость',
 'Человек/Общение и отношения':'дружба разговор помощь приветствие знакомство встреча ссора спор прощение поцелуй',
 'Человек/Профессии':'писатель директор помощник защитник врач повар учитель воспитатель клоун',
 'Человек/Одежда, обувь и аксессуары/Одежда':'трусы костюм',
 'Человек/Одежда, обувь и аксессуары/Головные уборы':'шляпа',
 'Человек/Одежда, обувь и аксессуары/Аксессуары':'зонтик платок',
 'Дом и быт/Предметы домашнего обихода/Постельные принадлежности':'постель',
 'Дом и быт/Жилище/Части дома':'этаж вход',
 'Дом и быт/Предметы домашнего обихода/Прочие бытовые предметы':'вещь узел цепь',
 'Дом и быт/Уборка и стирка':'мусор пыль',
 'Еда и напитки/Приёмы пищи':'обед ужин завтрак полдник',
 'Растительный мир и грибы/Вспомогательные/Части растений':'шишка ветка',
 'Игры, творчество и увлечения/Игровые понятия':'игра прятки',
 'Игры, творчество и увлечения/Спортивные занятия':'футбол хоккей бег гонка катание спорт',
 'Игры, творчество и увлечения/Спортивный инвентарь':'медаль',
 'Игры, творчество и увлечения/Музыка и выступления':'песня музыка танец пение концерт выступление',
 'Игры, творчество и увлечения/Материалы для творчества':'лента',
 'Общество и окружающая среда/Город и село/Здания и учреждения':'гараж башня баня стадион',
 'Общество и окружающая среда/Город и село/Улицы и общественные пространства':'асфальт площадка',
 'Общество и окружающая среда/Город и село/Сельская местность':'село',
 'Общество и окружающая среда/Учёба и образование/Школьные принадлежности':'учебник',
 'Общество и окружающая среда/Учёба и образование/Занятия':'чтение обучение занятие',
 'Общество и окружающая среда/Учёба и образование/Школьная жизнь':'перерыв оценка',
 'Общество и окружающая среда/Торговля и покупки':'рубль стоимость',
 'Время и календарь/Временные представления':'год время возраст месяц час начало конец неделя сезон минута дата будущее настоящее сутки полчаса',
 'Природа и окружающий мир/Погодные явления':'погода',
 'Природа и окружающий мир/Природные объекты':'воздух берег',
 'Природа и окружающий мир/Явления':'тень луч закат',
 'Природа и окружающий мир/Звуки':'звук свист',
 'Животный мир/Вспомогательные/Покровы животных':'шерсть пух перо',
 'Животный мир/Вспомогательные/Части тела животных':'хвост крыло',
 'Математические представления/Числа и счёт/Понятия':'число количество половина плюс минус большинство целое среднее разница',
 'Математические представления/Величина':'длина высота вес скорость',
 'Математические представления/Геометрические фигуры':'угол точка линия',
 'Служебные слова/Частицы':'ли бы же',
 [abstractPath]:'жизнь правда ложь помощь внимание вред участие желание красота секрет причина попытка решение подготовка запрет наказание порядок выбор ошибка мысль смысл знание информация понимание значение отличие успех победа вина результат отсутствие ожидание доброта отказ чистота потеря безопасность забота волшебство чудо сила труд память ум душа беда идея продолжение поведение действие'
};
const more=require('../editorial/remaining-category-rules-20261210.json');
for(const [path,list] of Object.entries(more))rules[path]=[rules[path]||'',list].filter(Boolean).join(' ');
const generic=new Set('человек цветок дерево птица рыба одежда еда продукты игрушка зверь посуда растение мебель фрукт обувь гриб овощ пища животное транспорт насекомое инструмент ягода техника предмет вещь'.split(' '));
function add(e,path,method,hidden=false){
 assert(paths.has(path),'Unknown path '+path);
 if(e.categories.some(c=>c.path===path))return;
 e.categories.push({path,default_selection:!hidden&&e.lexical_eligible_by_default!==false,typicality:'typical',typicality_origin:{revision:'coverage-20261210',method}});
 added.push({id:e.id,lemma:e.lemma,path,hidden});
}
for(const [path,list] of Object.entries(rules))for(const lemma of list.split(' ')){
 const rows=byLemma.get(lemma)||[];if(rows.length!==1){if(rows.length)review.push({lemma,path,reason:'ambiguous'});continue;}
 const e=rows[0];if(e.categories.length||generic.has(lemma)||e.generalization?.is_generalizing_word)continue;
 if(path.startsWith('Служебные слова')?pos(e)!=='particle':pos(e)!=='noun')continue;
 add(e,path,'independent_exact_lexical_classification',path===abstractPath||path.startsWith('Служебные слова')||path.includes('/Вспомогательные')||path.includes('/Игровые понятия')||path.includes('/Спортивные занятия'));
}
// Generalizing words belong to their internal category, never to their own teaching theme.
for(const e of originalMissing)if(e.generalization?.is_generalizing_word===true)add(e,'Обобщающие понятия','verified_generalization',true);
// Recover missing categories only from a single verified, specific semantic parent.
// Never inherit the generic root or a group of abstract/function words.
const rels=require('./semantic-review.cjs').validateExport(db).relations;
const eligiblePath=p=>!['Обобщающие понятия','Расширенный словарь','Служебные слова','Местоимения','Наречия','Действия','Признаки','Математические представления'].includes(p.split('/')[0])&&!p.includes('/Вспомогательные')&&p.includes('/');
let progress=true;
while(progress){progress=false;
 for(const e of originalMissing){
  if(e.categories.length||generic.has(e.lemma)||pos(e)!=='noun'||e.generalization?.is_generalizing_word||e.lexical_eligible_by_default===false)continue;
  const parents=rels.filter(r=>r.type==='is_a'&&r.subject_id===e.id).map(r=>index.get(r.object_id)).filter(p=>p&&safe(p));
  const candidates=[...new Set(parents.flatMap(p=>p.categories.filter(c=>c.default_selection&&eligiblePath(c.path)).map(c=>c.path)))];
  if(candidates.length!==1)continue;
  add(e,candidates[0],'single_verified_genus_category');progress=true;
 }
}
// Fill only structural roots for unclassified non-nouns, without making them ordinary lexical topics.
const roots={verb:'Действия',adjective:'Признаки',adverb:'Наречия',pronoun:'Местоимения',preposition:'Служебные слова/Предлоги',conjunction:'Служебные слова/Союзы',particle:'Служебные слова/Частицы'};
for(const e of originalMissing)if(!e.categories.length&&roots[pos(e)])add(e,roots[pos(e)],'part_of_speech_structural_root',true);
const before=new Map(original.entries.map(e=>[e.id,e]));
for(const e of db.entries){const old=before.get(e.id);const a=structuredClone(e);a.categories=old.categories;assert.deepEqual(a,old,'Unexpected non-category edit');if(old.categories.length)assert.deepEqual(e.categories,old.categories);}
assert.deepEqual(db.relations,original.relations);
const report={canonicalMissingBefore:originalMissing.length,canonicalMissingAfter:originalMissing.filter(e=>!e.categories.length).length,added,review,remaining:originalMissing.filter(e=>!e.categories.length).map(e=>({id:e.id,lemma:e.lemma,meaning:e.meaning,partOfSpeech:pos(e),weight:e.selection?.base_weight})).sort((a,b)=>(b.weight||0)-(a.weight||0))};
const changed=added.length+db.categories.length-original.categories.length;
const staged=require('./library-analysis-writer.cjs').stageVerified(current,db,process.argv[2],{changed});
fs.writeFileSync(process.argv[3],JSON.stringify({...report,stage:staged},null,2)+'\n');
console.log('CATEGORY '+JSON.stringify({before:report.canonicalMissingBefore,after:report.canonicalMissingAfter,added:added.length,hidden:added.filter(x=>x.hidden).length,review:review.length}));
