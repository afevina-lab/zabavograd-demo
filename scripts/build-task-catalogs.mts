import {oddRules} from '../src/settings/oddRules.ts';
import {matchingTags,setupTags,exerciseEngines} from '../src/settings/compatibility.ts';
import {soundHint,parentTask,describe,places,supported,family} from '../src/settings/pedagogy.ts';
import {learningDirections} from '../src/settings/learning-directions.ts';
const reserve=readFileSync('docs/PEDAGOGY.md','utf8').split('## Методический резерв')[1].split('## Действующие')[0];
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {buildTaskPresets} from '../src/task-presets.ts';
import {buildTaskCatalog,isCatalogTask} from '../src/settings/task-catalog.ts';
import type {Word} from '../src/material-types.ts';
import type {Mechanic} from '../src/exercise-types.ts';
import {exerciseTasks,compatibleTask,capabilities,operations} from '../src/task-registry.ts';
import {generateExerciseWords,validExercisePool} from '../src/exercise-generator.ts';
import {sceneNames} from '../src/settings/sceneTasks.ts';
import {presetPath} from '../src/settings/task-catalog.ts';
import {existsSync} from 'node:fs';

const extra=['sudoku',...Object.keys(sceneNames)];
const names={memory:'Мемори',matching:'Соотнесение',sorting:'Сортировка',conveyor:'Конвейер',transformations:'Превращения',maze:'Лабиринт',sudoku:'Судоку',...sceneNames};
const reserves:Record<string,string>={'schema-coloring':'Раскрашивание схем','adjective-agreement':'Согласование прилагательных','verb-forms':'Формы глагола','ordinal-count':'Порядковый счёт','number-sequence':'Числовой ряд'};
type Detail={tags?:string[],goal:string,method:string,form:string,game:string,state:string,need?:string,n?:number,secondary?:string[]};
type Cell={state:string,reason:string,n?:number,unique?:number,groups?:number,sample?:string[],path?:string};
const options=new Map<string,import('../src/exercise-types.ts').ExerciseOptions>();
const setup=new Map<string,ReturnType<typeof buildTaskPresets>[number]>();
const rows=new Map<string,{title:string,area:string,requires:string[],details:Detail[],cells:Record<string,Cell>}>();
function row(id:string,title:string,area:string,requires:string[]=[]){
 if(area==='Речь'||area==='Фонематические процессы')area='Развитие речи';
 if(area==='Грамота')area='Грамота и чтение';
 if(!rows.has(id))rows.set(id,{title,area,requires,details:[],cells:{}});
 return rows.get(id)!;
}
function audit(game:Mechanic,presets:ReturnType<typeof buildTaskPresets>,tree:ReturnType<typeof buildTaskCatalog>){
 const paths=new Map<string,string>();
 function visit(node:typeof tree){
  const p=node.preset;
  if(p && !node.unavailableReason){
   const key=p.learning.exercise?.task||p.id;
   if(!paths.has(key))paths.set(key,node.id);
  }
  node.children.forEach(visit);
 }
 visit(tree);
 const targets=game==='memory'?[game,...extra]:[game];
 for(const t of exerciseTasks){
  const r=row(t.id,reserves[t.id]||t.title,t.module,t.requires);
  const preset=presets.find(p=>p.id==='exercise:'+t.id);
  for(const key of targets){
   if(t.status!=='available')continue;
   if(key!==game){
    if(preset&&supported(key,preset))r.cells[key]={state:'menu',reason:'Допускается фильтром сцены',path:paths.get(t.id)};
    continue;
   }
   if(!compatibleTask(t.id,game))continue;
   const opts=preset?.learning.exercise;
   if(opts)options.set(key+':'+t.id,opts);
   if(!opts){r.cells[key]={state:'gap',reason:'Для совместимой игры нет готового набора'};continue}
   try{
    const pool=generateExerciseWords(words,opts);
    const unique=new Set(pool.map(w=>JSON.stringify([w.exercise?.prompt,w.exercise?.response]))).size;
    const valid=pool.every(w=>w.exercise?.prompt&&w.exercise.response)&&validExercisePool(pool,game);
    const path=paths.get(t.id);
    r.cells[key]={state:valid?(path?'ok':'gap'):'fail',reason:!valid?'Набор не прошёл правила игры':path?'Генератор собрал допустимый набор':'Есть материал, нет пути в дереве',n:pool.length,unique,groups:new Set(pool.map(w=>w.exercise?.group)).size,path,sample:[...new Set(pool.map(w=>w.label).filter(Boolean))].slice(0,4)};
    if(t.id==='sound-presence'&&(game==='maze'||game==='conveyor')){
     for(const place of Object.keys(places) as (keyof typeof places)[]){
      const sub={...opts,place},sample=generateExerciseWords(words,sub);
      r.details.push({...describe(t.id,key,sub),game:key,state:path&&validExercisePool(sample,game)?'ok':'gap',n:sample.length,need:'Звук ['+opts.sound?.toUpperCase()+'] · нужны оба ответа'});
     }
    }
    if(t.id==='sound-analysis'){
     for(const level of ['positions','sounds','school'] as const){
      if(level===opts.level)continue;
      const sub={...opts,level},sample=generateExerciseWords(words,sub);
      r.details.push({...describe(t.id,key,sub),game:key,state:path&&validExercisePool(sample,game)?'ok':'gap',n:sample.length});
     }
    }
   }catch(e){r.cells[key]={state:'fail',reason:String(e).slice(0,160)}}
  }
 }
 for(const p of presets.filter(p=>isCatalogTask(p)&&(p.id.startsWith('setup:')||p.id.startsWith('category:')))){
  const topic=p.id.startsWith('category:');
  setup.set(topic?'topics':p.id,p);
  const r=row(topic?'topics':p.id,topic?'Слова по лексической теме':p.title,topic?'Окружающий мир':presetPath(p)[0]);
  for(const k of targets){
   if(!supported(k,p)||!paths.has(p.id))continue;
   const prev=r.cells[k];
   r.cells[k]={state:'menu',reason:topic?'Тем в каталоге':'Доступна настройка материала',n:topic?(prev?.n||0)+1:undefined,path:topic?'Окружающий мир':paths.get(p.id)};
  }
 }
}
function writeAudit(){
 const naming=row('foreign-naming','Называние по лексической теме','Иностранные языки',['translation','images']);
 for(const [key,c] of Object.entries(rows.get('topics')!.cells)){
  if(key!=='sorting'&&key!=='odd')naming.cells[key]={state:'menu',path:'Иностранные языки / Называние по теме',reason:'Устное называние с педагогом. Для языка нужны минимум три картинки с переводами.'};
 }
 for(const id of Object.keys(oddRules)){
  const r=rows.get(id)!;
  r.cells.odd={state:'menu',reason:'Внутри темы нужны общий признак и одно известное исключение.'};
 }
 const presence=rows.get('sound-presence')!;
 presence.cells.odd={state:'menu',reason:'Внутри темы нужны слова с заданным звуком и один пример без него. Размер группы от трёх до пяти.'};
 const gameLabels:Record<string,string>={...names,choice:'Выбор ответа',sequence:'Последовательность',construct:'Конструирование'};
 for(const line of reserve.split('\n').filter(l=>/^\| [a-z]/.test(l))){
  const [id,area,title,goal,form,label,need]=line.slice(1,-1).split('|').map(v=>v.trim());
  const game=Object.keys(gameLabels).find(k=>gameLabels[k]===label);
  if(!game||!learningDirections.some(d=>d===area)||!goal||!form||!need)throw Error('Ошибочная подзадача '+line);
  const r=row(id,title,area);
  r.area=area;r.title=title;
  r.details.push({goal,form,game,state:'plan',need,method:describe(id,game).method||label,secondary:describe(id,game).secondary});
  if(game in names&&!r.cells[game])r.cells[game]={state:'plan',reason:need};
 }
 for(const [id,r] of rows){
  for(const [game,c] of Object.entries(r.cells)){
   if(c.state==='plan')continue;
   const opts=options.get(game+':'+id);
   const action=id==='sound-presence'&&game==='odd'?{goal:'Определить наличие звука',method:'Исключить одно слово без заданного звука',form:'Картинки или слова одной темы',secondary:['Фонематическое сравнение','Избирательное внимание']}:describe(id,game,opts);
   if(game==='odd'&&oddRules[id]){
    action.goal=oddRules[id].title;
    action.method='Исключить одно слово по признаку';
    action.form='Картинки или слова одной темы';
   }
   const preset=setup.get(id);
   const tags=game==='odd'?['Исключение','Да/нет']:preset?setupTags(game,preset):matchingTags(game,operations[id]||[]);
   r.details.unshift({...action,tags,game,state:c.state,n:c.n,need:c.state==='gap'||c.state==='fail'?c.reason:undefined});
  }
  if(!r.details.length)throw Error('Нет описания '+id);
 }
 for(const [id,r] of rows){
  if(family(id)===id)continue;
  const parent=rows.get(family(id))!;
  for(const [key,c] of Object.entries(r.cells)){
   if(parent.cells[key])throw Error('Пересечение способов '+id);
   parent.cells[key]=c;
  }
  parent.details.push(...r.details);
  rows.delete(id);
 }

 for(const [id,r] of rows){
  if(!id.startsWith('setup:differentiation'))continue;
  for(const d of [...r.details]){
   d.need=soundHint(d.method);
   if(d.game==='maze'||d.game==='conveyor'){
    const arrows=d.game==='maze';
    const extra=describe(id,d.game,undefined,arrows,arrows?'none':'material');
    d.need=(arrows?'По условию':'Без условия')+' · '+d.need;
    r.details.push({...extra,game:d.game,state:'menu',need:(arrows?'По стрелкам':'По условию')+' · '+soundHint(extra.method)});
   }
  }
 }
 const shapes=rows.get('figure-rule')!;
 shapes.details.push({...describe('figure-rule','maze',undefined,true),game:'maze',state:'menu',need:'По стрелкам · устное называние с педагогом'});
 for(const d of shapes.details)if(d.game==='maze'&&d.state==='ok')d.need='По условию · четырёхугольники, с углами или без углов';
 const odd=rows.get('figure-name')!.details.find(d=>d.game==='odd');
 if(odd){odd.method='Исключение';odd.form='Фигуры с углами или четырёхугольники';odd.need='Одна фигура нарушает условие'}
 for(const [id,r] of rows)for(const d of r.details){
  if(d.state==='plan')d.tags=[d.method];
  else if(id==='setup:differentiation')d.tags=[d.method];
  else if(d.method==='Следовать по стрелкам')d.tags=['Маршрут','Называние'];
  else if(id==='foreign-naming')d.tags=['Называние'];
  else if(d.game==='domino'&&id==='number-quantity')d.tags=['Количество на костяшках'];
  else if(!d.tags?.length)d.tags=matchingTags(d.game,operations[id]||[]);
  if(!d.tags.length)d.tags=[d.method];
 }
 const workshops=['preview',''].flatMap(dir=>readdirSync(join('public',dir),{withFileTypes:true}).filter(e=>e.isDirectory()&&/workshop|studio|editor|review/.test(e.name)&&e.name!=='library-workshop').flatMap(e=>{
 const path=join(dir,e.name,'index.html'),file=join('public',path);
 return existsSync(file)?[{path,title:readFileSync(file,'utf8').match(/<title>([^<]+)/i)?.[1]||e.name}]:[];
 }));
 const suggestions=JSON.parse(readFileSync('public/preview/library-workshop/material-suggestions.json','utf8'));
 const report={revision,suggestions,names,gameLabels,workshops,capabilities,operations,words:words.length,illustrated:words.filter(w=>w.variants?.length).length,rows:[...rows].map(([id,r])=>({id,parent:parentTask(id,r.title),...r}))};
 writeFileSync(join(out,'audit.json'),JSON.stringify(report));
}

