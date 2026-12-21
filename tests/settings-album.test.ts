import {defaultPresentation} from '../src/task-material-policy.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildTaskPresets} from '../src/task-presets.ts';
import {buildTaskCatalog,combineTaskPresets,sharedTaskTitle,additionalPresetPaths} from '../src/settings/task-catalog.ts';
import {gameRecommendations,materialPreference,recommendedSeconds,resolveGameDifficulty,DIFFICULTY_LABELS} from '../src/settings/difficulty.ts';
import {learningPool,initialLearning} from '../src/learning.ts';
import {defaultFilters} from '../src/model.ts';
import type {Word} from '../src/material-types.ts';
const words:Word[]=Array.from({length:12},(_,i)=>({id:String(i),label:i<6?'кот':'корова',categories:[i<6?'Животные/Домашние/Кошки':'Животные/Домашние/Коровы'],variants:[{id:'v'+i,src:'test.webp'}],topic:null,subcategory:null,position:'',type:1,opposition:[],weight:50,images:1,syllableCount:i<6?1:3}));
test('Catalog exposes task gateways and topics without a second pictured sound or letter chooser',()=>{
 const presets=buildTaskPresets(words),tree=buildTaskCatalog(presets,words),ids:string[]=[];
 const visit=(n:ReturnType<typeof buildTaskCatalog>)=>{if(n.id)assert(n.picture?.image.src);if(n.preset)ids.push(n.preset.id);n.children.forEach(visit)};visit(tree);assert.deepEqual([...new Set(ids)].sort(),presets.filter(p=>!/^setup:(automation|differentiation|reading|arithmetic):/.test(p.id)&&!['phonetic','structure','math'].includes(p.kind||'')).map(p=>p.id).sort());
});
test('Material age filters automatic topics while manual selection retains approved words',()=>{
 const l={...initialLearning,mode:'lexical' as const,categoryPaths:['Животные/Домашние/Коровы']};
 const easy=learningPool(words,defaultFilters,{...l,materialDifficulty:1}),hard=learningPool(words,defaultFilters,{...l,materialDifficulty:5});
 assert.equal(easy.length,0);assert.equal(hard.length,6);
 const manual=learningPool(words,defaultFilters,{...l,materialDifficulty:1,selectionMode:'approved',approvedWordIds:['6']});
 assert.deepEqual(manual.map(w=>w.id),['6']);assert.equal(materialPreference(words[0],{...l,materialDifficulty:1,selectionMode:'approved'}),1);
});
test('Reading by topic keeps reading mode and restricts the actual pool to that topic',()=>{
 const p=buildTaskPresets(words).find(p=>p.id==='reading:Животные/Домашние/Кошки')!;assert.equal(p.learning.mode,'reading');const pool=learningPool(words,defaultFilters,p.learning);assert.equal(pool.length,6);assert(pool.every(w=>w.label==='кот'));
});
test('Memory time accounts for nonlinear pair search; profiles distinguish mechanics',()=>{
 const six=recommendedSeconds('memory',6,3,3),twelve=recommendedSeconds('memory',12,3,3);assert(twelve>six*2);assert(recommendedSeconds('memory',6,3,3,true)<six);assert(recommendedSeconds('sorting',6,3,3)!==six);assert(gameRecommendations('memory',1).quantity<gameRecommendations('memory',5).quantity);
});

test('Several topics merge into ordinary criteria and use the shared parent title',()=>{const presets=buildTaskPresets(words),p=presets.filter(p=>p.id==='category:Животные/Домашние/Кошки'||p.id==='category:Животные/Домашние/Коровы');const nodes=p.map(p=>({id:'Окружающий мир/'+p.id.slice(9),title:p.title,children:[]}));const title=sharedTaskTitle(nodes);assert.equal(title,'Домашние');const combined=combineTaskPresets(p,title)!;assert.equal(combined.title,title);assert.equal(learningPool(words,defaultFilters,combined.learning).length,12);assert.equal(combineTaskPresets([p[0],presets.find(p=>p.learning.mode==='math')!],title),null)});

test('Multiple sorting topics never introduce an unselected peer category',()=>{const more=[...words,...words.slice(0,3).map((w,i)=>({...w,id:'dog'+i,categories:['Животные/Домашние/Собаки']}))];const p=buildTaskPresets(more,'sorting').filter(p=>['category:Животные/Домашние/Коровы','category:Животные/Домашние/Собаки'].includes(p.id));const merged=combineTaskPresets(p,'Домашние')!;assert.deepEqual(merged.sorting!.map(g=>g.name),['Коровы','Собаки']);assert.equal(sharedTaskTitle([{id:'Окружающий мир/Животный мир/Дикие животные',title:'Дикие животные',children:[]},{id:'Окружающий мир/Животный мир/Животные севера',title:'Животные севера',children:[]}]),'Животные')});

