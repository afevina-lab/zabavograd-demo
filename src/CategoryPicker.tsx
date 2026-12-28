import {SelectionTree,type SelectionTreeNode} from './visual/compositions/SelectionTree.tsx';
import {useEffect,useMemo,useState} from 'react';
import {Button} from './visual/primitives/Buttons.tsx';
import {publicTopicPath,topicDisplayTitle,mostSpecificCategories,defaultTopicMembers} from './settings/topic-navigation.ts';
import type {Word} from './model.ts';
type Node={path:string;name:string;children:Node[];members:Set<string>};
const ordered=(nodes:Node[])=>[...nodes].sort((a,b)=>Number(!!b.children.length)-Number(!!a.children.length)||a.name.localeCompare(b.name,'ru'));
function CategoryIcon({name}:{name:string}){const path=/живот|птиц|рыб/i.test(name)?'M5 10 3 4l6 3h6l6-3-2 6v7l-7 4-7-4Z M8 12h1 M15 12h1 M10 16h4':/природ|растен|дерев/i.test(name)?'m12 2-7 8h3l-5 7h7v5h4v-5h7l-5-7h3Z':/врем|календар/i.test(name)?'M4 5h16v16H4Z M8 2v6 M16 2v6 M4 10h16 M8 14h3 M14 17h3':/человек|професс/i.test(name)?'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M4 22v-4a8 8 0 0 1 16 0v4':'M3 6h7l2 3h9v12H3Z';return <svg className="category-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path}/></svg>}

export function CategoryPicker({words,selected,onChange,single=false,open,onOpenChange}:{single?:boolean;open?:boolean;onOpenChange?:(open:boolean)=>void;words:Word[];selected:string[];onChange:(paths:string[])=>void}){
 const [expanded,setExpanded]=useState(false),[draft,setDraft]=useState(selected);
 const visible=open??expanded;
 const roots=useMemo(()=>{const roots:Node[]=[];for(const path of new Set(words.flatMap(w=>mostSpecificCategories(w.categories||[])))){
  const projected=publicTopicPath(path);if(!projected)continue;
  let nodes=roots,prefix='';for(const name of projected.split('/')){prefix=prefix?prefix+'/'+name:name;let node=nodes.find(n=>n.path===prefix);if(!node){node={path:prefix,name:topicDisplayTitle(name),children:[],members:new Set()};nodes.push(node);}node.members.add(path);nodes=node.children;}
 }return roots;},[words]);
 useEffect(()=>{if(visible)setDraft([...selected])},[visible]);
 const find=(nodes:Node[],path:string):Node|undefined=>{for(const n of nodes){if(n.path===path)return n;const child=find(n.children,path);if(child)return child;}};
 function treeNode(node:Node):SelectionTreeNode{const all=[...node.members],count=all.filter(p=>draft.includes(p)).length;return {id:node.path,label:node.name,children:ordered(node.children).map(treeNode),checked:count===all.length,partial:count>0&&count<all.length,count,icon:<CategoryIcon name={node.name}/>};}
 const changeOpen=(v:boolean)=>{setExpanded(v);onOpenChange?.(v)};
 const apply=(paths:string[])=>{changeOpen(false);onChange(paths)};
 const changeBranch=(path:string,checked:boolean)=>{const all=[...(find(roots,path)?.members||[])];const defaults=defaultTopicMembers(path,all);if(single&&checked&&path.includes('/')){apply(defaults);return;}setDraft(current=>checked?[...new Set([...current,...defaults])]:current.filter(value=>!all.includes(value)))};
 const labels=[...new Set(selected.map(p=>publicTopicPath(p)).filter((p):p is string=>!!p).map(topicDisplayTitle))];
 return <section className="v-inline-topic-picker">
  <Button size="compact" tone="secondary" type="button" aria-expanded={visible} aria-label="Уточнить лексические темы" onClick={()=>changeOpen(!visible)}>{labels.length?labels.slice(0,3).join(' · ')+(labels.length>3?' …':''):'Выбрать темы'}</Button>
  {visible&&<div className="v-stack"><SelectionTree nodes={ordered(roots).map(treeNode)} onChange={changeBranch}/><div className="v-action-row"><Button size="compact" tone="primary" onClick={()=>apply(draft)}>Готово</Button><Button size="compact" tone="secondary" onClick={()=>changeOpen(false)}>Отмена</Button></div></div>}
 </section>;
}
