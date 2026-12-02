import test from 'node:test';
import assert from 'node:assert/strict';
import {buildTaskPresets} from '../src/task-presets.ts';
import {buildTaskCatalog,combineTaskPresets,sharedTaskTitle} from '../src/settings/task-catalog.ts';
import {gameRecommendations,materialPreference,recommendedSeconds} from '../src/settings/difficulty.ts';
import {learningPool,initialLearning} from '../src/learning.ts';
import {defaultFilters} from '../src/model.ts';
import type {Word} from '../src/material-types.ts';
const words:Word[]=Array.from({length:12},(_,i)=>({id:String(i),label:i<6?'кот':'корова',categories:[i<6?'Животные/Домашние/Кошки':'Животные/Домашние/Коровы'],variants:[{id:'v'+i,src:'test.webp'}],topic:null,subcategory:null,position:'',type:1,opposition:[],weight:50,images:1,syllableCount:i<6?1:3}));
test('Catalog exposes task gateways and topics without a second pictured sound or letter chooser',()=>{
 const presets=buildTaskPresets(words),tree=buildTaskCatalog(presets,words),ids:string[]=[];
 const visit=(n:ReturnType<typeof buildTaskCatalog>)=>{if(n.id)assert(n.picture?.image.src);if(n.preset)ids.push(n.preset.id);n.children.forEach(visit)};visit(tree);assert.deepEqual([...new Set(ids)].sort(),presets.filter(p=>p.id.startsWith('setup:')||!['phonetic','structure','math'].includes(p.kind||'')).map(p=>p.id).sort());
});
test('Material difficulty changes preference without removing explicit topics or approved words',()=>{
 const l={...initialLearning,mode:'lexical' as const,categoryPaths:['Животные/Домашние/Коровы']};
 const easy=learningPool(words,defaultFilters,{...l,materialDifficulty:1}),hard=learningPool(words,defaultFilters,{...l,materialDifficulty:5});assert.deepEqual(easy.map(w=>w.id),hard.map(w=>w.id));assert.equal(easy.length,6);assert(easy.every(w=>w.categories?.includes(l.categoryPaths[0])&&w.weight>0));assert.equal(materialPreference(words[0],{...l,materialDifficulty:1,selectionMode:'approved'}),1);
});
test('Reading by topic keeps reading mode and restricts the actual pool to that topic',()=>{
 const p=buildTaskPresets(words).find(p=>p.id==='reading:Животные/Домашние/Кошки')!;assert.equal(p.learning.mode,'reading');const pool=learningPool(words,defaultFilters,p.learning);assert.equal(pool.length,6);assert(pool.every(w=>w.label==='кот'));
});
test('Memory time accounts for nonlinear pair search; profiles distinguish mechanics',()=>{
 const six=recommendedSeconds('memory',6,3,3),twelve=recommendedSeconds('memory',12,3,3);assert(twelve>six*2);assert(recommendedSeconds('memory',6,3,3,true)<six);assert(recommendedSeconds('sorting',6,3,3)!==six);assert(gameRecommendations('memory',1).quantity<gameRecommendations('memory',5).quantity);
});

test('Several topics merge into ordinary criteria and use the shared parent title',()=>{const presets=buildTaskPresets(words),p=presets.filter(p=>p.id==='category:Животные/Домашние/Кошки'||p.id==='category:Животные/Домашние/Коровы');const nodes=p.map(p=>({id:'Окружающий мир/'+p.id.slice(9),title:p.title,children:[]}));const title=sharedTaskTitle(nodes);assert.equal(title,'Домашние');const combined=combineTaskPresets(p,title)!;assert.equal(combined.title,title);assert.equal(learningPool(words,defaultFilters,combined.learning).length,12);assert.equal(combineTaskPresets([p[0],presets.find(p=>p.learning.mode==='math')!],title),null)});

test('Multiple sorting topics never introduce an unselected peer category',()=>{const more=[...words,...words.slice(0,3).map((w,i)=>({...w,id:'dog'+i,categories:['Животные/Домашние/Собаки']}))];const p=buildTaskPresets(more,'sorting').filter(p=>['category:Животные/Домашние/Коровы','category:Животные/Домашние/Собаки'].includes(p.id));const merged=combineTaskPresets(p,'Домашние')!;assert.deepEqual(merged.sorting!.map(g=>g.name),['Коровы','Собаки']);assert.equal(sharedTaskTitle([{id:'Окружающий мир/Животный мир/Дикие животные',title:'Дикие животные',children:[]},{id:'Окружающий мир/Животный мир/Животные севера',title:'Животные севера',children:[]}]),'Животные')});

test('Speech subskills are pedagogical goals, not content topics, and standard gateways retain their editors',()=>{const presets=buildTaskPresets(words),t=buildTaskCatalog(presets,words),speech=t.children.find(n=>n.title==='Развитие речи')!;assert(!speech.children.some(n=>['Животные','Признаки','Предметный мир'].includes(n.title)));assert.equal(presets.find(p=>p.id==='setup:automation')?.editor,'sounds');assert.equal(presets.find(p=>p.id==='setup:reading')?.editor,'letters');const arithmetic=t.children.find(n=>n.title==='Математика')!.children.find(n=>n.title==='Арифметические действия')!;assert.equal(arithmetic.children.length,0);assert(arithmetic.preset?.learning.math?.add&&arithmetic.preset.learning.math.subtract)});

 test('Revised directions and shared topic entrances retain canonical presets',()=>{const presets=buildTaskPresets(words),tree=buildTaskCatalog(presets,words);assert.deepEqual(tree.children.map(n=>n.title),['Раннее развитие','Окружающий мир','Развитие речи','Грамота и чтение','Математика','Познавательное развитие','Русский язык','Иностранные языки']);const find=(path:string[])=>path.reduce<ReturnType<typeof buildTaskCatalog>|undefined>((node,title)=>node?.children.find(n=>n.title===title),tree);const world=find(['Окружающий мир','Животные','Домашние','Кошки','Ознакомление и закрепление']);const speech=find(['Развитие речи','Лексический строй речи','Расширение словаря','Животные','Домашние','Кошки']);assert.equal(world?.preset?.id,'category:Животные/Домашние/Кошки');assert.equal(world?.preset?.id,speech?.preset?.id);assert.equal(find(['Развитие речи','Лексический строй речи','Расширение словаря','Без темы'])?.preset?.learning.mode,'any');assert.equal(find(['Раннее развитие','Первые слова'])?.preset?.learning.materialDifficulty,1);});

test('Catalog does not expose superseded direction names and preserves a single sorting preset',()=>{const presets=buildTaskPresets(words,'sorting'),tree=buildTaskCatalog(presets,words);const titles:string[]=[];const visit=(n:ReturnType<typeof buildTaskCatalog>)=>{titles.push(n.title);n.children.forEach(visit)};visit(tree);for(const old of ['Работа со звуками','Обобщение и классификация','Развитие мышления','Логика и познание','Сенсорное и пространственное развитие'])assert(!titles.includes(old));const p=presets.find(p=>p.kind==='topic'&&p.sorting?.length);if(p)assert.deepEqual(combineTaskPresets([p],p.title)?.sorting,p.sorting);});