const games=exerciseEngines;
const input=readFileSync('public/library.json');
const hash=createHash('sha256').update(input).update(readFileSync('public/preview/library-workshop/material-suggestions.json')).update(reserve).update(readFileSync('scripts/build-task-catalogs.mts'));
function sources(dir:string){for(const e of readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){const p=join(dir,e.name);if(e.isDirectory())sources(p);else if(/\.tsx?$/.test(p))hash.update(p).update(readFileSync(p));}}
sources('src');
const revision=hash.digest('hex'),out='public/task-catalogs';
mkdirSync(out,{recursive:true});
function current(game:Mechanic){try{return JSON.parse(readFileSync(join(out,game+'.json'),'utf8')).revision===revision}catch{return false}}
if(games.every(current)&&existsSync(join(out,'audit.json'))){console.log('Task catalogs already current');process.exit(0)}
const words=JSON.parse(input.toString()) as Word[];
for(const game of games){const started=performance.now(),presets=buildTaskPresets(words,game),tree=buildTaskCatalog(presets,words,game);
 // Navigation artwork needs only the rendering fields, not grammatical facts,
 // image-linked relations or editorial context. Preserve all preset conditions.
 function compact(node:typeof tree){if(node.picture){const {id,src,bounds}=node.picture.image;node.picture={label:node.picture.label,image:{id,src,...(bounds?{bounds}:{})}};}node.children.forEach(compact);}
 audit(game,presets,tree);
 compact(tree);
 const payload=JSON.stringify({schema:1,game,revision,presets,tree});
 writeFileSync(join(out,game+'.json'),payload);console.log('Task catalog '+game+': '+presets.length+' presets, '+Buffer.byteLength(payload)+' bytes, '+Math.round(performance.now()-started)+' ms');
}

writeAudit();
