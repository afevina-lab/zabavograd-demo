const types={translation:'Переводы',relation:'Смысловые связи',frame:'Схемы фраз',speech:'Звуковой разбор'};
const verdicts={accept:'Принято',edit:'Изменено',reject:'Отклонено'};
export function otherReview({$,node,button,option,open,getDraft,save,remove}){
 let catalog,all=[],offset=0;
 const host=$('queue'),filter=$('otherType'),search=$('otherSearch'),state=$('otherState');
 function decided(t){return getDraft().find(x=>x.kind==='proposal_decision'&&x.key===t.key)}
 function card(parent,row,t,detail=false){
  const block=node('article',undefined,parent);block.className='decisionCard';
  const op=decided(t);
  const title=node('div',undefined,block);title.className='picButtons';
  if(!detail)button(row.lemma,title,()=>open(row)).className='word';
  node('strong',t.title,title);
  if(t.source)node('small',t.source,title);
  if(row.meaning)node('small',row.meaning,block);
  node('p',t.why,block);
  const value=node('div',undefined,block);value.className='proposalText';
  const actions=node('div',undefined,block);actions.className='picButtons';
  if(op){
   node('b',verdicts[op.value.decision],value);
   node('span',' · '+(op.value.text||op.expect),value);
   button('Вернуть на проверку',actions,()=>{remove(op);if(detail)redraw()});
   return;
  }
  function redraw(){const tmp=document.createElement('div');card(tmp,row,t,detail);block.replaceWith(tmp.firstChild)}
  function decide(decision,text){
   if(decided(t))return;
   save({kind:'proposal_decision',id:row.id,lemma:row.lemma,meaning:row.meaning??null,source_sha256:catalog.source_sha256,key:t.key,title:t.title,expect:t.proposal,value:{decision,text}});
   if(detail)redraw();
  }
  let pick;
  if(t.choices){
   pick=node('select',undefined,value);pick.setAttribute('aria-label','Выберите вариант');
   option(pick,'','Выберите перевод');
   for(const x of t.choices)option(pick,x,x);
  }else node('strong',t.proposal,value);
  const accept=button('Принять',actions,()=>decide('accept',pick?pick.value:t.proposal));accept.className='primary';
  if(pick){accept.disabled=true;pick.onchange=()=>{accept.disabled=!pick.value}}
  button('Изменить',actions,()=>{
   value.replaceChildren();actions.replaceChildren();
   const field=node('textarea',undefined,value);field.rows=2;field.maxLength=2000;
   field.setAttribute('aria-label','Ваш вариант');field.value=pick?pick.value:t.proposal;field.focus();
   const accept=button('Принять изменения',actions,()=>{if(field.value.trim())decide('edit',field.value.trim())});
   accept.className='primary';field.oninput=()=>{accept.disabled=!field.value.trim()};field.oninput();
   button('Отмена',actions,redraw);
  });
  button('Отклонить',actions,()=>decide('reject',null)).className='decline';
 }
 function render(){
  if(!catalog)return;
  host.replaceChildren();
  const q=search.value.toLowerCase().trim().replaceAll('ё','е');
  const rows=all.filter(([r,t])=>(!filter.value||filter.value===t.type)&&Boolean(decided(t))===(state.value==='done')&&(!q||[r.lemma,r.meaning,t.title,t.proposal].join(' ').toLowerCase().replaceAll('ё','е').includes(q)));
  const size=6;
  if(offset>=rows.length)offset=Math.max(0,Math.floor((rows.length-1)/size)*size);
  $('otherCount').textContent=rows.length?(offset+1)+'–'+Math.min(offset+size,rows.length)+' из '+rows.length:'Нет предложений';
  $('otherPrev').disabled=offset===0;$('otherNext').disabled=offset+size>=rows.length;
  for(const [r,t] of rows.slice(offset,offset+size))card(host,r,t);
 }
 for(const e of [search,filter,state])e.addEventListener(e===search?'input':'change',()=>{offset=0;render()});
 $('otherPrev').onclick=()=>{offset-=6;render()};$('otherNext').onclick=()=>{offset+=6;render()};
 return {reset(next){
  catalog=next;offset=0;all=next.rows.flatMap(r=>(r.suggestions||[]).map(t=>[r,t]));
  filter.replaceChildren();option(filter,'','Все разделы');
  for(const [k,v] of Object.entries(types)){const n=all.filter(([,t])=>t.type===k).length;if(n)option(filter,k,v+' ('+n+')')}
  render();
 },render,detail(parent,row){
  if(!row.suggestions?.length)return;
  const section=node('section',undefined,parent);
  node('h3','Что проверить · '+row.suggestions.length,section);
  for(const t of row.suggestions)card(section,row,t,true);
 }};
}
