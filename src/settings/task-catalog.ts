import type {TaskPreset} from '../task-presets.ts';
import type {Word,ImageVariant} from '../material-types.ts';
import {taskById} from '../task-registry.ts';
export type CatalogNode={id:string;title:string;children:CatalogNode[];preset?:TaskPreset;picture?:{image:ImageVariant;label:string}};
export function presetPath(p:TaskPreset):string[]{
 const l=p.learning;
 if(p.id.startsWith('reading:'))return ['Грамота','Чтение',...(p.id.slice('reading:'.length).split('/'))];
 if(l.mode==='lexical')return ['Лексические темы',...p.id.slice('category:'.length).split('/')];
 if(l.mode==='reading')return ['Грамота','Чтение',...(p.kind==='topic'?(l.categoryPaths?.[0]?.split('/')||[p.title]):[p.title])];
 if(l.mode==='automation'||l.mode==='differentiation')return ['Речь и звуки',l.mode==='automation'?'Автоматизация звуков':'Дифференциация звуков',p.title];
 if(l.mode==='structure')return ['Речь и звуки','Слоговая структура',p.title];
 if(l.mode==='math')return ['Математика',p.title.replace(/ до \d+$/,''),p.title];
 const task=taskById(l.exercise?.task||'');return [task?.module||'Речь и звуки',task?.category||'Учебные задачи',p.title];
}
const association:Record<string,string[]>={'Речь и звуки':['барабан','попугай'],'Грамота':['книга','ученик'],'Чтение':['книга'],'Математика':['яблоко','карандаш'],'Лексические темы':['мяч','яблоко'],'Слоговая структура':['барабан'],'Автоматизация звуков':['барабан'],'Дифференциация звуков':['барабан','попугай'],'Грамматика':['ученик','книга'],'Речь':['попугай','лиса'],'Животные':['лиса'],'Профессии':['молоток'],'Предметный мир':['чайник'],'Признаки':['мяч'],'Значения слов':['книга'],'Фонематические процессы':['барабан'],'Звуковой анализ':['барабан'],'Слоговой анализ':['карандаш'],'Числа':['яблоко'],'Форма':['мяч'],'Семантика':['лиса','книга']};
export function buildTaskCatalog(presets:TaskPreset[],words:Word[]):CatalogNode{
 const root:CatalogNode={id:'',title:'Учебные задачи',children:[]};
 for(const p of presets){let node=root;const path=presetPath(p);for(let i=0;i<path.length;i++){const id=path.slice(0,i+1).join('/');let child=node.children.find(n=>n.id===id);if(!child){child={id,title:path[i],children:[]};node.children.push(child)}node=child;}if(!node.preset)node.preset=p;}
 const illustrated=words.filter(w=>w.variants?.length).sort((a,b)=>b.weight-a.weight||a.id.localeCompare(b.id));
 const byLabel=new Map(illustrated.map(w=>[w.label.toLocaleLowerCase('ru'),w]));
 const fallback=byLabel.get('книга')||illustrated[0];
 const decorate=(n:CatalogNode)=>{
  n.children.forEach(decorate);
  const path=n.preset?.learning.categoryPaths||[];
  const lexical=n.id.startsWith('Лексические темы/')||n.id.startsWith('Грамота/Чтение/');
  const category=n.id.replace(/^Лексические темы\//,'').replace(/^Грамота\/Чтение\//,'');
  const sound=n.preset?.learning.sounds?.[0];
  const word=(lexical?illustrated.find(w=>w.categories?.some(c=>c===category||c.startsWith(category+'/')||path.includes(c))):undefined)
   ||(sound?illustrated.find(w=>w.phonemes?.[0]===sound):undefined)
   ||(association[n.title]||[]).map(t=>byLabel.get(t)).find(Boolean);
  n.picture=word?{image:word.variants![0],label:word.label}:n.children.find(c=>c.picture)?.picture||(fallback?{image:fallback.variants![0],label:fallback.label}:undefined);
 };
 decorate(root);return root;
}
