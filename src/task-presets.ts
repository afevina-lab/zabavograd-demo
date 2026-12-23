import {derivedFormats,supportsPerception,type Perception} from './derived-formats.ts';
import {formatLabel} from './settings/format-registry.ts';
import {languages,type Language} from './settings/attributes.ts';
import {publicTopicPath,vocabularyTopic,topicDisplayTitle,mostSpecificCategories,isDefaultOffTopic} from './settings/topic-navigation.ts';
import {defaultPresentation} from './task-material-policy.ts';
import type {Mechanic} from './exercise-types.ts';
import {availableExerciseTasks,generateExerciseWords,exercisePresetOptions} from './exercise-generator.ts';
import {syllableStructureDescriptions} from './syllable-structure.ts';
import {initialLearning,defaultSoundRule,confirmSoundSelection,groups,type Learning} from './learning.ts';
import {alphabet,type ContentKind} from './reading.ts';
import {defaultFilters} from './model.ts';
import type {Filters,Word} from './material-types.ts';
export type TaskPreset={naming?:Language[];perception?:Perception;game?:Mechanic;editor?:'sounds'|'letters'|'standard';id:string;title:string;description:string;kind?:'topic'|'phonetic'|'structure'|'math';letter?:string;filters?:Filters;learning:Learning;presentation:'pictures'|'words';count:number;sorting?:{name:string;learning:Learning;count:number;filters?:Filters}[]};
const normalize=(value:string)=>value.toLocaleLowerCase('ru').replaceAll('ё','е').replaceAll('’',"'").trim();
const settings=(types:number[],untyped=false):Filters=>({...defaultFilters,types,untyped});
export function buildTaskPresets(words:Word[],game:Mechanic='memory'):TaskPreset[]{
 const index=new Map<string,{paths:Set<string>;ids:Set<string>;pictures:Set<string>}>();
 for(const word of words)for(const leaf of mostSpecificCategories(word.categories||[])){const publicPath=publicTopicPath(leaf);if(!publicPath)continue;const parts=publicPath.split('/');for(let n=1;n<=parts.length;n++){const path=parts.slice(0,n).join('/'),node=index.get(path)||{paths:new Set<string>(),ids:new Set<string>(),pictures:new Set<string>()};if(isDefaultOffTopic(leaf)&&!isDefaultOffTopic(path))continue;node.paths.add(leaf);node.ids.add(word.id);if(word.variants?.length)node.pictures.add(word.id);index.set(path,node)}}
 const byId=new Map(words.map(w=>[w.id,w]));
 const presets:TaskPreset[]=[];
 for(const [path,node] of index){if((!path.includes('/')&&vocabularyTopic(path)==='subjects')||node.ids.size<3)continue;const title=topicDisplayTitle(path),paths=[...node.paths],picture=node.pictures.size>=3,count=Math.min(8,picture?node.pictures.size:node.ids.size),learning:Learning={...initialLearning,mode:'lexical',categoryPaths:paths,categoryPathsExact:true};
  const children=[...index].filter(([p,n])=>!isDefaultOffTopic(p)&&p.startsWith(path+'/')&&p.split('/').length===path.split('/').length+1&&n.pictures.size>=2);
  const peers=[...index].filter(([p,n])=>!isDefaultOffTopic(p)&&p!==path&&p.split('/').slice(0,-1).join('/')===path.split('/').slice(0,-1).join('/')&&n.pictures.size>=2);
  const usedPictures=new Set<string>(),bins:(typeof children[number])[]=[];
  for(const candidate of [...children,...peers]){const ids=[...candidate[1].pictures];if(ids.length<2||ids.some(id=>usedPictures.has(id)))continue;bins.push(candidate);ids.forEach(id=>usedPictures.add(id));if(bins.length===4)break;}
  if(bins.length<2&&node.pictures.size>=2&&![...node.pictures].some(id=>usedPictures.has(id))&&!peers.some(([,n])=>[...n.pictures].some(id=>node.pictures.has(id))))bins.push([path,node]);
  const sorting=bins.length>=2?bins.map(([name,n])=>({name:topicDisplayTitle(name),learning:{...initialLearning,mode:'lexical' as const,categoryPaths:[...n.paths],categoryPathsExact:true},count:Math.min(4,n.pictures.size)})):[];
  const naming=(Object.keys(languages) as Language[]).filter(lang=>[...node.pictures].filter(id=>{
   const t=byId.get(id)?.translations?.[lang];return t?.text&&!t.disputed;
  }).length>=3);
  presets.push({game,naming,id:'category:'+path,kind:'topic',title,description:path.split('/').slice(0,-1).join(' › ')+' · '+(picture?'Картинки':'Слова')+' · '+(picture?node.pictures.size:node.ids.size),learning,filters:{...defaultFilters},presentation:picture?'pictures':'words',count,...(sorting.length>=2?{sorting}:{} )});
  presets.push({id:'reading:'+path,kind:'topic',title:title+' · чтение',description:'Чтение слов по подтеме',learning:{...learning,mode:'reading',contentKinds:['words']},filters:{...defaultFilters},presentation:'words',count:Math.min(8,node.ids.size)});
 }
 const sounds=[...new Set(Object.values(groups).flat())];
 for(const letter of alphabet){const variants=sounds.filter(s=>s[0]===letter);if(!variants.length){for(const kind of (['ь','ъ'].includes(letter)?['words']:['words','syllables']) as ContentKind[])presets.push({id:'letter:'+letter+':'+kind,kind:'phonetic',letter,title:letter.toUpperCase()+' чтение в '+(kind==='words'?'словах':'слогах'),description:'Чтение с буквой '+letter.toUpperCase(),learning:{...initialLearning,mode:'reading',contentKinds:[kind],reading:{available:alphabet,required:[letter]},},filters:{...defaultFilters},presentation:'words',count:6});continue;}
  for(const sound of variants)for(const kind of ['words','syllables'] as ContentKind[])for(const mode of ['automation','reading'] as const){
   const automation:Learning=confirmSoundSelection({...initialLearning,mode:'automation',sounds:[sound],rules:{[sound]:defaultSoundRule('automation')},contentKinds:[kind],...(kind==='syllables'?{syllablePatterns:sound.endsWith("'")?['CV','CVC']:['CV','VC'] as Learning['syllablePatterns']}:{})});
   const soft=sound.endsWith("'"),available=kind==='syllables'?[letter,...(soft?[...'яёюие']:[...'аоуыэ'])]:alphabet;
   const learning:Learning=mode==='automation'?automation:{...initialLearning,mode:'reading',contentKinds:[kind],reading:{available,required:[letter]},...(kind==='syllables'?{}:{sounds:[sound],rules:{[sound]:defaultSoundRule('automation')},excludedSounds:automation.excludedSounds,exclusionsEdited:false})};
   const byPosition=new Map<string,Word[]>();if(mode==='automation'&&kind==='words')for(const word of words){const occurrences=word.sounds?.[sound]||[];if(occurrences.length!==1||!word.variants?.length||occurrences[0].cluster||occurrences[0].before||occurrences[0].after)continue;const position=occurrences[0].position,bin=byPosition.get(position)||[];bin.push(word);byPosition.set(position,bin);}
   const soundSorting=[...byPosition].filter(([,pool])=>pool.length>=2).map(([position,pool])=>({name:position,learning:confirmSoundSelection({...automation,rules:{...automation.rules,[sound]:{...automation.rules[sound],positions:[position]}}}),count:Math.min(4,pool.length),filters:{...defaultFilters}}));
   presets.push({id:'phonetic:'+sound+':'+mode+':'+kind,kind:'phonetic',letter:sound,title:sound.toUpperCase()+' '+(mode==='automation'?'автоматизация':'чтение')+' в '+(kind==='words'?'словах':'слогах'),description:'Звук '+sound.toUpperCase()+' · '+(mode==='automation'?'Автоматизация':'Чтение'),learning,filters:{...defaultFilters},presentation:defaultPresentation(learning),count:kind==='syllables'&&soft?5:6,...(soundSorting.length>=2?{sorting:soundSorting}:{})});
  }
 }
 Object.entries(syllableStructureDescriptions).forEach(([key,description])=>{const type=Number(key),pool=words.filter(w=>w.type===type),images=pool.filter(w=>w.variants?.length);presets.push({id:'structure:'+type,kind:'structure',title:'Слоговая структура · '+type+' тип',description,learning:{...initialLearning,mode:'structure'},filters:settings([type]),presentation:'pictures',count:Math.max(3,Math.min(6,images.length>=3?images.length:pool.length))})});
 for(const [id,label,operations] of [['add','Сложение',{add:true,subtract:false}],['subtract','Вычитание',{add:false,subtract:true}],['mixed','Сложение и вычитание',{add:true,subtract:true}],['multiply','Умножение',{add:false,subtract:false,multiply:true}],['divide','Деление',{add:false,subtract:false,divide:true}]] as const)for(const target of [10,5,20])presets.push({id:'math:'+id+':'+target,kind:'math',title:label+' до '+target,description:'Примеры · '+label+' в пределах '+target,learning:{...initialLearning,mode:'math',math:{kind:'examples',target,...operations}},filters:{...defaultFilters},presentation:'words',count:6});
 for(const task of availableExerciseTasks(words,game)){
  const options=exercisePresetOptions(words,task.id,game)!;
  const rows=generateExerciseWords(words,options),learning:Learning={...initialLearning,mode:'exercise',exercise:options};
  const answers=[...new Set(rows.map(w=>w.exercise!.group))];
  const sorting=game==='sorting'?answers.filter(answer=>rows.filter(w=>w.exercise!.group===answer).length>=2).slice(0,4).map(answer=>({name:answer,learning:{...learning,exercise:{...options,target:answer}},count:Math.min(4,rows.filter(w=>w.exercise!.group===answer).length)})):undefined;
  presets.push({id:'exercise:'+task.id,title:task.title,description:task.module+' · '+task.category,learning,presentation:defaultPresentation(learning),count:Math.min(task.id==='speech-count'?5:8,rows.length),sorting});
 }
 const picturedCount=words.filter(w=>w.weight>0&&w.variants?.length).length;
 if((game==='memory'||game==='matching')&&picturedCount>=3){for(const [perception,title] of (['same',...derivedFormats] as const).filter(kind=>supportsPerception(game,kind)).map(kind=>[kind,kind==='same'?'Одинаковые изображения':'Изображение и '+formatLabel(kind).toLocaleLowerCase('ru')] as const))presets.push({game,id:'setup:perception:'+perception,perception,title,description:'Зрительное восприятие',editor:'standard',learning:{...initialLearning,mode:'any'},filters:{...defaultFilters},presentation:'pictures',count:Math.min(6,picturedCount)});}
 presets.push(
 {game,id:'setup:lexical',title:'Расширение словаря без темы',description:'Называние знакомых слов без ограничения лексической темы',editor:'standard',learning:{...initialLearning,mode:'any'},filters:{...defaultFilters},presentation:'pictures',count:6},
 {id:'setup:automation',title:'Автоматизация звуков',description:'Выбор звуков и позиций, слоги и слова',editor:'sounds',learning:{...initialLearning,mode:'automation',contentKinds:['words']},filters:{...defaultFilters},presentation:'pictures',count:6},
 {id:'setup:automation:syllables',title:'Автоматизация звуков в слогах',description:'Выбор звуков и слогов',editor:'sounds',learning:{...initialLearning,mode:'automation',contentKinds:['syllables']},filters:{...defaultFilters},presentation:'words',count:6},
 {id:'setup:differentiation:syllables',title:'Дифференциация звуков в слогах',description:'Выбор оппозиционных звуков и слогов',editor:'sounds',learning:{...initialLearning,mode:'differentiation',contentKinds:['syllables']},filters:{...defaultFilters},presentation:'words',count:6},
 {id:'setup:differentiation',title:'Дифференциация звуков',description:'Выбор целевых звуков, слоги и слова',editor:'sounds',learning:{...initialLearning,mode:'differentiation',contentKinds:['words']},filters:{...defaultFilters},presentation:'pictures',count:6},
 {id:'setup:letters',title:'Буквы',description:'Изучение и различение букв',editor:'letters',learning:{...initialLearning,mode:'reading',contentKinds:['letters'],reading:{available:alphabet,required:[]}},filters:{...defaultFilters},presentation:'words',count:6},
 {id:'setup:reading',title:'Чтение',description:'Выбор букв, слогов и слов',editor:'letters',learning:{...initialLearning,mode:'reading',contentKinds:['words']},filters:{...defaultFilters},presentation:'words',count:6},
 {id:'setup:reading:syllables',title:'Чтение слогов',description:'Чтение: выбор букв и видов слогов',editor:'letters',learning:{...initialLearning,mode:'reading',contentKinds:['syllables']},filters:{...defaultFilters},presentation:'words',count:6},
 {id:'setup:structure',title:'Слоговая структура',description:'Выбор типов слоговой структуры',editor:'standard',learning:{...initialLearning,mode:'structure'},filters:settings([]),presentation:'pictures',count:6},
 {id:'setup:arithmetic:add',title:'Сложение',description:'Сложение: выбор диапазона и условий',editor:'standard',learning:{...initialLearning,mode:'math',math:{kind:'examples',add:true,subtract:false,multiply:false,divide:false}},filters:{...defaultFilters},presentation:'words',count:6},
 {id:'setup:arithmetic:subtract',title:'Вычитание',description:'Вычитание: выбор диапазона и условий',editor:'standard',learning:{...initialLearning,mode:'math',math:{kind:'examples',add:false,subtract:true,multiply:false,divide:false}},filters:{...defaultFilters},presentation:'words',count:6},
 {id:'setup:arithmetic:multiply',title:'Умножение',description:'Умножение: выбор диапазона и условий',editor:'standard',learning:{...initialLearning,mode:'math',math:{kind:'examples',add:false,subtract:false,multiply:true,divide:false}},filters:{...defaultFilters},presentation:'words',count:6},
 {id:'setup:arithmetic:divide',title:'Деление',description:'Деление: выбор диапазона и условий',editor:'standard',learning:{...initialLearning,mode:'math',math:{kind:'examples',add:false,subtract:false,multiply:false,divide:true}},filters:{...defaultFilters},presentation:'words',count:6},
 {id:'setup:arithmetic',title:'Арифметические действия',description:'Сложение, вычитание, умножение, деление и выбор диапазона',editor:'standard',learning:{...initialLearning,mode:'math',math:{kind:'examples',add:true,subtract:true,multiply:false,divide:false}},filters:{...defaultFilters},presentation:'words',count:6});
 return presets;
}
export function findTaskPresets(presets:TaskPreset[],query:string){
 const raw=query.toLocaleLowerCase('ru').replaceAll('’',"'").trim(),q=normalize(raw);if(!q)return [];
 if(/^[а-яё](?:')?$/.test(raw))return presets.filter(p=>p.kind==='phonetic'&&(raw.endsWith("'")?p.letter===raw:p.letter?.[0]===raw)).slice(0,8);
 const tokens=q.split(/\s+/),plainWord=/^[а-яё]+$/.test(q);
 if(plainWord&&q.length===2)return presets.filter(p=>p.kind==='topic'&&normalize(p.title).split(/\s+/).some(word=>word.startsWith(q))).slice(0,8);
 return presets.filter(p=>(!plainWord||p.kind!=='phonetic')&&tokens.every(token=>normalize(p.title+(p.kind==='topic'?'':' '+p.description)).includes(token))).map((preset,index)=>({preset,index})).sort((a,b)=>Number(normalize(b.preset.title)===q)-Number(normalize(a.preset.title)===q)||(a.preset.kind==='topic'&&b.preset.kind==='topic'?a.preset.title.localeCompare(b.preset.title,'ru'):a.index-b.index)).slice(0,8).map(p=>p.preset);
}
