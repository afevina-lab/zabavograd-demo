import type {TaskPreset} from '../task-presets.ts';
import type {Word,ImageVariant} from '../material-types.ts';
import {taskById} from '../task-registry.ts';
export type CatalogNode={id:string;title:string;children:CatalogNode[];preset?:TaskPreset;picture?:{image:ImageVariant;label:string}};
export function presetPath(p:TaskPreset):string[]{
 const l=p.learning;
 if(p.id==='setup:automation'||p.id==='setup:differentiation')return ['Развитие речи','Работа со звуками',p.title];
 if(p.id==='setup:reading')return ['Грамота и чтение','Чтение',p.title];
 if(p.id==='setup:structure')return ['Развитие речи',p.title];
 if(p.id==='setup:arithmetic')return ['Математика',p.title];
 if(p.id.startsWith('reading:'))return ['Грамота и чтение','Чтение',...(p.id.slice('reading:'.length).split('/'))];
 if(l.mode==='lexical')return ['Окружающий мир',...p.id.slice('category:'.length).split('/')];
 if(l.mode==='reading')return ['Грамота и чтение','Чтение',...(p.kind==='topic'?(l.categoryPaths?.[0]?.split('/')||[p.title]):[p.title])];
 if(l.mode==='automation'||l.mode==='differentiation')return ['Развитие речи',l.mode==='automation'?'Автоматизация звуков':'Дифференциация звуков',p.title];
 if(l.mode==='structure')return ['Развитие речи','Слоговая структура',p.title];
 if(l.mode==='math')return ['Математика',p.title.replace(/ до \d+$/,''),p.title];
 const task=taskById(l.exercise?.task||'');if(task?.module==='Речь'&&['Словоизменение','Словообразование','Значения слов'].includes(task.category))return ['Русский язык',task.category,p.id==='exercise:one-many'?'Единственное и множественное число':p.id==='exercise:diminutive'?'Уменьшительно-ласкательные формы':p.id==='exercise:speech-count'?'Согласование числительного с существительным':p.title];if(task?.module==='Речь')return ['Развитие речи','Лексический строй',p.title];const module=task?.module==='Речь'?(['Словоизменение','Словообразование','Значения слов'].includes(task.category)?'Русский язык':'Развитие речи'):['Грамота','Фонематические процессы'].includes(task?.module||'')?'Грамота и чтение':task?.module||'Развитие речи';return [module,task?.category||'Учебные задачи',p.title];
}
const association:Record<string,string[]>={'Развитие речи':['барабан','попугай'],'Грамота':['книга','ученик'],'Чтение':['книга'],'Математика':['яблоко','карандаш'],'Окружающий мир':['мяч','яблоко'],'Слоговая структура':['барабан'],'Автоматизация звуков':['барабан'],'Дифференциация звуков':['барабан','попугай'],'Грамматика':['ученик','книга'],'Речь':['попугай','лиса'],'Животные':['лиса'],'Профессии':['молоток'],'Предметный мир':['чайник'],'Признаки':['мяч'],'Значения слов':['книга'],'Фонематические процессы':['барабан'],'Звуковой анализ':['барабан'],'Слоговой анализ':['карандаш'],'Числа':['яблоко'],'Форма':['мяч'],'Семантика':['лиса','книга']};
export function buildTaskCatalog(presets:TaskPreset[],words:Word[]):CatalogNode{
 const root:CatalogNode={id:'',title:'Учебные задачи',children:['Окружающий мир','Грамота и чтение','Развитие речи','Математика','Русский язык','Иностранные языки'].map(title=>({id:title,title,children:[]}))};
 const insert=(p:TaskPreset,path:string[])=>{let node=root;for(let i=0;i<path.length;i++){const id=path.slice(0,i+1).join('/');let child=node.children.find(n=>n.id===id);if(!child){child={id,title:path[i]==='Животный мир'?'Животные':path[i],children:[]};node.children.push(child)}node=child;}node.preset=p;};
 for(const p of presets){if(!p.id.startsWith('setup:')&&(p.kind==='phonetic'||p.kind==='structure'||p.kind==='math'))continue;const path=presetPath(p);insert(p,path);const task=taskById(p.learning.exercise?.task||'');if(task?.module==='Фонематические процессы'||['syllable-count','syllable-schema','stressed-vowel'].includes(task?.id||''))insert(p,['Развитие речи','Фонематические процессы',task!.category,p.title]);if(path[0]==='Русский язык')insert(p,['Развитие речи',task?.category==='Значения слов'?'Лексический строй':'Грамматический строй',task?.category||'Грамматика',p.title]);}
 const speech=root.children.find(n=>n.title==='Развитие речи')!;for(const title of ['Артикуляционная гимнастика','Дыхательная гимнастика'])speech.children.push({id:speech.id+'/'+title,title,children:[]});
 const illustrated=words.filter(w=>w.variants?.length).sort((a,b)=>b.weight-a.weight||a.id.localeCompare(b.id));
 const byLabel=new Map(illustrated.map(w=>[w.label.toLocaleLowerCase('ru'),w]));
 const fallback=byLabel.get('книга')||illustrated[0];
 const decorate=(n:CatalogNode)=>{
  n.children.forEach(decorate);
  const path=n.preset?.learning.categoryPaths||[];
  const lexical=n.id.startsWith('Окружающий мир/')||n.id.startsWith('Грамота и чтение/Чтение/');
  const category=n.id.replace(/^Окружающий мир\//,'').replace(/^Грамота и чтение\/Чтение\//,'');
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
 if(!presets.length)return null;const first=presets[0];if(!presets.every(p=>p.learning.mode===first.learning.mode))return null;
 if(presets.some(p=>p.kind!=='topic')||!presets.every(p=>['lexical','reading'].includes(p.learning.mode)))return presets.length===1?structuredClone(first):null;
 if(presets.some(p=>p.kind!==first.kind||JSON.stringify(p.learning.contentKinds)!==JSON.stringify(first.learning.contentKinds)))return null;
 const merged=structuredClone(first);merged.title=title;merged.learning.categoryPaths=[...new Set(presets.flatMap(p=>p.learning.categoryPaths||[]))];merged.learning.sounds=[...new Set(presets.flatMap(p=>p.learning.sounds))];merged.learning.rules=Object.assign({},...presets.map(p=>p.learning.rules));merged.learning.excludedSounds=[...new Set(presets.flatMap(p=>p.learning.excludedSounds||[]))].filter(s=>!merged.learning.sounds.includes(s));
 merged.sorting=presets.length>1?presets.map(p=>({name:p.title,learning:structuredClone(p.learning),count:Math.max(2,Math.min(4,p.count)),filters:p.filters})):undefined;
 return merged;
}
export function sharedTaskTitle(nodes:CatalogNode[],fallback='Учебные задачи'){
 if(nodes.length===1)return nodes[0].title;const paths=nodes.map(n=>n.id.split('/'));let i=0;while(paths[0]?.[i]&&paths.every(p=>p[i]===paths[0][i]))i++;const title=i?paths[0][i-1]:fallback;return title==='Животный мир'?'Животные':title;
}