test('Speech subskills are pedagogical goals, not content topics, and standard gateways retain their editors',()=>{const presets=buildTaskPresets(words),t=buildTaskCatalog(presets,words),speech=t.children.find(n=>n.title==='Развитие речи')!;assert(!speech.children.some(n=>['Животные','Признаки','Предметный мир'].includes(n.title)));assert.equal(presets.find(p=>p.id==='setup:automation')?.editor,'sounds');assert.equal(presets.find(p=>p.id==='setup:reading')?.editor,'letters');const arithmetic=t.children.find(n=>n.title==='Математика')!.children.find(n=>n.title==='Арифметические действия')!;assert.equal(arithmetic.children.length,0);const mixed=arithmetic.preset;assert.equal(mixed?.id,'setup:arithmetic');assert(mixed?.learning.math?.add&&mixed.learning.math.subtract);assert.equal(mixed.editor,'standard')});

 test('Revised directions and shared topic entrances retain canonical presets',()=>{const presets=buildTaskPresets(words),tree=buildTaskCatalog(presets,words);assert.deepEqual(tree.children.map(n=>n.title),['Раннее развитие','Окружающий мир','Развитие речи','Грамота и чтение','Математика','Познавательное развитие','Русский язык','Иностранные языки']);const find=(path:string[])=>path.reduce<ReturnType<typeof buildTaskCatalog>|undefined>((node,title)=>node?.children.find(n=>n.title===title),tree);const world=find(['Окружающий мир','Животные','Домашние','Кошки']);const speech=find(['Развитие речи','Лексический строй речи','Расширение словаря','Предметный словарь','Животные','Домашние','Кошки']);assert.equal(world?.preset?.id,'category:Животные/Домашние/Кошки');assert.equal(world?.preset?.id,speech?.preset?.id);assert.equal(find(['Развитие речи','Лексический строй речи','Расширение словаря','Без темы'])?.preset?.learning.mode,'any');assert.equal(find(['Раннее развитие','Первые слова'])?.preset?.learning.materialDifficulty,6);});

test('Catalog does not expose superseded direction names and preserves a single sorting preset',()=>{const presets=buildTaskPresets(words,'sorting'),tree=buildTaskCatalog(presets,words);const titles:string[]=[];const visit=(n:ReturnType<typeof buildTaskCatalog>)=>{titles.push(n.title);n.children.forEach(visit)};visit(tree);for(const old of ['Работа со звуками','Обобщение и классификация','Развитие мышления','Логика и познание','Сенсорное и пространственное развитие'])assert(!titles.includes(old));const p=presets.find(p=>p.kind==='topic'&&p.sorting?.length);if(p)assert.deepEqual(combineTaskPresets([p],p.title)?.sorting,p.sorting);});

 test('One-many is shared by speech, early development and mathematics',()=>{const p={id:'exercise:one-many',title:'Один — много',description:'',learning:{...initialLearning,mode:'exercise' as const,exercise:{task:'one-many',game:'memory' as const}},presentation:'pictures' as const,count:3};const aliases=additionalPresetPaths(p);assert(aliases.some(path=>path.join('/')==='Математика/Количество и счёт/Один — много'));assert(aliases.some(path=>path.join('/')==='Раннее развитие/Количество/Один — много'));const tree=buildTaskCatalog([p],words);const ids:string[]=[];const visit=(n:ReturnType<typeof buildTaskCatalog>)=>{if(n.preset?.id===p.id)ids.push(n.id);n.children.forEach(visit)};visit(tree);assert(ids.includes('Развитие речи/Грамматический строй речи/Словоизменение/Единственное и множественное число'));assert(ids.includes('Математика/Количество и счёт/Один — много'));assert(ids.includes('Раннее развитие/Количество/Один — много'));});

 test('Public topics keep both food and plant memberships, hide internal branches and route actions to speech',()=>{const more=[...words,...['Еда и напитки/Фрукты','Растительный мир и грибы/Фрукты','Животный мир/Домашние животные/Детёныши','Дом и быт/Части предметов/Части посуды','Расширенный словарь/Редкие','Действия/Повседневные действия','Признаки/Цвета'].flatMap((category,i)=>words.slice(0,3).map((w,j)=>({...w,id:'extra'+i+'-'+j,categories:[category]})))];const presets=buildTaskPresets(more),tree=buildTaskCatalog(presets,more),world=tree.children.find(n=>n.title==='Окружающий мир')!,ids:string[]=[];const visit=(n:ReturnType<typeof buildTaskCatalog>)=>{ids.push(n.id);n.children.forEach(visit)};visit(world);assert(!ids.some(id=>/Детёныши|Части предметов|Расширенный словарь|Действия|Признаки/.test(id)));assert(ids.some(id=>id.endsWith('Растительный мир и грибы/Фрукты')));assert(ids.some(id=>id.endsWith('Еда и напитки/Фрукты')));assert.deepEqual(presets.find(p=>p.id==='category:Еда и напитки/Фрукты')?.learning.categoryPaths,['Еда и напитки/Фрукты']);assert(presets.some(p=>p.id==='category:Действия/Повседневные действия'));});

 test('Reading, Russian and mathematics default to text unless the task needs a visual object',()=>{assert.equal(defaultPresentation({...initialLearning,mode:'reading'}),'words');assert.equal(defaultPresentation({...initialLearning,mode:'math'}),'words');assert.equal(defaultPresentation({...initialLearning,mode:'exercise',exercise:{task:'gender',game:'sorting'}},'Русский язык'),'words');assert.equal(defaultPresentation({...initialLearning,mode:'exercise',exercise:{task:'one-many',game:'memory'}},'Математика'),'pictures');assert.equal(defaultPresentation({...initialLearning,mode:'exercise',exercise:{task:'comparison',game:'conveyor'}}),'words');assert.equal(defaultPresentation({...initialLearning,mode:'automation'}),'pictures');});



