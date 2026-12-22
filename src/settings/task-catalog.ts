// Quick presets remain addressable by saved links. Their parameters are not tasks.
export function isCatalogTask(p:TaskPreset){
 return !/^setup:(automation|differentiation|reading|arithmetic):/.test(p.id)&&!['phonetic','structure','math'].includes(p.kind||'');
}
import {topicCandidate} from './pedagogy.ts';
import type {TaskPreset} from '../task-presets.ts';
import type {Word,ImageVariant} from '../material-types.ts';
import {worldTopic,vocabularyTopic,topicDisplayTitle,matchesTopicSelection} from './topic-navigation.ts';
import {taskById,exerciseTasks,compatibleTask,isBinaryGame} from '../task-registry.ts';
import type {Mechanic} from '../exercise-types.ts';
import {defaultPresentation} from '../task-material-policy.ts';
import {generateExerciseWords,exercisePresetOptions,validExercisePool} from '../exercise-generator.ts';
import {learningDirections,lexicalSection,grammarSection,topicLearningTitle,isLexicalRelation} from './learning-directions.ts';
export type CatalogNode={id:string;title:string;children:CatalogNode[];topic?:boolean;preset?:TaskPreset;unavailableReason?:string;picture?:{image:ImageVariant;label:string}};
export function presetPath(p:TaskPreset):string[]{
 const l=p.learning;
 if(p.id.startsWith('setup:automation')||p.id.startsWith('setup:differentiation'))return ['Развитие речи','Звукопроизношение',p.id.startsWith('setup:automation')?'Автоматизация':'Дифференциация'];
 if(p.id==='setup:letters')return ['Грамота и чтение','Изучение букв',p.title];
 if(p.id==='setup:reading')return ['Грамота и чтение','Чтение','Без темы'];
 if(p.id==='setup:reading:syllables')return ['Грамота и чтение','Чтение','Слоги'];
 if(p.id==='setup:structure')return ['Развитие речи','Слоговая структура'];
 if(p.id==='setup:arithmetic')return ['Математика','Арифметические действия'];
 if(p.id.startsWith('setup:arithmetic:'))return ['Математика','Арифметические действия',p.title];
 if(p.perception)return ['Познавательное развитие','Восприятие','Зрительное восприятие',p.title];
 if(p.learning.namingLanguage)return ['Иностранные языки','Называние по теме',...p.id.slice('foreign:'.length).split('/')];
 if(p.id.startsWith('translation:'))return ['Иностранные языки','Лексика',...p.id.slice('translation:'.length).split('/')];
 if(l.exercise?.task==='translation')return ['Иностранные языки','Лексика'];
 if(p.id==='setup:lexical')return ['Развитие речи',lexicalSection,'Расширение словаря','Без темы'];
 if(p.id.startsWith('reading:'))return ['Грамота и чтение','Чтение',...p.id.slice('reading:'.length).split('/')];
 if(l.mode==='lexical'){const topic=p.id.slice('category:'.length),kind=vocabularyTopic(topic);if(kind==='actions'||kind==='attributes')return ['Развитие речи',lexicalSection,'Расширение словаря',kind==='actions'?'Словарь действий':'Словарь признаков',...(topic.includes('/')?topic.split('/').slice(1):['Без темы'])];return ['Окружающий мир',...topic.split('/')];}
 if(l.mode==='reading')return ['Грамота и чтение','Чтение',p.title];
 if(l.mode==='automation'||l.mode==='differentiation')return ['Развитие речи','Звукопроизношение',p.title];
 if(l.mode==='structure')return ['Развитие речи','Слоговая структура',p.title];
 if(l.mode==='math')return ['Математика',p.title.replace(/ до \d+$/,''),p.title];
 const task=taskById(l.exercise?.task||'');
 if(task?.module==='Речь'){
  if(['synonyms','antonyms'].includes(task.id))return ['Развитие речи',lexicalSection,'Значения слов',p.title];
  if(isLexicalRelation(task.id))return ['Развитие речи',lexicalSection,'Лексические отношения',p.title];
  const category=task.id==='speech-count'?'Согласование':task.category;
  const title=task.id==='one-many'?'Единственное и множественное число':task.id==='diminutive'?'Уменьшительно-ласкательные формы':task.id==='speech-count'?'Согласование числительного с существительным':p.title;
  return ['Развитие речи',grammarSection,category,title];
 }
 if(task?.module==='Фонематические процессы')return ['Грамота и чтение','Подготовка к обучению грамоте',...soundAnalysisPath(task.id,p.title)];
 if(task?.module==='Грамота')return ['Грамота и чтение','Подготовка к обучению грамоте',task.category,p.title];
 if(task?.module==='Математика'){
  const paths:Record<string,string[]>={'composition':['Состав числа'],'number-quantity':['Количество и счёт','Число и количество'],'neighbors':['Числа и числовой ряд','Соседи числа'],'parity':['Числа и числовой ряд','Чётные и нечётные числа'],'comparison':['Сравнение','Числа и количество предметов'],'figure-rule':['Геометрия','Фигуры по признаку'],'figure-name':['Геометрия','Плоские фигуры'],'object-shape':['Геометрия','Форма предмета']};
  return ['Математика',...(paths[task.id]||[task.category,p.title])];
 }
 return [task?.module||'Развитие речи',task?.category||'Учебные задачи',p.title];
}
function soundAnalysisPath(id:string,title:string):string[]{
 if(['vowel-consonant','hard-soft','voiced-voiceless'].includes(id))return ['Звуковой анализ','Характеристика звуков',title];
 if(['first-sound','last-sound'].includes(id))return ['Звуковой анализ','Место звука в слове',title];
 if(['same-first','same-last'].includes(id))return ['Звуковой анализ','Подбор слов по звуковому условию',title];
 if(id==='sound-presence')return ['Звуковой анализ','Наличие звука'];
 return ['Звуковой анализ',id==='sound-analysis'?'Звуковая схема':title];
}
/** The same exercise ID can have multiple pedagogical entrances, without copying its generator. */
export function additionalPresetPaths(p:TaskPreset):string[][]{
 const task=taskById(p.learning.exercise?.task||'');
 if(p.perception)return [['Раннее развитие','Зрительное восприятие',p.title]];
 if(p.id==='setup:lexical')return [['Раннее развитие','Первые слова']];
 if(p.kind==='topic'&&p.learning.mode==='lexical'){
  const topic=p.id.slice('category:'.length).split('/');
  return vocabularyTopic(topic.join('/'))==='subjects'?[['Развитие речи',lexicalSection,'Расширение словаря','Предметный словарь',...topic]]:[];
 }
 if(!task)return [];
 const paths:string[][]=[];
 if(task.module==='Фонематические процессы')paths.push(['Развитие речи','Фонематические процессы',...soundAnalysisPath(task.id,p.title)]);
 if(['syllable-count','syllable-schema','stressed-vowel'].includes(task.id))paths.push(['Развитие речи','Фонематические процессы',task.category,p.title]);
 if(task.module==='Речь'&&!isLexicalRelation(task.id))paths.push(['Русский язык',task.category,p.title]);
 if(['synonyms','antonyms'].includes(task.id))paths.push(['Русский язык','Лексика',p.title]);
 if(task.id==='voice')paths.push(['Развитие речи',lexicalSection,'Расширение словаря','Словарь действий',p.title]);
 if(task.id==='offspring')paths.push(['Развитие речи',grammarSection,'Словообразование','Названия детёнышей']);
 if(task.id==='part-whole')paths.push(['Познавательное развитие','Мышление','Часть — целое']);
 if(task.id==='one-many')paths.push(['Раннее развитие','Количество','Один — много'],['Математика','Количество и счёт','Один — много']);
 if(task.id==='number-quantity')paths.push(['Раннее развитие','Количество','Число и количество'],['Математика','Числа и числовой ряд','Число и количество']);
 if(['figure-name','object-shape'].includes(task.id))paths.push(['Раннее развитие','Формы',p.title],['Познавательное развитие','Восприятие','Форма',p.title]);
 return paths;
}
const association:Record<string,string[]>={'Развитие речи':['барабан','попугай'],'Грамота':['книга','ученик'],'Чтение':['книга'],'Математика':['яблоко','карандаш'],'Окружающий мир':['мяч','яблоко'],'Раннее развитие':['мяч','кукла'],'Познавательное развитие':['кубик','мозаика'],'Слоговая структура':['барабан'],'Автоматизация звуков':['барабан'],'Дифференциация звуков':['барабан','попугай'],'Грамматика':['ученик','книга'],'Речь':['попугай','лиса'],'Животные':['лиса'],'Профессии':['молоток'],'Предметный мир':['чайник'],'Признаки':['мяч'],'Значения слов':['книга'],'Фонематические процессы':['барабан'],'Звуковой анализ':['барабан'],'Слоговой анализ':['карандаш'],'Числа':['яблоко'],'Форма':['мяч'],'Семантика':['лиса','книга']};
export function scopedTopicPresets(p:TaskPreset,presets:TaskPreset[],words:Word[]):TaskPreset[]{
 const topicPaths=p.learning.categoryPaths||[];
 if(!topicPaths.length)return [];
 const result:TaskPreset[]=[];
 const material=words.filter(w=>matchesTopicSelection(w.categories,topicPaths,p.learning.categoryPathsExact));
   for(const rel of presets.filter(x=>x.learning.exercise&&topicCandidate(x.learning.exercise.task,x.learning.exercise.game))){
    let options=rel.learning.exercise!;
    let rows=generateExerciseWords(material,options,undefined,words);
    if(!validExercisePool(rows,options.game)&&taskById(options.task)?.requires.includes('phonemes')){
     const alternative=exercisePresetOptions(material,options.task,options.game);
     if(!alternative)continue;
     options=alternative;
     rows=generateExerciseWords(material,options,undefined,words);
    }
    const groups=[...new Set(rows.map(w=>w.exercise!.group))];
    const bins=options.game==='sorting'?groups.filter(group=>rows.filter(w=>w.exercise!.group===group).length>=2).slice(0,4).map(group=>({name:group,learning:{...rel.learning,categoryPaths:topicPaths,categoryPathsExact:p.learning.categoryPathsExact,exercise:{...options,target:group}},count:Math.min(4,rows.filter(w=>w.exercise!.group===group).length),filters:rel.filters})):undefined;
    const valid=options.game==='sorting'?(bins?.length||0)>=2:isBinaryGame(options.game)?rows.some(w=>w.exercise?.expected===true)&&rows.some(w=>w.exercise?.expected===false):rows.length>=(options.game==='memory'?3:options.game==='matching'?2:1);
    if(!valid)continue;
    const scoped:TaskPreset={...rel,learning:{...rel.learning,exercise:options,categoryPaths:topicPaths,categoryPathsExact:p.learning.categoryPathsExact},count:Math.min(rel.count,rows.length),sorting:bins};
    result.push(scoped);
   }
 return result;
}
export function buildTaskCatalog(presets:TaskPreset[],words:Word[],game?:Mechanic):CatalogNode{
 const root:CatalogNode={id:'',title:'Учебные задачи',children:learningDirections.map(title=>({id:title,title,children:[]}))};
 const insert=(p:TaskPreset,path:string[],topic=false,reason?:string)=>{let node=root;for(let i=0;i<path.length;i++){const id=path.slice(0,i+1).join('/');let child=node.children.find(n=>n.id===id);if(!child){child={id,title:topicDisplayTitle(path[i]),children:[]};node.children.push(child)}if(topic&&i>= (path[0]==='Иностранные языки'?2:path[0]==='Окружающий мир'?1:path[0]==='Грамота и чтение'?2:path[3]==='Предметный словарь'||path[3]==='Словарь действий'||path[3]==='Словарь признаков'?4:3)&&path[i]!=='Без темы')child.topic=true;node=child;}if(reason){if(!node.preset)node.unavailableReason=reason;}else {node.preset=p;delete node.unavailableReason;}};
 const displayed=presets.filter(isCatalogTask);
 for(const p of displayed){
  if(p.learning.exercise?.task==='translation')continue;
  const path=presetPath(p);insert(p,path,p.kind==='topic');
  for(const alias of additionalPresetPaths(p)){
   // A generic pool does not by itself establish a cognitive task. Only expose the pair
   // gateway in a game whose existing mechanic actually pairs items.
   if(alias[0]==='Познавательное развитие'&&p.id==='setup:lexical'&&p.game!=='memory')continue;
   const early=alias[0]==='Раннее развитие';
   let contextual=early?{...p,learning:{...p.learning,materialDifficulty:6 as const,gameDifficulty:1 as const},count:Math.min(3,p.count)}:p;
   if(alias[0]==='Русский язык'||alias[0]==='Математика'){
    const presentation=defaultPresentation(contextual.learning,alias[0]);
    const exercise=contextual.learning.exercise;
    contextual={...contextual,presentation,learning:{...contextual.learning,...(exercise&&presentation==='words'?{exercise:{...exercise,presentation:'word' as const}}:{})},...(contextual.sorting&&presentation==='words'?{sorting:contextual.sorting.map(bin=>({...bin,learning:{...bin.learning,...(bin.learning.exercise?{exercise:{...bin.learning.exercise,presentation:'word' as const}}:{})}}))}:{})};
   }
   insert(contextual,alias,p.kind==='topic');
  }
  if(p.kind==='topic'&&p.learning.mode==='lexical'&&worldTopic(p.id.slice('category:'.length))){
   if(p.game==='sorting'&&p.sorting?.length){
    insert(p,['Развитие речи',lexicalSection,'Распредели по группам',...p.id.slice('category:'.length).split('/')],true);
    insert(p,['Познавательное развитие','Мышление','Распредели по группам',...p.id.slice('category:'.length).split('/')],true);
   }

  }
 }
 // Foreign vocabulary follows the same topic tree as the word library.
 for(const topic of displayed.filter(p=>p.id.startsWith('category:')&&p.naming?.length&&p.learning.mode==='lexical'&&p.game!=='sorting')){
  const path=topic.id.slice('category:'.length);
  const naming={...topic,id:'foreign:'+path,learning:{...topic.learning,namingLanguage:topic.naming![0]}};
  insert(naming,presetPath(naming),true);
 }
 const translation=displayed.find(p=>p.learning.exercise?.task==='translation');
 if(translation){
  for(const topic of presets.filter(p=>p.id.startsWith('category:')&&p.learning.mode==='lexical')){
   const path=topic.id.slice('category:'.length);
   const scoped:TaskPreset={...translation,id:'translation:'+path,kind:'topic',title:topic.title,
    description:'Иностранная лексика · '+topic.description,count:Math.min(translation.count,topic.count),
    learning:{...translation.learning,categoryPaths:topic.learning.categoryPaths,categoryPathsExact:true}};
   insert(scoped,['Иностранные языки','Лексика',...path.split('/')],true);
  }
 }
 // Navigation describes the same registered pedagogical tasks in every game.
 // The generator/compatibility matrix determines whether a leaf can actually be launched.
 if(game){
  const included=new Set(presets.map(p=>p.learning.exercise?.task).filter(Boolean));
  for(const task of exerciseTasks.filter(t=>t.status==='available'&&!included.has(t.id))){
   const p:TaskPreset={id:'exercise:'+task.id,title:task.title,description:task.module+' · '+task.category,learning:{mode:'exercise',sounds:[],rules:{},preferShared:false,exercise:{task:task.id,game}},presentation:'words',count:0};
   const reason=compatibleTask(task.id,game)?'Недостаточно подходящего материала':'Не подходит механике этой игры';
   insert(p,presetPath(p),false,reason);
   for(const path of additionalPresetPaths(p))insert(p,path,false,reason);
  }
 }
 const illustrated=words.filter(w=>w.variants?.length).sort((a,b)=>b.weight-a.weight||a.id.localeCompare(b.id));
 const byLabel=new Map(illustrated.map(w=>[w.label.toLocaleLowerCase('ru'),w]));
 const fallback=byLabel.get('книга')||illustrated[0];
 const decorate=(n:CatalogNode)=>{
  n.children.forEach(decorate);
  const path=n.preset?.learning.categoryPaths||[];
  const lexical=n.id.startsWith('Окружающий мир/')||n.id.startsWith('Грамота и чтение/Чтение/')||n.id.startsWith('Иностранные языки/Лексика/');
  const category=n.id.replace(/^Окружающий мир\//,'').replace(/^Грамота и чтение\/Чтение\//,'').replace(/^Иностранные языки\/Лексика\//,'');
  const sound=n.preset?.learning.sounds?.[0];
  const word=(lexical?illustrated.find(w=>w.categories?.some(c=>c===category||c.startsWith(category+'/')||path.includes(c))):undefined)
   ||(sound?illustrated.find(w=>w.phonemes?.[0]===sound):undefined)
   ||(association[n.title]||[]).map(t=>byLabel.get(t)).find(Boolean);
  n.picture=word?{image:word.variants![0],label:word.label}:n.children.find(c=>c.picture)?.picture||(fallback?{image:fallback.variants![0],label:fallback.label}:undefined);
 };
 decorate(root);return root;
}

/** One ordinary preset for compatible selected topics; incompatible tasks remain separate. */
export function combineTaskPresets(presets:TaskPreset[],title:string):TaskPreset|null{
 if(!presets.length)return null;const first=presets[0];if(presets.length===1)return {...structuredClone(first),title};if(!presets.every(p=>p.learning.mode===first.learning.mode))return null;
 const translations=first.learning.mode==='exercise'&&presets.every(p=>p.learning.exercise?.task==='translation'&&p.learning.exercise.language===first.learning.exercise?.language);
 if(presets.some(p=>p.kind!=='topic')||(!translations&&!presets.every(p=>['lexical','reading'].includes(p.learning.mode))))return null;
 if(presets.some(p=>p.kind!==first.kind||JSON.stringify(p.learning.contentKinds)!==JSON.stringify(first.learning.contentKinds)))return null;
 if(!presets.every(p=>Boolean(p.learning.categoryPathsExact)===Boolean(first.learning.categoryPathsExact)))return null;
 const merged=structuredClone(first);
 merged.naming=first.naming?.filter(lang=>presets.every(p=>p.naming?.includes(lang)));
 if(first.learning.namingLanguage){
  if(!merged.naming?.length)return null;
  merged.learning.namingLanguage=merged.naming[0];
 }
 merged.title=title;merged.learning.categoryPaths=[...new Set(presets.flatMap(p=>p.learning.categoryPaths||[]))];merged.learning.sounds=[...new Set(presets.flatMap(p=>p.learning.sounds))];merged.learning.rules=Object.assign({},...presets.map(p=>p.learning.rules));merged.learning.excludedSounds=[...new Set(presets.flatMap(p=>p.learning.excludedSounds||[]))].filter(s=>!merged.learning.sounds.includes(s));
 merged.sorting=presets.length>1?presets.map(p=>({name:p.title,learning:structuredClone(p.learning),count:Math.max(2,Math.min(4,p.count)),filters:p.filters})):undefined;
 return merged;
}
export function sharedTaskTitle(nodes:CatalogNode[],fallback='Учебные задачи'){
 if(nodes.length===1)return nodes[0].title;const paths=nodes.map(n=>n.id.split('/'));let i=0;while(paths[0]?.[i]&&paths.every(p=>p[i]===paths[0][i]))i++;const title=i?paths[0][i-1]:fallback;return topicDisplayTitle(title);
}

/** Transfer learning conditions, not the source game's answer-checking contract. */
export function transferTaskPreset(preset:TaskPreset,previous:TaskPreset['learning'],filters:TaskPreset['filters']):TaskPreset{
 const target=preset.learning.exercise,source=previous.exercise;
 if(previous.mode!=='exercise'||!source||!target)return {...preset,learning:previous,filters,presentation:previous.contentKinds?.some(k=>k!=='words')?'words':preset.presentation};
 const targetGame=target.game;
 const {game:_game,target:_target,reverse:_reverse,...conditions}=source;
 const exercise={...target,...conditions,...(taskById(target.task)?.presentations.length===1?{presentation:taskById(target.task)!.presentations[0]}:{}),game:targetGame,...(source.sound?{sound:source.sound}:{}),...(targetGame==='matching'&&source.reverse!==undefined?{reverse:source.reverse}:{})};
 const learning={...previous,exercise};
 const sorting=preset.sorting?.map(bin=>({...bin,learning:{...learning,exercise:{...exercise,target:bin.learning.exercise?.target}}}));
 return {...preset,learning,filters,...(sorting?{sorting}:{})};
}


/** Search aliases are projections of the same navigation nodes and presets. */
export function catalogTopicIndex(root:CatalogNode):Map<string,Set<string>>{
 const result=new Map<string,Set<string>>();
 const norm=(s:string)=>s.toLowerCase().replaceAll('ё','е').trim();
 function visit(node:CatalogNode):Set<string>{
  const paths=new Set(node.preset?.learning.categoryPaths||[]);
  for(const child of node.children)for(const path of visit(child))paths.add(path);
  if(node.topic&&paths.size){
   const key=norm(node.title),existing=result.get(key)||new Set<string>();
   for(const path of paths)existing.add(path);
   result.set(key,existing);
  }
  return paths;
 }
 visit(root);return result;
}