test('Topic projection groups hobbies, keeps family separate, and omits optional accessories from broad selection',()=>{
 const paths=['Человек/Одежда, обувь и аксессуары/Одежда','Человек/Одежда, обувь и аксессуары/Аксессуары','Человек/Люди/Семья','Игры, творчество и увлечения/Шитьё и рукоделие','Игры, творчество и увлечения/Рыбалка и принадлежности'];
 const rows=paths.flatMap((category,i)=>words.slice(0,3).map((w,j)=>({...w,id:'projected-'+i+'-'+j,categories:[category,category.split('/').slice(0,-1).join('/')]})));
 const presets=buildTaskPresets(rows);const parent=presets.find(p=>p.id==='category:Человек/Одежда, обувь и аксессуары')!;
 assert(parent);assert.deepEqual(learningPool(rows,defaultFilters,parent.learning).map(w=>w.id),['projected-0-0','projected-0-1','projected-0-2']);
 const accessory=presets.find(p=>p.id==='category:Человек/Одежда, обувь и аксессуары/Аксессуары')!;
 assert.equal(learningPool(rows,defaultFilters,accessory.learning).length,3);
 assert(presets.some(p=>p.id==='category:Человек/Семья'));
 assert(presets.some(p=>p.id==='category:Игры, творчество и увлечения/Увлечения/Рукоделие'));
 assert(presets.some(p=>p.id==='category:Игры, творчество и увлечения/Увлечения/Рыбалка'));
});
test('Speech and reading levels are selected within the material editor',()=>{
 const tree=buildTaskCatalog(buildTaskPresets(words),words);
 const find=(path:string[])=>path.reduce<ReturnType<typeof buildTaskCatalog>|undefined>((node,title)=>node?.children.find(n=>n.title===title),tree);
 for(const title of ['Автоматизация','Дифференциация']){
  const node=find(['Развитие речи','Звукопроизношение',title]);
  assert.equal(node?.children.length,0);
  assert.equal(node?.preset?.editor,'sounds');
  assert.deepEqual(node?.preset?.learning.contentKinds,['words']);
 }
 const reading=find(['Грамота и чтение','Чтение'])!;
 assert(!reading.children.some(n=>['Слоги','Слова'].includes(n.title)));
 assert.equal(find(['Грамота и чтение','Чтение','Без темы'])?.preset?.id,'setup:reading');
 assert(reading.children.some(n=>n.topic));
});


test('Both difficulty scales have six positions and random game difficulty resolves once to a real profile',()=>{
 assert.equal(DIFFICULTY_LABELS.length,6);
 assert.equal(DIFFICULTY_LABELS[5],'Любая');
 assert.equal(resolveGameDifficulty(6,()=>0),1);assert.equal(resolveGameDifficulty(6,()=>.999),5);
 const profile=gameRecommendations('memory',6,2);assert.equal(profile.level,6);assert.equal(profile.resolvedLevel,2);assert.equal(profile.quantity,gameRecommendations('memory',2).quantity);
 assert(Number.isFinite(recommendedSeconds('memory',profile.quantity,6,profile.resolvedLevel)));
});


test('Foreign vocabulary opens the topic tree and combines selected topics',()=>{
 const translated=words.map((w,i)=>({...w,label:'слово'+i,variants:[{id:'image'+i,src:'word-'+i+'.webp'}],translations:{en:{text:'word'+i}}}));
 const presets=buildTaskPresets(translated,'matching');
 const tree=buildTaskCatalog(presets,translated,'matching');
 const find=(path:string[])=>path.reduce<ReturnType<typeof buildTaskCatalog>|undefined>((n,t)=>n?.children.find(c=>c.title===t),tree);
 const lexical=find(['Иностранные языки','Лексика']);
 assert(lexical&&lexical.children.length);assert(!lexical.children.some(n=>n.title==='Перевод слов'));
 const cats=find(['Иностранные языки','Лексика','Животные','Домашние']);
 const selected=cats!.children.map(n=>n.preset!).filter(Boolean);
 assert.equal(selected.length,2);
 const combined=combineTaskPresets(selected,'Домашние')!;
 assert.equal(combined.learning.exercise?.task,'translation');
 assert.equal(combined.learning.categoryPaths?.length,2);
 assert(learningPool(translated,defaultFilters,combined.learning).every(w=>w.exercise?.task==='translation'));
});
